import "server-only";

import {randomBytes, scryptSync, timingSafeEqual} from "node:crypto";
import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";

import bannersSnapshot from "../../public/demo-assets/banners.json";
import productsSnapshot from "../../public/demo-assets/products.json";
import type {Banner, Locale, Order, OrderResponse, Product} from "./types";
import {createVietQrDataUrl} from "./vietqr";
import {getPublishedProducts} from "./product-workspace-store";

const RUNTIME_DIR = path.join(process.cwd(), "mock-data");
const RUNTIME_FILE = path.join(RUNTIME_DIR, "runtime.json");
const DEMO_BANK_BIN = "970422";
const DEMO_BANK_NAME = "MB Bank (DEMO)";
const DEMO_BANK_ACCOUNT = "0000000000";
const DEMO_ACCOUNT_NAME = "SHOP PREMIUM DEMO";

type StoredOrder = {
  order: Order;
  accessToken: string;
  idempotencyKey: string;
  lookupPasswordHash?: string;
  accountId?: string;
};

type StoredAccount = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
};

type StoredSession = {token: string; accountId: string; createdAt: string};
type RuntimeData = {orders: StoredOrder[]; accounts: StoredAccount[]; sessions: StoredSession[]};

const emptyRuntime = (): RuntimeData => ({orders: [], accounts: [], sessions: []});
let writeQueue = Promise.resolve();

function storeError(errorCode: string, status: number) {
  const error = new Error(errorCode) as Error & {status?: number; payload?: {errorCode: string}};
  error.status = status;
  error.payload = {errorCode};
  return error;
}

async function readRuntime() {
  try {
    const parsed = JSON.parse(await readFile(RUNTIME_FILE, "utf8")) as Partial<RuntimeData>;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    } satisfies RuntimeData;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyRuntime();
    throw error;
  }
}

