import {NextRequest, NextResponse} from "next/server";

import {cancelOrder, cookieNameForOrder, getOrder} from "@/lib/store-service";
import {STORE_AUTH_COOKIE} from "@/lib/store-auth-cookie";
import {cookies} from "next/headers";

export async function GET(_request: NextRequest, context: {params: Promise<{code: string}>}) {
  const {code} = await context.params;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieNameForOrder(code))?.value;
    const sessionToken = cookieStore.get(STORE_AUTH_COOKIE)?.value;
    const data = await getOrder(code, token, sessionToken);
    return NextResponse.json(data, {headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const status = (error as {status?: number}).status || 403;
    const payload = (error as {payload?: {errorCode?: string}}).payload;
    return NextResponse.json({success: false, errorCode: payload?.errorCode || "ORDER_ACCESS_DENIED"}, {status, headers: {"Cache-Control": "no-store"}});
  }
}

export async function POST(_request: NextRequest, context: {params: Promise<{code: string}>}) {
  const {code} = await context.params;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieNameForOrder(code))?.value;
    const sessionToken = cookieStore.get(STORE_AUTH_COOKIE)?.value;
    const data = await cancelOrder(code, token, sessionToken);
    return NextResponse.json(data, {headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const status = (error as {status?: number}).status || 409;
    const payload = (error as {payload?: {errorCode?: string}}).payload;
    return NextResponse.json({success: false, errorCode: payload?.errorCode || "ORDER_CANCEL_FAILED"}, {status, headers: {"Cache-Control": "no-store"}});
  }
}
