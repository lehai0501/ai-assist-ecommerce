import {NextRequest, NextResponse} from "next/server";

import {ADMIN_COOKIE, isAdminSession} from "@/lib/admin-auth";
import {getAdvisorSettings, getAdvisorSettingsStatus, saveAdvisorSettings} from "@/lib/advisor-settings";
import {getProducts} from "@/lib/store-service";

function authenticated(request: NextRequest) {
  return isAdminSession(request.cookies.get(ADMIN_COOKIE)?.value);
}

async function responsePayload(settings: Awaited<ReturnType<typeof getAdvisorSettings>>) {
  const catalog = await getProducts("vi");
  return {
    success: true,
    settings,
    status: getAdvisorSettingsStatus(catalog.products.map((product) => product.id)),
  };
}

export async function GET(request: NextRequest) {
  if (!authenticated(request)) {
    return NextResponse.json({success: false, errorCode: "ADMIN_AUTH_REQUIRED"}, {status: 401});
  }
  try {
    return NextResponse.json(await responsePayload(await getAdvisorSettings()), {headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({success: false, errorCode: "ADVISOR_SETTINGS_UNAVAILABLE"}, {status: 503});
  }
}

export async function PUT(request: NextRequest) {
  if (!authenticated(request)) {
    return NextResponse.json({success: false, errorCode: "ADMIN_AUTH_REQUIRED"}, {status: 401});
  }
  try {
    const body = await request.json();
    return NextResponse.json(await responsePayload(await saveAdvisorSettings(body.settings)), {headers: {"Cache-Control": "no-store"}});
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({success: false, errorCode: "ADVISOR_SETTINGS_INVALID"}, {status: 400});
    }
    return NextResponse.json({success: false, errorCode: "ADVISOR_SETTINGS_SAVE_FAILED"}, {status: 503});
  }
}
