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
  return {
    mode: aiBackendMode,
    prefix: aiPrefix,
    routerConfigured: Boolean(String(process.env.AI_ROUTER_BASE_URL || "").trim()),
    routerModel: process.env.AI_ROUTER_MODEL || null,
  };
}
