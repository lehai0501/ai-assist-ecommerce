import {NextRequest, NextResponse} from "next/server";

import {ADMIN_COOKIE, adminCookieOptions, createAdminSession, verifyAdminCredentials} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  if (!verifyAdminCredentials(String(body.email || ""), String(body.password || ""))) {
    return NextResponse.json({success: false, errorCode: "ADMIN_LOGIN_FAILED"}, {status: 401});
  }
  const response = NextResponse.json({success: true});
  response.cookies.set(ADMIN_COOKIE, createAdminSession(), adminCookieOptions);
  return response;
}
