import {createHash, timingSafeEqual} from "node:crypto";

export const ADMIN_COOKIE = "shop_premium_admin_session";
const isProduction = process.env.NODE_ENV === "production";
export const ADMIN_DEMO_EMAIL = process.env.ADMIN_DEMO_EMAIL || (isProduction ? "" : "admin@shop-premium.demo");
const ADMIN_DEMO_PASSWORD = process.env.ADMIN_DEMO_PASSWORD || (isProduction ? "" : "AdminDemo2026!");
const ADMIN_SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || (isProduction ? "" : "shop-premium-local-admin-demo-only");

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function expectedToken() {
  return digest(`${ADMIN_SESSION_SECRET}:${ADMIN_DEMO_EMAIL}`).toString("base64url");
}

export function verifyAdminCredentials(email: string, password: string) {
  if (!ADMIN_DEMO_EMAIL || !ADMIN_DEMO_PASSWORD || !ADMIN_SESSION_SECRET) return false;
  const actualEmail = digest(String(email || "").trim().toLowerCase());
  const expectedEmail = digest(ADMIN_DEMO_EMAIL.toLowerCase());
  const actualPassword = digest(String(password || ""));
  const expectedPassword = digest(ADMIN_DEMO_PASSWORD);
  return timingSafeEqual(actualEmail, expectedEmail) && timingSafeEqual(actualPassword, expectedPassword);
}

export function createAdminSession() {
  return expectedToken();
}

export function isAdminSession(token?: string | null) {
  if (!token) return false;
  const actual = Buffer.from(token);
  const expected = Buffer.from(expectedToken());
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const adminCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: String(process.env.ADMIN_COOKIE_SECURE || "false").trim().toLowerCase() === "true",
  path: "/",
  maxAge: 60 * 60 * 8,
};
