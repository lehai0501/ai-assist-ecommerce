import {NextRequest, NextResponse} from "next/server";

import {getBanners} from "@/lib/store-service";

export async function GET(request: NextRequest) {
  try {
    const data = await getBanners(request.nextUrl.searchParams.get("locale"));
    return NextResponse.json(data, {headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({success: false, errorCode: "BANNERS_UNAVAILABLE", banners: []}, {status: 503});
  }
}
