import {NextRequest, NextResponse} from "next/server";

import bannersSnapshot from "../../../../../../../public/demo-assets/banners.json";
import {getStoreBinary, storeBackendMode} from "@/lib/store-service";

export async function GET(request: NextRequest, context: {params: Promise<{id: string}>}) {
  const {id} = await context.params;
  if (storeBackendMode === "core") {
    try {
      const result = await getStoreBinary(`banners/${encodeURIComponent(id)}/image`);
      if (result.redirectUrl) return NextResponse.redirect(result.redirectUrl, 307);
      return new NextResponse(result.body, {headers: {"Content-Type": result.contentType, "Cache-Control": result.cacheControl}});
    } catch {
      return new NextResponse(null, {status: 404});
    }
  }
  const banner = bannersSnapshot.banners.find((item) => item.id === id);
  if (!banner?.imageUrl) return new NextResponse(null, {status: 404});
  return NextResponse.redirect(new URL(banner.imageUrl, request.nextUrl.origin), 307);
}
