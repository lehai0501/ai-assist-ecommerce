import {randomUUID} from "node:crypto";
import {NextRequest, NextResponse} from "next/server";
import {ADMIN_COOKIE, isAdminSession} from "@/lib/admin-auth";
import {generateProductDescription} from "@/lib/product-description";
import {aiBackendMode} from "@/lib/ai-service-runtime";
import {getProducts, storeBackendMode} from "@/lib/store-service";
import {missingProductQuestions, parseNewProduct, ProductInputError} from "@/lib/product-input";
import {saveNewProductDraft} from "@/lib/product-workspace-store";
import {validateGeneratedDraftFacts, type ContentOptions} from "@/lib/content-studio";
import {researchProduct} from "@/lib/product-research";
import type {ReportDraftProgress} from "@/lib/product-draft-progress";
import {ProductDescriptionError} from "@/lib/product-description-error";

export async function POST(request: NextRequest) {
  if (!isAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.json({success: false, error: "Vui lòng đăng nhập quản trị."}, {status: 401});
  if (storeBackendMode !== "mock" || aiBackendMode === "remote") return NextResponse.json({success: false, error: "Tạo sản phẩm mới hiện hỗ trợ kho demo với AI local hoặc 9router. Core API chưa có luồng tạo sản phẩm."}, {status: 501});
  try {
    const body = await request.json().catch(() => { throw new ProductInputError("Dữ liệu gửi lên không hợp lệ."); });
    const missing = missingProductQuestions(body?.product);
    if (missing.length) return NextResponse.json({success: false, errorCode: "PRODUCT_INFO_REQUIRED", questions: missing}, {status: 422});
    const product = parseNewProduct(body?.product, `product_${randomUUID()}`);
    if (body.keywords !== undefined && (typeof body.keywords !== "string" || body.keywords.length > 500)) throw new ProductInputError("Từ khóa tối đa 500 ký tự.");
    if (!["than-thien", "tre-trung", "chuyen-nghiep"].includes(body.tone)
      || !["ngan", "trung-binh", "dai"].includes(body.length)) throw new ProductInputError("Chọn giọng văn và độ dài mô tả.");
    const options: ContentOptions = {channel: "website", tone: body.tone, length: body.length, keywords: body.keywords?.trim() || product.name, raw: product.description};
    async function createDraft(report: ReportDraftProgress = () => undefined, signal = request.signal) {
      signal.throwIfAborted();
      report({stage: "catalog", message: "Đã đủ thông tin bắt buộc. Đang chọn mô tả tham khảo trong shop."});
      const catalog = await getProducts("vi");
      signal.throwIfAborted();
      const research = await researchProduct(product, catalog.products, report);
      signal.throwIfAborted();
      if (aiBackendMode !== "mock" && !research.sources.length) throw new ProductDescriptionError("Chưa lấy được nguồn về sản phẩm. Chưa bắt đầu viết mô tả; thông tin bạn nhập vẫn được giữ.");
      report({stage: "writing", message: research.sources.length
        ? `Đã tìm được ${research.sources.length} nguồn. Đang viết mô tả từ thông tin bạn xác nhận và đối chiếu quyền lợi của đúng gói.`
        : "Chế độ demo offline: đang tạo nội dung mẫu.",
        sources: research.sources.map(({title, url}) => ({title, url})), examples: research.examples.map((item) => item.name)});
      const result = await generateProductDescription(product, research, options, signal);
      signal.throwIfAborted();
      if (aiBackendMode !== "mock" && result.provider !== "router") throw new ProductDescriptionError("AI chưa trả bài viết. Chưa tạo bản nháp; thông tin bạn nhập vẫn được giữ.");
      if (result.warning) research.warnings.push(result.warning);
      const content = {description: result.description, details: result.details, research, citations: result.citations};
      const validation = validateGeneratedDraftFacts(product, {description: content.description, details: content.details});
      if (!validation.passed) throw new ProductDescriptionError(`Bài AI khác dữ kiện sản phẩm: ${validation.warnings.join(" ")} Chưa lưu bản nháp.`);
      report({stage: "saving", message: "Bài viết đã qua kiểm tra dữ kiện. Đang lưu bản nháp để bạn duyệt."});
      const record = await saveNewProductDraft(product, content);
      return {success: true, draft: record, validation, provider: result.provider, research, citations: result.citations};
    }
    if (request.headers.get("accept")?.includes("application/x-ndjson")) {
      const encoder = new TextEncoder();
      const controller = new AbortController();
      const signal = AbortSignal.any([request.signal, controller.signal]);
      const stream = new ReadableStream({
        async start(streamController) {
          const send = (event: unknown) => { if (!signal.aborted) streamController.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)); };
          // Keep the stream active while the provider is working, without
          // inventing progress or cancelling a slow generation.
          const heartbeat = setInterval(() => send({type: "heartbeat"}), 15_000);
          const stopHeartbeat = () => clearInterval(heartbeat);
          signal.addEventListener("abort", stopHeartbeat, {once: true});
          try {
            const payload = await createDraft((progress) => send({type: "progress", progress}), signal);
            send({type: "result", payload});
          } catch (error) {
            send({type: "error", error: error instanceof ProductInputError || error instanceof ProductDescriptionError ? error.message : "Không tạo được bản nháp. Thông tin đã nhập vẫn được giữ, hãy thử lại.", ...(error instanceof ProductDescriptionError ? {errorCode: error.code} : {})});
          } finally {
            clearInterval(heartbeat);
            signal.removeEventListener("abort", stopHeartbeat);
            if (!controller.signal.aborted) streamController.close();
          }
        },
        cancel() { controller.abort(); },
      });
      return new Response(stream, {headers: {"Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no"}});
    }
    return NextResponse.json(await createDraft(), {status: 201, headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const invalid = error instanceof ProductInputError;
    return NextResponse.json({success: false, error: invalid || error instanceof ProductDescriptionError ? error.message : "Không tạo và lưu được bản nháp. Vui lòng thử lại.", ...(error instanceof ProductDescriptionError ? {errorCode: error.code} : {})}, {status: invalid ? 400 : 503});
  }
}
