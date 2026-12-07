import "server-only";

import {advise, conversationContext, validateHistory, type AdvisorHint, type ChatRequest} from "./advisor-conversation";
import {normalize} from "./advisor-language";
import {getAdvisorSettings, getLocalProductEconomics} from "./advisor-settings";
import {aiBackendMode, aiServicePath, getAiRuntimeStatus} from "./ai-service-runtime";
import {parseRouterJson, routerChat} from "./ai-router";
import {isOutOfScopeQuestion, OUT_OF_SCOPE_ANSWER} from "./ai-scope";
import {coreFetch} from "./core-api";
import {createContentDraft, validateGeneratedDraftFacts, type ContentOptions} from "./content-studio";
import {getProducts} from "./store-service";
import type {Product} from "./types";
import {ADVISOR_WRITER_PROMPT, conversationalPlan, validateWrittenAdvice} from "./advisor-writer";
import {chatRuntimePolicy, needsSemanticHelp, requestsDetailedWording, withinChatDeadline} from "./advisor-response-policy";
import {ADVISOR_INTENT_PROMPT} from "./advisor-training";
import {advisorRouterHealth} from "./advisor-router-health";
import type {ReportAdvisorProgress} from "./advisor-progress";

export type {ChatHistoryEntry, ChatRequest} from "./advisor-conversation";

function routerFallbackEnabled() {
  return String(process.env.AI_ROUTER_FALLBACK_TO_MOCK || "true").trim().toLowerCase() !== "false";
}

function publicChat(result: ReturnType<typeof advise>) {
  const response = {...result};
  delete response.advicePlan;
  return response;
}

async function extractAdvisorHint(input: ChatRequest, products: Product[], signal: AbortSignal): Promise<AdvisorHint> {
  const context = conversationContext(input, products);
  const allowedCategories = [...new Set(products.map((product) => normalize(product.category)).filter((category) => category && category !== "demo"))];
  const response = await routerChat([
    {role: "system", content: ADVISOR_INTENT_PROMPT},
    {role: "user", content: JSON.stringify({question: input.question, history: validateHistory(input.history).slice(-12), confirmedContext: {
      purpose: context.purpose, categories: context.categories, excludedCategories: context.excludedCategories,
      budgetMax: context.budgetMax, flexibleBudget: context.flexibleBudget, durationMonths: context.durationMonths,
      minimumWarrantyMonths: context.minimumWarranty, profile: context.profile, constraints: context.constraints.trim().slice(-1800),
    }, allowedCategories,
      catalog: products.filter((p) => p.category.toLowerCase() !== "demo").map((p) => ({id: p.id, category: p.category, name: p.name, description: p.description}))})},
  ], {json: true, temperature: 0, maxTokens: 1200, ...chatRuntimePolicy(), signal, reasoningEffort: chatRuntimePolicy().natural ? "medium" : "low"});
  const parsed = parseRouterJson<{categories?: unknown; evidence?: unknown; priority?: unknown; objection?: unknown; preferenceEvidence?: unknown}>(response.content);
  if (!parsed || !Array.isArray(parsed.categories) || typeof parsed.evidence !== "string" || parsed.evidence.trim().length < 3 || !input.question.toLowerCase().includes(parsed.evidence.toLowerCase())) return {};
  const hint: AdvisorHint = {categories: parsed.categories.filter((category): category is string => typeof category === "string" && allowedCategories.includes(category)).slice(0, 3)};
  if (typeof parsed.preferenceEvidence === "string" && parsed.preferenceEvidence.trim().length >= 3 && context.constraints.toLowerCase().includes(parsed.preferenceEvidence.toLowerCase())) {
    if (["balanced", "saving", "trial", "reliability", "long_term"].includes(String(parsed.priority))) hint.priority = parsed.priority as AdvisorHint["priority"];
    if (["price", "trust", "setup"].includes(String(parsed.objection))) hint.objection = parsed.objection as AdvisorHint["objection"];
  }
  return hint;
}

