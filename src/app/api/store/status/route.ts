import {NextResponse} from "next/server";
import {connection} from "next/server";
import {getAiServiceStatus} from "@/lib/ai-service";
import {getStoreServiceStatus} from "@/lib/store-service";

/**
 * Safe diagnostics for the deployment owner. Never return the HMAC secret or
 * any bot token; this endpoint only reports whether the server is configured.
 */
export async function GET() {
  await connection();
  const store = getStoreServiceStatus();
  const ai = getAiServiceStatus();
  return NextResponse.json(
    {
      success: true,
      mode: store.mode,
      coreConfigured: store.coreConfigured,
      aiMode: ai.mode,
      advisorSettingsMode: ai.mode === "remote" ? "core" : "local",
      aiRouterConfigured: ai.routerConfigured,
      aiRouterBaseUrl: ai.routerBaseUrl,
      aiRouterModel: ai.routerModel,
      aiRouterWireApi: ai.routerWireApi,
      liveQr: store.mode === "core",
      vietQr: true,
      localData: store.mode === "mock",
      clientId: store.clientId,
    },
    {headers: {"Cache-Control": "no-store"}},
  );
}
