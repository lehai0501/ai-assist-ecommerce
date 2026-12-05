import {NextRequest, NextResponse} from "next/server";

import {ADMIN_COOKIE, isAdminSession} from "@/lib/admin-auth";
import {generateContentResponse} from "@/lib/ai-service";
import type {ContentOptions} from "@/lib/content-studio";
import {getProducts} from "@/lib/store-service";

export async function POST(request: NextRequest) {
  if (!isAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({success: false, errorCode: "ADMIN_AUTH_REQUIRED"}, {status: 401});
  }
  try {
    const body = await request.json();
    const catalog = await getProducts("vi");
    const product = catalog.products.find((item) => item.id === String(body.productId || ""));
    if (!product) return NextResponse.json({success: false, errorCode: "PRODUCT_NOT_FOUND"}, {status: 404});
    if (typeof body.keywords !== "string" || body.keywords.length > 500 || (body.raw !== undefined && (typeof body.raw !== "string" || body.raw.length > 4000))) {
      return NextResponse.json({success: false, errorCode: "CONTENT_INPUT_INVALID", error: "Từ khóa hoặc mô tả thô không hợp lệ."}, {status: 400});
    }
    const options = {
      channel: String(body.channel || "website"),
      tone: String(body.tone || "than-thien"),
      length: String(body.length || "trung-binh"),
      keywords: String(body.keywords || ""),
      raw: String(body.raw || ""),
    } as ContentOptions;
    if (!(["website", "facebook", "tiktok", "zalo"] as string[]).includes(options.channel)
      || !(["than-thien", "tre-trung", "chuyen-nghiep"] as string[]).includes(options.tone)
      || !(["ngan", "trung-binh", "dai"] as string[]).includes(options.length)) {
      return NextResponse.json({success: false, errorCode: "CONTENT_OPTIONS_INVALID"}, {status: 400});
    }
    return NextResponse.json(await generateContentResponse(product, options), {headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const errorCode = error instanceof Error ? error.message : "CONTENT_GENERATION_FAILED";
    const status = errorCode === "KEYWORDS_REQUIRED" || errorCode === "CONTENT_OPTIONS_INVALID" ? 400 : 503;
    return NextResponse.json({success: false, errorCode, error: status === 400 ? "Dữ liệu tạo nội dung không hợp lệ." : "Dịch vụ AI chưa sẵn sàng."}, {status});
  }
}