export async function generateChatResponse(input: ChatRequest, requestSignal?: AbortSignal, report: ReportAdvisorProgress = () => undefined) {
  const startedAt = Date.now();
  requestSignal?.throwIfAborted();
  report({stage: "context", message: "Đang đọc câu hỏi và ngữ cảnh hội thoại để hiểu nhu cầu của bạn."});
  if (isOutOfScopeQuestion(input.question)) {
    return {success: true, answer: OUT_OF_SCOPE_ANSWER, intent: {purpose: input.question, budgetMax: null, durationMonths: null}, recommendations: [], needsClarification: false, clarifyingQuestion: "", outOfScope: true, provider: "guardrail" as const};
  }
  if (aiBackendMode === "remote") return coreFetch<ReturnType<typeof advise>>(aiServicePath("chat"), {method: "POST", body: JSON.stringify({...input, history: validateHistory(input.history)})});
  const [settings, catalog] = await Promise.all([getAdvisorSettings(), getProducts("vi")]);
  requestSignal?.throwIfAborted();
  report({stage: "selection", message: "Đang đối chiếu nhu cầu với giá, quyền lợi, bảo hành và tình trạng các gói trong shop."});
  const customerContext = conversationContext(input, catalog.products);
  let local = advise(input, catalog.products, settings, getLocalProductEconomics());
  if (aiBackendMode === "mock") return {...publicChat(local), provider: "mock" as const};
  const policy = chatRuntimePolicy();
  const semantic = needsSemanticHelp(local, input.question);
  const social = /^(xin chao|chao|hello|hi|cam on|thanks)( ban| shop| nhe)?$/.test(normalize(input.question));
  const write = !social && (policy.natural || (!semantic && Boolean(local.advicePlan) && requestsDetailedWording(input.question)));
  if (!semantic && !write) return {...publicChat(local), provider: "catalog" as const, answerStyle: "local" as const};
  const release = advisorRouterHealth.acquire();
  if (!release) {
    if (policy.natural || !routerFallbackEnabled()) throw new Error("AI_CHAT_CIRCUIT_OPEN");
    return {...publicChat(local), provider: "catalog" as const, answerStyle: "local" as const, fallbackReason: "AI_CHAT_CIRCUIT_OPEN"};
  }
  try {
    const result = await withinChatDeadline(async (signal) => {
      if (semantic) {
        report({stage: "selection", message: "AI đang làm rõ nhu cầu từ hội thoại để chọn nhóm sản phẩm phù hợp."});
        const hint = await extractAdvisorHint(input, catalog.products, signal);
        const grounded = advise(input, catalog.products, settings, getLocalProductEconomics(), hint);
        if (!policy.natural) return {...publicChat(grounded), provider: "router" as const, answerStyle: "local" as const};
        local = grounded;
      }
      const advicePlan = conversationalPlan(local.advicePlan || {stage: "recommend", priority: "balanced", facts: {primary: local.answer}, requiredFacts: ["primary"], question: ""},
        local.advicePlan ? local.recommendations.flatMap((r) => catalog.products.filter((p) => p.id === r.productId)) : [],
        validateHistory(input.history).filter((entry) => entry.role === "assistant").slice(-2).map((entry) => entry.content));
      report({stage: "writing", message: "AI đang soạn lời tư vấn theo câu hỏi và các gói phù hợp, giải thích khác biệt và điều kiện cần lưu ý."});
      const writing = await routerChat([
        {role: "system", content: ADVISOR_WRITER_PROMPT},
        // Include both sides of recent turns so AI understands short replies
        // and the choices the customer has already seen.
        {role: "user", content: JSON.stringify({question: input.question, history: validateHistory(input.history).slice(-12), customerProfile: {
          priority: customerContext.profile.priority, objection: customerContext.profile.objection, declinedUpgrade: customerContext.profile.declinedUpgrade,
          purpose: customerContext.purpose, constraints: customerContext.constraints.trim().slice(-1200),
        }, atomic: advicePlan.atomic || false, confirmedPriority: advicePlan.priority, intent: local.intent, stage: advicePlan.stage, facts: advicePlan.facts, requiredFacts: advicePlan.requiredFacts, suggestedQuestion: advicePlan.question})},
      ], {json: true, temperature: 0.25, maxTokens: 2400, model: policy.model, timeoutMs: policy.timeoutMs, signal, reasoningEffort: policy.natural ? "medium" : "low"});
      report({stage: "validation", message: "Đã nhận câu trả lời từ AI. Đang kiểm tra giá, thời hạn, bảo hành và các dữ kiện sản phẩm trước khi gửi."});
      const answer = validateWrittenAdvice(parseRouterJson(writing.content), advicePlan);
      if (!answer && (policy.natural || !routerFallbackEnabled())) throw new Error("AI_CHAT_INVALID_RESPONSE");
      return {...publicChat(local), ...(answer ? {answer} : {fallbackReason: "AI_CHAT_INVALID_RESPONSE"}), provider: answer ? "router" as const : "catalog" as const, answerStyle: answer ? "ai" as const : "local" as const};
    }, policy.timeoutMs === null ? null : Math.max(1, policy.timeoutMs - (Date.now() - startedAt)), requestSignal);
    release(!("fallbackReason" in result));
    return result;
  } catch (error) {
    release(requestSignal?.aborted ? null : false);
    if (policy.natural || !routerFallbackEnabled()) throw error;
    return {...publicChat(local), provider: "catalog" as const, answerStyle: "local" as const, fallbackReason: error instanceof Error && error.message === "AI_CHAT_DEADLINE" ? "AI_CHAT_DEADLINE" : "AI_ROUTER_UNAVAILABLE"};
  }
}

