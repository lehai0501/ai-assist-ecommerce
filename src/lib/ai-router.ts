import "server-only";

export {parseRouterJson} from "./ai-router-parse";

type RouterMessage = {role: "system" | "user" | "assistant"; content: string};

type RouterResponse = {
  choices?: Array<{message?: {content?: unknown}; finish_reason?: string}>;
  model?: string;
  usage?: {prompt_tokens?: number; completion_tokens?: number; total_tokens?: number};
};

const configuredBaseUrl = String(process.env.AI_ROUTER_BASE_URL || "http://127.0.0.1:20128/v1")
  .trim()
  .replace(/\/+$/, "");
const routerApiKey = String(process.env.AI_ROUTER_API_KEY || process.env.NINE_ROUTER_API_KEY || "").trim();
const routerModel = String(process.env.AI_ROUTER_MODEL || "cx/gpt-reserve").trim();
const routerTimeoutMs = Math.max(3_000, Math.min(120_000, Number(process.env.AI_ROUTER_TIMEOUT_MS) || 20_000));

function routerError(code: string, status = 503, cause?: unknown) {
  const error = new Error(code, cause === undefined ? undefined : {cause}) as Error & {status?: number};
  error.status = status;
  return error;
}

export function getRouterRuntimeStatus() {
  return {
    baseUrl: configuredBaseUrl,
    model: routerModel,
    configured: Boolean(configuredBaseUrl),
    hasApiKey: Boolean(routerApiKey),
    timeoutMs: routerTimeoutMs,
  };
}

export async function routerChat(messages: RouterMessage[], options: {json?: boolean; temperature?: number; maxTokens?: number} = {}) {
  const body: Record<string, unknown> = {
    model: routerModel,
    messages,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.maxTokens ?? 800,
  };
  // Some providers behind 9router ignore or delay response_format. Callers still
  // validate JSON after receiving the model text, so the prompt remains portable.

  let response: Response;
  try {
    response = await fetch(`${configuredBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(routerApiKey ? {Authorization: `Bearer ${routerApiKey}`} : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(routerTimeoutMs),
    });
  } catch (error) {
    throw routerError("AI_ROUTER_UNAVAILABLE", 503, error);
  }

  const payload = await response.json().catch(() => ({})) as RouterResponse & {error?: unknown};
  if (!response.ok) {
    const status = response.status === 401 || response.status === 403 ? 503 : response.status === 429 ? 503 : 503;
    throw routerError(response.status === 401 ? "AI_ROUTER_AUTH_FAILED" : "AI_ROUTER_REQUEST_FAILED", status, payload.error);
  }
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw routerError("AI_ROUTER_EMPTY_RESPONSE");
  return {content: content.trim(), model: String(payload.model || routerModel), usage: payload.usage || null};
}
