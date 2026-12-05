import {NextRequest, NextResponse} from "next/server";

import {ADMIN_COOKIE, isAdminSession} from "@/lib/admin-auth";
import {createContentDraft, listContentDrafts, updateContentDraftStatus, type ContentDraftStatus} from "@/lib/content-draft-store";

function authenticated(request: NextRequest) {
  return isAdminSession(request.cookies.get(ADMIN_COOKIE)?.value);
}

export async function GET(request: NextRequest) {
  if (!authenticated(request)) return NextResponse.json({success: false, errorCode: "ADMIN_AUTH_REQUIRED"}, {status: 401});
  return NextResponse.json({success: true, drafts: await listContentDrafts()}, {headers: {"Cache-Control": "no-store"}});
}

export async function POST(request: NextRequest) {
  if (!authenticated(request)) return NextResponse.json({success: false, errorCode: "ADMIN_AUTH_REQUIRED"}, {status: 401});
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || typeof body.productId !== "string" || typeof body.productName !== "string" || !body.draft || !body.lockedFacts || !body.validation) {
      return NextResponse.json({success: false, errorCode: "CONTENT_DRAFT_INVALID"}, {status: 400});
    }
    const record = await createContentDraft({
      productId: body.productId,
      productName: body.productName,
      channel: String(body.channel || "website"),
      tone: String(body.tone || "than-thien"),
      length: String(body.length || "trung-binh"),
      keywords: String(body.keywords || ""),
      raw: String(body.raw || ""),
      draft: body.draft,
      lockedFacts: body.lockedFacts,
      validation: body.validation,
      status: "draft",
      provider: typeof body.provider === "string" ? body.provider : undefined,
      model: typeof body.model === "string" ? body.model : undefined,
    });
    return NextResponse.json({success: true, draft: record}, {status: 201, headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({success: false, errorCode: "CONTENT_DRAFT_SAVE_FAILED"}, {status: 503});
  }
}

export async function PUT(request: NextRequest) {
  if (!authenticated(request)) return NextResponse.json({success: false, errorCode: "ADMIN_AUTH_REQUIRED"}, {status: 401});
  try {
    const body = await request.json();
    const status = body.status as ContentDraftStatus;
    if (typeof body.id !== "string" || !["draft", "approved", "rejected"].includes(status)) {
      return NextResponse.json({success: false, errorCode: "CONTENT_DRAFT_STATUS_INVALID"}, {status: 400});
    }
    const draft = await updateContentDraftStatus(body.id, status);
    if (!draft) return NextResponse.json({success: false, errorCode: "CONTENT_DRAFT_NOT_FOUND"}, {status: 404});
    return NextResponse.json({success: true, draft}, {headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({success: false, errorCode: "CONTENT_DRAFT_STATUS_FAILED"}, {status: 503});
  }
}