export async function generateContentResponse(product: Product, options: ContentOptions) {
  const local = createContentDraft(product, options);
  if (aiBackendMode === "mock") return {success: true, ...local, provider: "mock" as const};
  if (aiBackendMode === "router") {
    try {
      const response = await routerChat([
        {
          role: "system",
          content: "Bạn là Content Studio cho shop. Chỉ trả JSON hợp lệ với các trường title, shortDescription, introduction, targetAudience (mảng chuỗi), usage (mảng chuỗi), warnings (mảng chuỗi), faq (mảng object question/answer), marketingContent. Không được thay đổi dữ kiện khóa từ catalog và không được tự tạo giá, tồn kho, thời hạn, bảo hành hoặc tình trạng.",
        },
        {
          role: "user",
          content: JSON.stringify({product: {id: product.id, name: product.name, price: product.price, currency: product.currency, description: product.description, details: product.details, policy: product.policy, warrantyPolicy: product.warrantyPolicy, duration: product.duration, warranty: product.warranty, availability: product.availability, stock: product.stock}, options}),
        },
      ], {temperature: 0.4, maxTokens: 1200});
      const generated = parseRouterJson<Record<string, unknown>>(response.content);
      if (!generated) throw new Error("AI_ROUTER_INVALID_JSON");
      const draft = {
        ...local.draft,
        title: typeof generated.title === "string" ? generated.title : local.draft.title,
        shortDescription: typeof generated.shortDescription === "string" ? generated.shortDescription : local.draft.shortDescription,
        introduction: typeof generated.introduction === "string" ? generated.introduction : local.draft.introduction,
        targetAudience: Array.isArray(generated.targetAudience) ? generated.targetAudience.filter((item): item is string => typeof item === "string").slice(0, 6) : local.draft.targetAudience,
        usage: Array.isArray(generated.usage) ? generated.usage.filter((item): item is string => typeof item === "string").slice(0, 8) : local.draft.usage,
        warnings: Array.isArray(generated.warnings) ? generated.warnings.filter((item): item is string => typeof item === "string").slice(0, 8) : local.draft.warnings,
        faq: Array.isArray(generated.faq) ? generated.faq.flatMap((item) => item && typeof item === "object" && typeof (item as {question?: unknown}).question === "string" && typeof (item as {answer?: unknown}).answer === "string" ? [{question: String((item as {question: string}).question), answer: String((item as {answer: string}).answer)}] : []).slice(0, 8) : local.draft.faq,
        marketingContent: typeof generated.marketingContent === "string" ? generated.marketingContent : local.draft.marketingContent,
        marketingCopy: typeof generated.marketingContent === "string" ? generated.marketingContent : local.draft.marketingCopy,
      };
      const validation = validateGeneratedDraftFacts(product, draft, options.raw || "");
      return {success: true, draft, lockedFacts: local.lockedFacts, factCheck: validation, validation, provider: "router" as const, model: response.model};
    } catch (error) {
      if (routerFallbackEnabled()) return {success: true, ...local, provider: "mock" as const, fallbackReason: error instanceof Error ? error.message : "AI_ROUTER_FAILED"};
      throw error;
    }
  }
  const remote = await coreFetch<{success?: boolean; draft?: Record<string, unknown>; validation?: {passed?: boolean; changedKeys?: string[]; warnings?: string[]}}>(
    aiServicePath("generate-content"),
    {method: "POST", body: JSON.stringify({productId: product.id, ...options})},
  );
  const draft = remote.draft || {};
  const marketingCopy = String(draft.marketingCopy || draft.marketingContent || local.draft.marketingCopy);
  const validation = {
    passed: remote.validation?.passed !== false,
    changedKeys: Array.isArray(remote.validation?.changedKeys) ? remote.validation.changedKeys : [],
    warnings: Array.isArray(remote.validation?.warnings) ? remote.validation.warnings : [],
  };
  return {
    success: true,
    draft: {
      ...local.draft,
      ...draft,
      title: String(draft.title || local.draft.title),
      shortDescription: String(draft.shortDescription || local.draft.shortDescription),
      marketingCopy,
      marketingContent: marketingCopy,
      keyBenefits: Array.isArray(draft.keyBenefits) ? draft.keyBenefits.map(String) : local.draft.keyBenefits,
      callToAction: String(draft.callToAction || local.draft.callToAction),
    },
    lockedFacts: local.lockedFacts,
    factCheck: validation,
    validation,
    provider: "remote" as const,
  };
}

export function getAiServiceStatus() {
  return getAiRuntimeStatus();
}
