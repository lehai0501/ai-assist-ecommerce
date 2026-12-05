export type AiBackendMode = "mock" | "remote" | "router";

const configuredMode = String(process.env.AI_BACKEND_MODE || "mock").trim().toLowerCase();
export const aiBackendMode: AiBackendMode = configuredMode === "remote"
  ? "remote"
  : configuredMode === "router"
    ? "router"
    : "mock";
const aiPrefix = normalizePrefix(process.env.CORE_API_AI_PREFIX || "/api/ai");

function normalizePrefix(value: string) {
  const trimmed = String(value || "").trim();
  if (!trimmed || trimmed === "/") return "";
  return `/${trimmed.replace(/^\/+|\/+$/g, "")}`;
}

export function aiServicePath(path: string) {
  return `${aiPrefix}/${path.replace(/^\/+/, "")}`;
}

export function getAiRuntimeStatus() {
  const routerBaseUrl = process.env.AI_ROUTER_BASE_URL || process.env.NINE_ROUTER_BASE_URL || null;
  const routerModel = process.env.AI_ROUTER_MODEL || process.env.NINE_ROUTER_MODEL || null;
  const routerWireApi = String(process.env.AI_ROUTER_WIRE_API || "responses").trim().toLowerCase() === "chat_completions"
    ? "chat_completions"
    : "responses";
  return {
    mode: aiBackendMode,
    prefix: aiPrefix,
    routerConfigured: Boolean(String(routerBaseUrl || "").trim()),
    routerBaseUrl,
    routerModel,
    routerWireApi,
  };
}
