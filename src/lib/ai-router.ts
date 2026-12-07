import "server-only";
import {Agent} from "undici";

export {parseRouterJson} from "./ai-router-parse";

type RouterMessage = {role: "system" | "user" | "assistant"; content: string};

type RouterResponse = {
  choices?: Array<{message?: {content?: unknown}; finish_reason?: string}>;
  model?: string;
  usage?: {prompt_tokens?: number; completion_tokens?: number; total_tokens?: number};
};

type RouterResponsesResponse = {
  model?: string;
  output?: Array<{
    type?: string;
    status?: string;
    action?: {sources?: Array<{url?: string; title?: string}>};
    content?: Array<{type?: string; text?: unknown; annotations?: Array<{type?: string; url?: string; title?: string}>}>;
  }>;
  usage?: {input_tokens?: number; output_tokens?: number; total_tokens?: number};
};

const configuredBaseUrl = String(process.env.AI_ROUTER_BASE_URL || process.env.NINE_ROUTER_BASE_URL || "http://127.0.0.1:20128/v1")
  .trim()
  .replace(/\/+$/, "");
const routerApiKey = String(process.env.AI_ROUTER_API_KEY || process.env.NINE_ROUTER_API_KEY || "").trim();
const routerModel = String(process.env.AI_ROUTER_MODEL || process.env.NINE_ROUTER_MODEL || "cx/gpt-reserve").trim();
const routerWireApi = String(process.env.AI_ROUTER_WIRE_API || "responses").trim().toLowerCase() === "chat_completions"
  ? "chat_completions"
  : "responses";
const routerTimeoutMs = Math.max(3_000, Math.min(120_000, Number(process.env.AI_ROUTER_TIMEOUT_MS) || 20_000));
// Node's fetch also has transport timeouts, independent of AbortSignal.
const productDispatcher = new Agent({headersTimeout: 0, bodyTimeout: 0});

function routerError(code: string, status = 503, cause?: unknown) {
  const error = new Error(code, cause === undefined ? undefined : {cause}) as Error & {status?: number};
  error.status = status;
  return error;
}

export function getRouterRuntimeStatus() {
  return {
    baseUrl: configuredBaseUrl,
    model: routerModel,
    wireApi: routerWireApi,
    configured: Boolean(configuredBaseUrl),
    hasApiKey: Boolean(routerApiKey),
    timeoutMs: routerTimeoutMs,
  };
}

export async function routerChat(messages: RouterMessage[], options: {json?: boolean; webSearch?: boolean; webSearchMaxCalls?: number; webSearchContextSize?: "low" | "medium"; schema?: {name: string; schema: Record<string, unknown>}; temperature?: number; maxTokens?: number; timeoutMs?: number | null; model?: string; signal?: AbortSignal; reasoningEffort?: "low" | "medium"} = {}) {
  const isResponses = routerWireApi === "responses";
  if (options.webSearch && !isResponses) throw routerError("AI_WEB_SEARCH_REQUIRES_RESPONSES");
  const body: Record<string, unknown> = isResponses
    ? {
        model: options.model || routerModel,
        input: messages,
        temperature: options.temperature ?? 0.2,
        max_output_tokens: options.maxTokens ?? 800,
      }
    : {
        model: options.model || routerModel,
        messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 800,
      };
  // Some providers behind 9router ignore or delay response_format. Callers still
  // validate JSON after receiving the model text, so the prompt remains portable.
  if (options.schema) {
    const format = {type: "json_schema", name: options.schema.name, strict: true, schema: options.schema.schema};
    if (isResponses) body.text = {format};
    else body.response_format = {type: "json_schema", json_schema: {name: format.name, strict: true, schema: format.schema}};
  }
  if (options.webSearch) {
    body.tools = [{type: "web_search", search_context_size: options.webSearchContextSize || "low"}];
    body.tool_choice = "required";
    body.max_tool_calls = Math.min(3, Math.max(1, Math.floor(options.webSearchMaxCalls || 1)));
    body.include = ["web_search_call.action.sources"];
  }
  if (options.reasoningEffort) {
    if (isResponses) body.reasoning = {effort: options.reasoningEffort};
    else body.reasoning_effort = options.reasoningEffort;
  }

  let response: Response;
  try {
    response = await fetch(`${configuredBaseUrl}/${isResponses ? "responses" : "chat/completions"}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(routerApiKey ? {Authorization: `Bearer ${routerApiKey}`} : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      ...(options.timeoutMs === null ? {dispatcher: productDispatcher} : {}),
      // Null explicitly disables the deadline for quality-first AI work.
      // Caller-owned cancellation and conversational deadlines still apply.
      signal: options.signal || (options.timeoutMs === null ? undefined : AbortSignal.timeout(Math.min(routerTimeoutMs, Math.max(1000, options.timeoutMs || routerTimeoutMs)))),
    });
  } catch (error) {
    throw routerError("AI_ROUTER_UNAVAILABLE", 503, error);
  }

  const payload = await response.json().catch((error) => {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) throw error;
    return {};
  }) as (RouterResponse & RouterResponsesResponse) & {error?: unknown};
  if (!response.ok) {
    const status = response.status === 401 || response.status === 403 ? 503 : response.status === 429 ? 503 : 503;
    throw routerError(response.status === 401 ? "AI_ROUTER_AUTH_FAILED" : "AI_ROUTER_REQUEST_FAILED", status, payload.error);
  }
  const content = isResponses
    ? payload.output?.flatMap((item) => item.content || [])
        .filter((item) => item.type === "output_text" && typeof item.text === "string")
        .map((item) => String(item.text))
        .join("\n")
    : payload.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw routerError("AI_ROUTER_EMPTY_RESPONSE");
  const webSearchPerformed = Boolean(payload.output?.some((item) => item.type === "web_search_call" && item.status === "completed"));
  const citations = payload.output?.flatMap((item) => item.content || []).flatMap((item) => item.annotations || [])
    .flatMap((annotation) => annotation.type === "url_citation" && typeof annotation.url === "string" ? [{url: annotation.url, title: annotation.title || annotation.url}] : []) || [];
  const toolSources = payload.output?.filter((item) => item.type === "web_search_call" && item.status === "completed")
    .flatMap((item) => item.action?.sources || [])
    .flatMap((source) => typeof source.url === "string" ? [{url: source.url, title: source.title || source.url}] : []) || [];
  const webSources = [...citations, ...toolSources].filter((source, index, items) => items.findIndex((item) => item.url === source.url) === index);
  return {content: content.trim(), model: String(payload.model || options.model || routerModel), usage: payload.usage || null, webSearchPerformed, webSources};
}
