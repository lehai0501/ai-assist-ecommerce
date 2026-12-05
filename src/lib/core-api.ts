import "server-only";

import {createHash, createHmac, randomBytes} from "node:crypto";

const configuredCoreBaseUrl = normalizeBaseUrl(process.env.CORE_API_BASE_URL);
const coreSecret = process.env.CORE_API_SECRET || process.env.RETAIL_API_SECRET || "";
const coreClientId = process.env.CORE_API_CLIENT_ID || "storefront";
type BinaryResult = {body: ArrayBuffer | null; contentType: string; cacheControl: string; redirectUrl: string | null};
const binaryCache = new Map<string, {expiresAt: number; promise?: Promise<BinaryResult>; value?: BinaryResult}>();

function normalizeBaseUrl(value: string | undefined) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return raw.replace(/\/$/, "");
  } catch {
    return "";
  }
}

function signature(method: string, target: string, body: string, timestamp: string, nonce: string) {
  const bodyHash = createHash("sha256").update(body).digest("hex");
  const canonical = [timestamp, nonce, coreClientId, method.toUpperCase(), target, bodyHash].join("\n");
  return createHmac("sha256", coreSecret).update(canonical).digest("hex");
}

export async function coreFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  assertCoreConfiguration();
  const method = (init.method || "GET").toUpperCase();
  const body = typeof init.body === "string" ? init.body : "";
  const target = path.startsWith("/") ? path : `/${path}`;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomBytes(18).toString("base64url");
  let response: Response;
  try {
    response = await fetch(`${configuredCoreBaseUrl}${target}`, {
      ...init,
      method,
      body: body || undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
      headers: {
        "Content-Type": "application/json",
        "X-Retail-Timestamp": timestamp,
        "X-Retail-Nonce": nonce,
        "X-Retail-Client": coreClientId,
        "X-Retail-Signature": signature(method, target, body, timestamp, nonce),
        ...(init.headers || {}),
      },
    });
  } catch (error) {
    throw new Error("CORE_API_UNAVAILABLE", {cause: error});
  }
  const payload = (await response.json().catch(() => ({}))) as T;
  if (!response.ok) {
    const error = new Error(`Core API returned ${response.status}`) as Error & {status?: number; payload?: T};
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

export async function coreFetchBinary(path: string, init: RequestInit = {}) {
  const method = (init.method || "GET").toUpperCase();
  const target = path.startsWith("/") ? path : `/${path}`;
  const canCache = method === "GET" && !init.body && !init.headers;
  if (!canCache) return fetchCoreBinary(target, init);

  const existing = binaryCache.get(target);
  if (existing?.value && existing.expiresAt > Date.now()) return existing.value;
  if (existing?.promise) return existing.promise;

  const promise = fetchCoreBinary(target, init).then((value) => {
    const configured = Number(process.env.STORE_IMAGE_PROXY_CACHE_SECONDS);
    const ttlSeconds = Number.isFinite(configured) ? Math.max(30, Math.min(3600, configured)) : 300;
    binaryCache.delete(target);
    binaryCache.set(target, {value, expiresAt: Date.now() + ttlSeconds * 1000});
    while (binaryCache.size > 64) binaryCache.delete(binaryCache.keys().next().value as string);
    return value;
  }).catch((error) => {
    binaryCache.delete(target);
    throw error;
  });
  binaryCache.set(target, {promise, expiresAt: 0});
  return promise;
}

async function fetchCoreBinary(target: string, init: RequestInit = {}): Promise<BinaryResult> {
  assertCoreConfiguration();
  const method = (init.method || "GET").toUpperCase();
  const body = typeof init.body === "string" ? init.body : "";
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomBytes(18).toString("base64url");
  let response: Response;
  try {
    response = await fetch(`${configuredCoreBaseUrl}${target}`, {
      ...init,
      method,
      body: body || undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(12_000),
      headers: {
        "X-Retail-Timestamp": timestamp,
        "X-Retail-Nonce": nonce,
        "X-Retail-Client": coreClientId,
        "X-Retail-Signature": signature(method, target, body, timestamp, nonce),
        ...(init.headers || {}),
      },
    });
  } catch (error) {
    throw new Error("CORE_API_UNAVAILABLE", {cause: error});
  }
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location) throw new Error("Core image redirect is missing a location");
    return {body: null, contentType: "", cacheControl: "public, max-age=300", redirectUrl: location};
  }
  if (!response.ok) {
    const error = new Error(`Core API returned ${response.status}`) as Error & {status?: number};
    error.status = response.status;
    throw error;
  }
  return {
    body: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") || "application/octet-stream",
    cacheControl: response.headers.get("cache-control") || "public, max-age=300",
    redirectUrl: null,
  };
}

export type StoreRuntimeMode = "staging" | "live";
const configuredRuntimeMode = String(process.env.STORE_RUNTIME_MODE || "live").trim().toLowerCase();
export const storeRuntimeMode: StoreRuntimeMode = configuredRuntimeMode === "staging" ? "staging" : "live";

export function getStoreRuntimeStatus() {
  return {
    mode: storeRuntimeMode,
    coreConfigured: Boolean(configuredCoreBaseUrl && coreSecret),
    coreBaseUrl: configuredCoreBaseUrl || null,
    clientId: coreClientId,
  };
}

function assertCoreConfiguration() {
  if (!configuredCoreBaseUrl) throw new Error("CORE_API_NOT_CONFIGURED");
  if (!coreSecret) throw new Error("CORE_API_NOT_CONFIGURED");
}

export function orderCookieName(code: string) {
  return `store_order_${String(code).replace(/[^A-Za-z0-9_-]/g, "")}`;
}
