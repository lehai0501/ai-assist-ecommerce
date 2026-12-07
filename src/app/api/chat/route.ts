import {NextRequest, NextResponse} from "next/server";

import {generateChatResponse} from "@/lib/ai-service";

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const body = await request.json().catch(() => null);
    const question = typeof body?.question === "string" ? body.question.trim() : "";
    if (!question || question.length > 300 || (body.productId != null && typeof body.productId !== "string")) {
      return NextResponse.json({success: false, errorCode: "QUESTION_INVALID"}, {status: 400});
    }
    const result = await generateChatResponse({question, productId: body.productId || null, history: body.history});
    return NextResponse.json(result, {headers: {"Cache-Control": "no-store", "Server-Timing": `chat;dur=${Math.round(performance.now() - startedAt)}`}});
  } catch (error) {
    const status = (error as {status?: number}).status || 503;
    const rawCode = error instanceof Error ? error.message : "CHAT_UNAVAILABLE";
    const errorCode = rawCode === "PRODUCT_NOT_FOUND" ? rawCode : "CHAT_UNAVAILABLE";
    const safeStatus = errorCode === "PRODUCT_NOT_FOUND" ? 404 : Math.min(Math.max(status, 500), 503);
    return NextResponse.json({success: false, errorCode, error: "Dịch vụ trợ lý chưa sẵn sàng. Vui lòng thử lại."}, {status: safeStatus});
  }
}
