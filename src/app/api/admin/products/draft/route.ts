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
    const research = await researchProduct(product, (await getProducts("vi")).products);
    const options: ContentOptions = {channel: "website", tone: body.tone, length: body.length, keywords: body.keywords?.trim() || product.name, raw: product.description};
    const result = await generateProductDescription(product, research, options);
    if ("questions" in result) return NextResponse.json({success: false, errorCode: "PRODUCT_INFO_REQUIRED", questions: result.questions.map((question) => ({field: "description", question})), research}, {status: 422});
    if (result.warning) research.warnings.push(result.warning);
    const content = {description: result.description, details: result.details, research, citations: result.citations};
    const record = await saveNewProductDraft(product, content);
    const validation = validateGeneratedDraftFacts(product, {description: content.description, details: content.details});
    return NextResponse.json({success: true, draft: record, validation, provider: result.provider, research, citations: result.citations}, {status: 201, headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const invalid = error instanceof ProductInputError;
    return NextResponse.json({success: false, error: invalid ? error.message : "Không tạo và lưu được bản nháp. Vui lòng thử lại."}, {status: invalid ? 400 : 503});
  }
}
