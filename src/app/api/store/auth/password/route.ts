import {NextRequest, NextResponse} from "next/server";

import {STORE_AUTH_COOKIE} from "@/lib/store-auth-cookie";
import {changeAccountPassword} from "@/lib/store-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await changeAccountPassword({
      currentPassword: String(body.currentPassword || ""),
      newPassword: String(body.newPassword || ""),
      sessionToken: request.cookies.get(STORE_AUTH_COOKIE)?.value,
    });
    return NextResponse.json(result, {headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const status = (error as {status?: number}).status || 400;
    const code = String((error as {payload?: {errorCode?: string}}).payload?.errorCode || "AUTH_UNAVAILABLE");
    const safeCode = ["ACCOUNT_AUTH_REQUIRED", "ACCOUNT_PASSWORD_INCORRECT", "ACCOUNT_PASSWORD_INVALID"].includes(code)
      ? code
      : "AUTH_UNAVAILABLE";
    return NextResponse.json({success: false, errorCode: safeCode}, {status, headers: {"Cache-Control": "no-store"}});
  }
}
