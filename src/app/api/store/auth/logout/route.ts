import {NextRequest, NextResponse} from "next/server";

import {STORE_AUTH_COOKIE, storeAuthCookieOptions} from "@/lib/store-auth-cookie";
import {logoutAccount} from "@/lib/store-service";

export async function POST(request: NextRequest) {
  try {
    await logoutAccount(request.cookies.get(STORE_AUTH_COOKIE)?.value);
  } catch {
    // Clear the browser cookie even if Core is temporarily unavailable.
  }
  const response = NextResponse.json({success: true}, {headers: {"Cache-Control": "no-store"}});
  response.cookies.set(STORE_AUTH_COOKIE, "", {...storeAuthCookieOptions, maxAge: 0});
  return response;
}
