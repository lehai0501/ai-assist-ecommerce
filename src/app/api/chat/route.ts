import {NextRequest, NextResponse} from "next/server";

import {generateChatResponse} from "@/lib/ai-service";

function publicErrorCode(error: unknown) {
  const code = error instanceof Error ? error.message : "";
  return ["PRODUCT_NOT_FOUND", "AI_CHAT_INVALID_RESPONSE", "AI_CHAT_CIRCUIT_OPEN"].includes(code) ? code : "CHAT_UNAVAILABLE";
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const body = await request.json().catch(() => null);
    const question = typeof body?.question === "string" ? body.question.trim() : "";
    if (!question || question.length > 300 || (body.productId != null && typeof body.productId !== "string")) {
      return NextResponse.json({success: false, errorCode: "QUESTION_INVALID"}, {status: 400});
    }
    const input = {question, productId: body.productId || null, history: body.history};
    if (request.headers.get("accept")?.includes("application/x-ndjson")) {
      const encoder = new TextEncoder();
      const controller = new AbortController();
      const signal = AbortSignal.any([request.signal, controller.signal]);
      const stream = new ReadableStream({
        async start(output) {
          const send = (event: unknown) => {
            if (!signal.aborted) output.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
          };
          const heartbeat = setInterval(() => send({type: "heartbeat"}), 15_000);
          const stopHeartbeat = () => clearInterval(heartbeat);
          signal.addEventListener("abort", stopHeartbeat, {once: true});
          try {
            const payload = await generateChatResponse(input, signal, (progress) => send({type: "progress", progress}));
            send({type: "result", payload});
          } catch (error) {
            send({type: "error", errorCode: publicErrorCode(error)});
          } finally {
            clearInterval(heartbeat);
            signal.removeEventListener("abort", stopHeartbeat);
            if (!controller.signal.aborted) output.close();
          }
        },
        cancel() { controller.abort(); },
      });
      return new Response(stream, {headers: {"Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no"}});
    }
    const result = await generateChatResponse(input, request.signal);
    return NextResponse.json(result, {headers: {"Cache-Control": "no-store", "Server-Timing": `chat;dur=${Math.round(performance.now() - startedAt)}`}});
  } catch (error) {
    const status = (error as {status?: number}).status || 503;
    const errorCode = publicErrorCode(error);
    const safeStatus = errorCode === "PRODUCT_NOT_FOUND" ? 404 : Math.min(Math.max(status, 500), 503);
    return NextResponse.json({success: false, errorCode, error: "Dịch vụ trợ lý chưa sẵn sàng. Vui lòng thử lại."}, {status: safeStatus});
  }
}