async function saveRuntime(data: RuntimeData) {
  const task = writeQueue.then(async () => {
    await mkdir(RUNTIME_DIR, {recursive: true});
    const temporaryFile = `${RUNTIME_FILE}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(temporaryFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    await rename(temporaryFile, RUNTIME_FILE);
  });
  writeQueue = task.catch(() => undefined);
  await task;
}

function hashSecret(value: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(value, salt, 32).toString("hex")}`;
}

function secretMatches(value: string, encoded?: string) {
  if (!encoded) return false;
  const [salt, stored] = encoded.split(":");
  if (!salt || !stored) return false;
  const actual = scryptSync(value, salt, 32);
  const expected = Buffer.from(stored, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function products() {
  return [...productsSnapshot.products as Product[], ...await getPublishedProducts()];
}

function sessionAccount(runtime: RuntimeData, sessionToken?: string | null) {
  if (!sessionToken) return undefined;
  const session = runtime.sessions.find((item) => item.token === sessionToken);
  return session ? runtime.accounts.find((item) => item.id === session.accountId) : undefined;
}

function orderStatus(order: Order) {
  if (["cancelled", "refunded", "manual_review", "delivered"].includes(order.status)) return order.status;
  const elapsedSeconds = Math.max(0, (Date.now() - new Date(order.createdAt || 0).getTime()) / 1000);
  const paidAfter = Math.max(5, Number(process.env.MOCK_PAYMENT_SECONDS) || 120);
  const deliveredAfter = Math.max(paidAfter + 3, Number(process.env.MOCK_DELIVERY_SECONDS) || 150);
  if (elapsedSeconds >= deliveredAfter) return "delivered";
  if (elapsedSeconds >= paidAfter) return "paid";
  return "pending_payment";
}

function refreshStoredOrder(stored: StoredOrder) {
  const nextStatus = orderStatus(stored.order);
  if (nextStatus === stored.order.status) return false;
  const now = new Date().toISOString();
  stored.order.status = nextStatus;
  stored.order.statusMessage = nextStatus;
  if (nextStatus === "paid") stored.order.paidAt = now;
  if (nextStatus === "delivered") {
    stored.order.paidAt ||= now;
    stored.order.deliveredAt = now;
    stored.order.payment = null;
    stored.order.deliveredAccounts = [
      `DEMO-${stored.order.publicCode}|demo-user@example.com|DemoPass!2026`,
      "Dữ liệu giao hàng mô phỏng cục bộ - không dùng cho dịch vụ thật",
    ];
    stored.order.usageGuide = "Đây là đơn demo. Thông tin tài khoản và giao hàng chỉ dùng để trình diễn luồng mua hàng.";
  }
  return true;
}

export type StoreAccount = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
  orderCodes: string[];
  orders: Array<{
    publicCode: string;
    status: string;
    productName: string;
    amount: number;
    currency: string;
    createdAt?: string | null;
    paidAt?: string | null;
    deliveredAt?: string | null;
  }>;
};

function publicAccount(runtime: RuntimeData, account: StoredAccount): StoreAccount {
  const accountOrders = runtime.orders
    .filter((item) => item.accountId === account.id)
    .sort((left, right) => String(right.order.createdAt).localeCompare(String(left.order.createdAt)));
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
    orderCodes: accountOrders.map((item) => item.order.publicCode),
    orders: accountOrders.map(({order}) => ({
      publicCode: order.publicCode,
      status: order.status,
      productName: order.productName,
      amount: order.amount,
      currency: order.currency,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      deliveredAt: order.deliveredAt,
    })),
  };
}

export function normalizeStoreLocale(value: string | null | undefined): Locale {
  return value === "en" || value === "hi" || value === "ru" ? value : "vi";
}

export async function getProducts(locale: string | null | undefined) {
  return {success: true, locale: normalizeStoreLocale(locale), products: (await products()).map((product) => ({...product}))};
}

export async function getBanners(locale: string | null | undefined) {
  return {
    success: true,
    locale: normalizeStoreLocale(locale),
    banners: (bannersSnapshot.banners as Banner[]).map((banner) => ({...banner})),
  };
}

export async function createOrder(input: {
  productId: string;
  variantId?: string;
  quantity: number;
  email?: string;
  phone?: string;
  customerEmail?: string;
  orderLookupPassword?: string;
  paymentMethod?: "vnd" | "usdt";
  locale: Locale;
  idempotencyKey: string;
  sessionToken?: string | null;
}): Promise<OrderResponse & {accessToken?: string}> {
  const runtime = await readRuntime();
  const existing = runtime.orders.find((item) => item.idempotencyKey === input.idempotencyKey);
  if (existing) return {success: true, order: existing.order, accessToken: existing.accessToken};

  const product = (await products()).find((item) => item.id === input.productId);
  if (!product) throw storeError("PRODUCT_NOT_FOUND", 404);
  const quantity = Number(input.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw storeError("INVALID_QUANTITY", 400);
  if (product.availability === "out_of_stock" || (product.stockKnown && Number(product.stock) < quantity)) {
    throw storeError("INVENTORY_NOT_ENOUGH", 409);
  }
  const email = String(input.email || "").trim().toLowerCase();
  const phone = String(input.phone || "").trim();
  if (!email && !phone) throw storeError("CONTACT_REQUIRED", 400);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw storeError("EMAIL_INVALID", 400);
  if (phone && phone.replace(/\D/g, "").length < 8) throw storeError("PHONE_INVALID", 400);
  if (product.requiresCustomerEmail && !/^\S+@\S+\.\S+$/.test(String(input.customerEmail || ""))) {
    throw storeError(input.customerEmail ? "CUSTOMER_EMAIL_INVALID" : "CUSTOMER_EMAIL_REQUIRED", 400);
  }
  if (input.orderLookupPassword && input.orderLookupPassword.length < 4) throw storeError("ORDER_LOOKUP_PASSWORD_INVALID", 400);

  const variant = input.variantId && input.variantId !== product.id
    ? product.variants?.find((item) => item.id === input.variantId)
    : undefined;
  if (input.variantId && input.variantId !== product.id && !variant) throw storeError("INVALID_VARIANT", 400);
  const paymentMethod = input.paymentMethod || "vnd";
  if (!product.paymentMethods?.includes(paymentMethod)) throw storeError("PAYMENT_METHOD_INVALID", 400);
  const publicCode = `SP${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString("hex").toUpperCase()}`;
  const transactionContent = `DEMO ${publicCode}`;
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const vndAmount = (variant?.price || product.price) * quantity;
  const usdtAmount = Number(((product.priceUsdt || 0) * quantity).toFixed(4));
  const accessToken = randomBytes(24).toString("base64url");
  const account = sessionAccount(runtime, input.sessionToken);

  let order: Order;
  if (paymentMethod === "usdt") {
    if (!usdtAmount) throw storeError("USDT_UNAVAILABLE", 503);
    order = {
      publicCode,
      status: "pending_payment",
      statusMessage: "pending_payment",
      productId: product.id,
      productName: product.name,
      quantity,
      amount: usdtAmount,
      currency: "USDT",
      payment: {
        provider: "usdt",
        currency: "USDT",
        amount: usdtAmount,
        transactionContent,
        memo: transactionContent,
        channels: ["binance"],
        binancePayId: "000000000",
        expiresAt,
      },
      createdAt,
      expiresAt,
      contact: {email: email || null, phone: phone || null},
    };
  } else {
    const qr = await createVietQrDataUrl({
      bankBin: DEMO_BANK_BIN,
      accountNumber: DEMO_BANK_ACCOUNT,
      amount: vndAmount,
      transactionContent,
    });
    order = {
      publicCode,
      status: "pending_payment",
      statusMessage: "pending_payment",
      productId: product.id,
      productName: product.name,
      quantity,
      amount: vndAmount,
      currency: "VND",
      payment: {
        provider: "gpmpay",
        bankName: DEMO_BANK_NAME,
        bankAccount: DEMO_BANK_ACCOUNT,
        accountName: DEMO_ACCOUNT_NAME,
        amount: vndAmount,
        transactionContent,
        qrBase64: qr.dataUrl,
        currency: "VND",
        expiresAt,
      },
      createdAt,
      expiresAt,
      contact: {email: email || null, phone: phone || null},
    };
  }

  runtime.orders.push({
    order,
    accessToken,
    idempotencyKey: input.idempotencyKey,
    lookupPasswordHash: input.orderLookupPassword ? hashSecret(input.orderLookupPassword) : undefined,
    accountId: account?.id,
  });
  await saveRuntime(runtime);
  return {success: true, order, accessToken};
}

export async function lookupOrder(code: string, contact: string, orderLookupPassword?: string) {
  const runtime = await readRuntime();
  const stored = runtime.orders.find((item) => item.order.publicCode === code.trim().toUpperCase());
  const normalizedContact = contact.trim().toLowerCase();
  const matchesContact = [stored?.order.contact?.email, stored?.order.contact?.phone]
    .filter(Boolean)
    .some((value) => String(value).trim().toLowerCase() === normalizedContact);
  if (!stored || !matchesContact) throw storeError("ORDER_NOT_FOUND", 404);
  if (stored.lookupPasswordHash && !orderLookupPassword) throw storeError("ORDER_PASSWORD_REQUIRED", 401);
  if (stored.lookupPasswordHash && !secretMatches(orderLookupPassword || "", stored.lookupPasswordHash)) {
    throw storeError("ORDER_PASSWORD_INVALID", 401);
  }
  return {success: true, publicCode: stored.order.publicCode, accessToken: stored.accessToken};
}

export async function getOrder(code: string, accessToken?: string | null, sessionToken?: string | null) {
  const runtime = await readRuntime();
  const stored = runtime.orders.find((item) => item.order.publicCode === code.trim().toUpperCase());
  if (!stored) throw storeError("ORDER_NOT_FOUND", 404);
  const account = sessionAccount(runtime, sessionToken);
  if (stored.accessToken !== accessToken && (!account || stored.accountId !== account.id)) {
    throw storeError("ORDER_ACCESS_DENIED", 403);
  }
  if (refreshStoredOrder(stored)) await saveRuntime(runtime);
  return {success: true, order: stored.order};
}

export async function cancelOrder(code: string, accessToken?: string | null, sessionToken?: string | null) {
  const runtime = await readRuntime();
  const stored = runtime.orders.find((item) => item.order.publicCode === code.trim().toUpperCase());
  if (!stored) throw storeError("ORDER_NOT_FOUND", 404);
  const account = sessionAccount(runtime, sessionToken);
  if (stored.accessToken !== accessToken && (!account || stored.accountId !== account.id)) {
    throw storeError("ORDER_ACCESS_DENIED", 403);
  }
  refreshStoredOrder(stored);
  if (stored.order.status !== "pending_payment") throw storeError("ORDER_CANCEL_FAILED", 409);
  stored.order.status = "cancelled";
  stored.order.statusMessage = "cancelled";
  stored.order.payment = null;
  await saveRuntime(runtime);
  return {success: true, order: stored.order};
}

export function cookieNameForOrder(code: string) {
  return `store_order_${String(code).replace(/[^A-Za-z0-9_-]/g, "")}`;
}

export async function registerAccount(input: {name: string; email: string; password: string}) {
  const name = String(input.name || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || String(input.password || "").length < 8) {
    throw storeError("ACCOUNT_REGISTER_FAILED", 400);
  }
  const runtime = await readRuntime();
  if (runtime.accounts.some((item) => item.email === email)) throw storeError("ACCOUNT_EXISTS", 409);
  const account: StoredAccount = {
    id: `acct_${randomBytes(8).toString("hex")}`,
    name,
    email,
    passwordHash: hashSecret(input.password),
    createdAt: new Date().toISOString(),
  };
  const sessionToken = randomBytes(24).toString("base64url");
  runtime.accounts.push(account);
  runtime.sessions.push({token: sessionToken, accountId: account.id, createdAt: new Date().toISOString()});
  await saveRuntime(runtime);
  return {success: true, account: publicAccount(runtime, account), sessionToken};
}

export async function loginAccount(input: {email: string; password: string}) {
  const runtime = await readRuntime();
  const account = runtime.accounts.find((item) => item.email === String(input.email || "").trim().toLowerCase());
  if (!account || !secretMatches(String(input.password || ""), account.passwordHash)) {
    throw storeError("ACCOUNT_LOGIN_FAILED", 401);
  }
  const sessionToken = randomBytes(24).toString("base64url");
  runtime.sessions.push({token: sessionToken, accountId: account.id, createdAt: new Date().toISOString()});
  await saveRuntime(runtime);
  return {success: true, account: publicAccount(runtime, account), sessionToken};
}

export async function getAccount(sessionToken?: string | null) {
  const runtime = await readRuntime();
  const account = sessionAccount(runtime, sessionToken);
  if (!account) return {success: true, account: null};
  let changed = false;
  for (const stored of runtime.orders.filter((item) => item.accountId === account.id)) {
    changed = refreshStoredOrder(stored) || changed;
  }
  if (changed) await saveRuntime(runtime);
  return {success: true, account: publicAccount(runtime, account)};
}

export async function logoutAccount(sessionToken?: string | null) {
  if (!sessionToken) return {success: true};
  const runtime = await readRuntime();
  runtime.sessions = runtime.sessions.filter((item) => item.token !== sessionToken);
  await saveRuntime(runtime);
  return {success: true};
}

export async function changeAccountPassword(input: {currentPassword: string; newPassword: string; sessionToken?: string | null}) {
  const runtime = await readRuntime();
  const account = sessionAccount(runtime, input.sessionToken);
  if (!account) throw storeError("ACCOUNT_AUTH_REQUIRED", 401);
  if (!secretMatches(input.currentPassword, account.passwordHash)) throw storeError("ACCOUNT_PASSWORD_INCORRECT", 400);
  if (input.newPassword.length < 8) throw storeError("ACCOUNT_PASSWORD_INVALID", 400);
  account.passwordHash = hashSecret(input.newPassword);
  await saveRuntime(runtime);
  return {success: true};
}
