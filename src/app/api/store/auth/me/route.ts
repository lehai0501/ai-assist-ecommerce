import {NextRequest, NextResponse} from "next/server";

import {STORE_AUTH_COOKIE} from "@/lib/store-auth-cookie";
import {getAccount} from "@/lib/store-service";

export async function GET(request: NextRequest) {
  try {
    const result = await getAccount(request.cookies.get(STORE_AUTH_COOKIE)?.value);
    return NextResponse.json(result, {headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({success: false, account: null, errorCode: "AUTH_UNAVAILABLE"}, {status: 503, headers: {"Cache-Control": "no-store"}});
  }
}
