import {NextRequest, NextResponse} from "next/server";
import {ADMIN_COOKIE, isAdminSession} from "@/lib/admin-auth";
import {storeBackendMode} from "@/lib/store-service";
import {ProductInputError} from "@/lib/product-input";
import {publishNewProduct} from "@/lib/product-workspace-store";

export async function POST(request: NextRequest) {
  if (!isAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.json({success: false, error: "Vui lòng đăng nhập quản trị."}, {status: 401});
  if (storeBackendMode !== "mock") return NextResponse.json({success: false, error: "Core API chưa hỗ trợ tạo sản phẩm từ màn hình này."}, {status: 501});
  try {
    const body = await request.json().catch(() => { throw new ProductInputError("Dữ liệu gửi lên không hợp lệ."); });
    if (typeof body?.draftId !== "string" || !body.draftId) throw new ProductInputError("Hãy tạo mô tả trước khi lưu sản phẩm.");
    const product = await publishNewProduct(body.draftId, body);
    return NextResponse.json({success: true, product}, {status: 201, headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    const invalid = error instanceof ProductInputError;
    return NextResponse.json({success: false, error: invalid ? error.message : "Không lưu được sản phẩm. Vui lòng thử lại."}, {status: invalid ? 400 : 503});
  }
}
