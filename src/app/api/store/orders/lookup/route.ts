import {NextRequest, NextResponse} from "next/server";

import {cookieNameForOrder, lookupOrder} from "@/lib/store-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code = String(body.publicCode || "").trim().toUpperCase();
    const contact = String(body.contact || "").trim();
    const orderLookupPassword = String(body.orderLookupPassword || "").trim();
    const result = await lookupOrder(code, contact, orderLookupPassword || undefined);
    const response = NextResponse.json({success: true, publicCode: code}, {headers: {"Cache-Control": "no-store"}});
    response.cookies.set(cookieNameForOrder(code), result.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    const status = (error as {status?: number}).status || 404;
    const payload = (error as {payload?: {errorCode?: string}}).payload;
    const errorCode = ["ORDER_PASSWORD_REQUIRED", "ORDER_PASSWORD_INVALID"].includes(String(payload?.errorCode || ""))
      ? String(payload?.errorCode)
      : "ORDER_NOT_FOUND";
    return NextResponse.json({success: false, errorCode}, {status, headers: {"Cache-Control": "no-store"}});
  }
}
