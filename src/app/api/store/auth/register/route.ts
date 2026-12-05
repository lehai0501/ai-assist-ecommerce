import {NextRequest, NextResponse} from "next/server";

import {STORE_AUTH_COOKIE, storeAuthCookieOptions} from "@/lib/store-auth-cookie";
import {registerAccount} from "@/lib/store-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await registerAccount({name: body.name, email: body.email, password: body.password});
    const response = NextResponse.json({success: true, account: result.account}, {headers: {"Cache-Control": "no-store"}});
    response.cookies.set(STORE_AUTH_COOKIE, result.sessionToken, storeAuthCookieOptions);
    return response;
  } catch (error) {
    const payload = (error as {payload?: {errorCode?: string}}).payload;
    const code = payload?.errorCode || (error instanceof Error ? error.message : "ACCOUNT_REGISTER_FAILED");
    return NextResponse.json({success: false, errorCode: code}, {status: code === "ACCOUNT_EXISTS" ? 409 : 400, headers: {"Cache-Control": "no-store"}});
  }
}
