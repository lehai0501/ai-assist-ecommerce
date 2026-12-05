import {NextRequest, NextResponse} from "next/server";

import {cookieNameForOrder, createOrder} from "@/lib/store-service";
import {STORE_AUTH_COOKIE} from "@/lib/store-auth-cookie";
import type {Locale} from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawQuantity = body.quantity;
    const input = {
      productId: String(body.productId || ""),
      variantId: body.variantId ? String(body.variantId) : undefined,
      quantity: rawQuantity === undefined || rawQuantity === null || rawQuantity === "" ? 1 : Number(rawQuantity),
      email: body.email ? String(body.email) : undefined,
      phone: body.phone ? String(body.phone) : undefined,
      customerEmail: body.customerEmail ? String(body.customerEmail) : undefined,
      orderLookupPassword: body.orderLookupPassword ? String(body.orderLookupPassword) : undefined,
      paymentMethod: (body.paymentMethod === "usdt" ? "usdt" : "vnd") as "vnd" | "usdt",
      locale: (body.locale || "vi") as Locale,
      idempotencyKey: String(body.idempotencyKey || crypto.randomUUID()),
      sessionToken: request.cookies.get(STORE_AUTH_COOKIE)?.value,
    };
    const result = await createOrder(input);
    const response = NextResponse.json({success: true, order: result.order}, {headers: {"Cache-Control": "no-store"}});
    if (result.accessToken) {
      response.cookies.set(cookieNameForOrder(result.order.publicCode), result.accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return response;
  } catch (error) {
    const status = (error as {status?: number}).status || 400;
    const payload = (error as {payload?: {errorCode?: string}}).payload;
    const rawErrorCode = payload?.errorCode || (error instanceof Error ? error.message : "ORDER_CREATE_FAILED");
    const knownErrorCodes = [
      "EMAIL_INVALID",
      "PHONE_INVALID",
      "CONTACT_REQUIRED",
      "INVALID_QUANTITY",
      "PRODUCT_NOT_FOUND",
      "INVALID_VARIANT",
      "CUSTOMER_EMAIL_INVALID",
      "CUSTOMER_EMAIL_REQUIRED",
      "ORDER_LOOKUP_PASSWORD_INVALID",
      "PAYMENT_UNAVAILABLE",
      "PAYMENT_QR_UNAVAILABLE",
      "PAYMENT_AMOUNT_MISMATCH",
      "CORE_API_NOT_CONFIGURED",
      "CORE_API_UNAVAILABLE",
      "INVENTORY_NOT_ENOUGH",
      "IDEMPOTENCY_CONFLICT",
      "USDT_NOT_SUPPORTED",
      "USDT_UNAVAILABLE",
      "PAYMENT_METHOD_INVALID",
      "ACCOUNT_CONTACT_MISMATCH",
      "ORDER_CREATE_FAILED",
    ];
    const errorCode = knownErrorCodes.includes(rawErrorCode)
      ? rawErrorCode
      : rawErrorCode.startsWith("CORE_API_") || /^Core API returned \d+$/.test(rawErrorCode)
        ? "PAYMENT_UNAVAILABLE"
        : "ORDER_CREATE_FAILED";
    const safeStatus = ["PAYMENT_UNAVAILABLE", "PAYMENT_QR_UNAVAILABLE", "PAYMENT_AMOUNT_MISMATCH", "CORE_API_NOT_CONFIGURED", "CORE_API_UNAVAILABLE", "USDT_UNAVAILABLE"].includes(errorCode)
      ? 503
      : Math.min(Math.max(status, 400), 503);
    return NextResponse.json(
      {success: false, errorCode},
      {status: safeStatus, headers: {"Cache-Control": "no-store"}},
    );
  }
}
