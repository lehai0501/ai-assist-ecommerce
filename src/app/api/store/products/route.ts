import {NextRequest, NextResponse} from "next/server";

import {getProducts} from "@/lib/store-service";

export async function GET(request: NextRequest) {
  try {
    const data = await getProducts(request.nextUrl.searchParams.get("locale"));
    return NextResponse.json(data, {headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({success: false, errorCode: "CATALOG_UNAVAILABLE"}, {status: 503});
  }
}
