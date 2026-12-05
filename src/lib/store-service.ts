import "server-only";

import {coreFetch, coreFetchBinary, getStoreRuntimeStatus} from "./core-api";
import * as mockStore from "./store-server";

export type StoreBackendMode = "mock" | "core";

const configuredMode = String(process.env.STORE_BACKEND_MODE || "mock").trim().toLowerCase();
export const storeBackendMode: StoreBackendMode = configuredMode === "core" ? "core" : "mock";
const storePrefix = normalizePrefix(process.env.CORE_API_STORE_PREFIX || "/api/store");

function normalizePrefix(value: string) {
  const trimmed = String(value || "").trim();
  if (!trimmed || trimmed === "/") return "";
  return `/${trimmed.replace(/^\/+|\/+$/g, "")}`;
}

function pathFor(path: string) {
  return `${storePrefix}/${path.replace(/^\/+/, "")}`;
}

export function getStoreBinary(path: string) {
  return coreFetchBinary(pathFor(path));
}

function tokenHeaders(sessionToken?: string | null, orderAccessToken?: string | null) {
  const headers: Record<string, string> = {};
  if (sessionToken) headers["X-Store-Session"] = sessionToken;
  if (orderAccessToken) headers["X-Store-Order-Access"] = orderAccessToken;
  return headers;
}

function jsonInit(method: string, body: unknown, headers: Record<string, string> = {}): RequestInit {
  return {method, headers, body: JSON.stringify(body)};
}

export const normalizeStoreLocale = mockStore.normalizeStoreLocale;
export const cookieNameForOrder = mockStore.cookieNameForOrder;

export function getStoreServiceStatus() {
  const core = getStoreRuntimeStatus();
  return {
    mode: storeBackendMode,
    coreConfigured: core.coreConfigured,
    coreBaseUrl: core.coreBaseUrl,
    clientId: core.clientId,
    storePrefix,
  };
}

export async function getProducts(locale: string | null | undefined) {
  if (storeBackendMode === "mock") return mockStore.getProducts(locale);
  const query = new URLSearchParams({locale: normalizeStoreLocale(locale)});
  return coreFetch<Awaited<ReturnType<typeof mockStore.getProducts>>>(`${pathFor("products")}?${query}`);
}

export async function getBanners(locale: string | null | undefined) {
  if (storeBackendMode === "mock") return mockStore.getBanners(locale);
  const query = new URLSearchParams({locale: normalizeStoreLocale(locale)});
  return coreFetch<Awaited<ReturnType<typeof mockStore.getBanners>>>(`${pathFor("banners")}?${query}`);
}

export async function createOrder(input: Parameters<typeof mockStore.createOrder>[0]) {
  if (storeBackendMode === "mock") return mockStore.createOrder(input);
  const {sessionToken, ...payload} = input;
  return coreFetch<Awaited<ReturnType<typeof mockStore.createOrder>>>(
    pathFor("orders"),
    jsonInit("POST", payload, tokenHeaders(sessionToken)),
  );
}

export async function lookupOrder(code: string, contact: string, orderLookupPassword?: string) {
  if (storeBackendMode === "mock") return mockStore.lookupOrder(code, contact, orderLookupPassword);
  return coreFetch<Awaited<ReturnType<typeof mockStore.lookupOrder>>>(
    pathFor("orders/lookup"),
    jsonInit("POST", {publicCode: code, contact, orderLookupPassword}),
  );
}

export async function getOrder(code: string, accessToken?: string | null, sessionToken?: string | null) {
  if (storeBackendMode === "mock") return mockStore.getOrder(code, accessToken, sessionToken);
  return coreFetch<Awaited<ReturnType<typeof mockStore.getOrder>>>(
    pathFor(`orders/${encodeURIComponent(code)}`),
    {headers: tokenHeaders(sessionToken, accessToken)},
  );
}

export async function cancelOrder(code: string, accessToken?: string | null, sessionToken?: string | null) {
  if (storeBackendMode === "mock") return mockStore.cancelOrder(code, accessToken, sessionToken);
  return coreFetch<Awaited<ReturnType<typeof mockStore.cancelOrder>>>(
    pathFor(`orders/${encodeURIComponent(code)}`),
    jsonInit("POST", {action: "cancel"}, tokenHeaders(sessionToken, accessToken)),
  );
}

export async function registerAccount(input: Parameters<typeof mockStore.registerAccount>[0]) {
  if (storeBackendMode === "mock") return mockStore.registerAccount(input);
  return coreFetch<Awaited<ReturnType<typeof mockStore.registerAccount>>>(
    pathFor("auth/register"),
    jsonInit("POST", input),
  );
}

export async function loginAccount(input: Parameters<typeof mockStore.loginAccount>[0]) {
  if (storeBackendMode === "mock") return mockStore.loginAccount(input);
  return coreFetch<Awaited<ReturnType<typeof mockStore.loginAccount>>>(
    pathFor("auth/login"),
    jsonInit("POST", input),
  );
}

export async function getAccount(sessionToken?: string | null) {
  if (storeBackendMode === "mock") return mockStore.getAccount(sessionToken);
  return coreFetch<Awaited<ReturnType<typeof mockStore.getAccount>>>(
    pathFor("auth/me"),
    {headers: tokenHeaders(sessionToken)},
  );
}

export async function logoutAccount(sessionToken?: string | null) {
  if (storeBackendMode === "mock") return mockStore.logoutAccount(sessionToken);
  return coreFetch<Awaited<ReturnType<typeof mockStore.logoutAccount>>>(
    pathFor("auth/logout"),
    jsonInit("POST", {}, tokenHeaders(sessionToken)),
  );
}

export async function changeAccountPassword(input: Parameters<typeof mockStore.changeAccountPassword>[0]) {
  if (storeBackendMode === "mock") return mockStore.changeAccountPassword(input);
  const {sessionToken, ...payload} = input;
  return coreFetch<Awaited<ReturnType<typeof mockStore.changeAccountPassword>>>(
    pathFor("auth/password"),
    jsonInit("POST", payload, tokenHeaders(sessionToken)),
  );
}
