import "server-only";

import {recommendFromCatalog} from "./ai-recommendation";
import {getAdvisorSettings, getLocalProductEconomics} from "./advisor-settings";
import {aiBackendMode, aiServicePath, getAiRuntimeStatus} from "./ai-service-runtime";
import {parseRouterJson, routerChat} from "./ai-router";
import {isOutOfScopeQuestion, OUT_OF_SCOPE_ANSWER} from "./ai-scope";
import {coreFetch} from "./core-api";
import {createContentDraft, validateGeneratedDraftFacts, type ContentOptions} from "./content-studio";
import {getProducts} from "./store-service";
import type {Product} from "./types";

export type ChatHistoryEntry = {role: "user" | "assistant"; content: string};
export type ChatRequest = {question: string; productId?: string | null; history?: ChatHistoryEntry[]};
type RouterIntent = {
  purpose?: unknown;
  budgetMax?: unknown;
  durationMonths?: unknown;
  preferredProducts?: unknown;
  comparisonRequested?: unknown;
  needsClarification?: unknown;
  clarifyingQuestion?: unknown;
};

function validateHistory(value: unknown): ChatHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-8).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as {role?: unknown; content?: unknown};
    if ((item.role !== "user" && item.role !== "assistant") || typeof item.content !== "string") return [];
    const content = item.content.trim().slice(0, 300);
    return content ? [{role: item.role, content}] : [];
  });
}

function mergeQuestionWithHistory(question: string, history: ChatHistoryEntry[]) {
  const normalized = question.toLowerCase().trim();
  const constraintOnly = /^(?:dưới|tối đa|tầm|khoảng|budget|ngân sách|dùng|trong|thời hạn)?\s*\d[\d.,]*\s*(?:k|đ|vnd|nghìn|ngàn|triệu|ngày|tháng|năm)?(?:\s*(?:thôi|nhé|thì sao))*$/iu;
  if (!constraintOnly.test(normalized)) return question;
  const previous = history.toReversed().find((entry) => entry.role === "user");
  return previous ? `${previous.content}. ${question}` : question;
}

function parseDurationMonths(value: string) {
  const normalized = value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d");
  const years = normalized.match(/\b(\d+(?:[.,]\d+)?)\s*nam\b/);
  if (years) return Math.round(Number(years[1].replace(",", ".")) * 12);
  const months = normalized.match(/\b(\d+(?:[.,]\d+)?)\s*thang\b/);
  if (months) return Math.round(Number(months[1].replace(",", ".")));
  const days = normalized.match(/\b(\d+)\s*ngay\b/);
  return days ? Math.max(1, Math.round(Number(days[1]) / 30)) : null;
}

function parseBudget(value: string) {
  const normalized = value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ₫]/g, "d");
  const million = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b/);
  if (million) return Math.round(Number(million[1].replace(",", ".")) * 1_000_000);
  const thousand = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan)\b/);
  if (thousand) return Math.round(Number(thousand[1].replace(",", ".")) * 1_000);
  const currency = normalized.match(/(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(?:d|vnd|dong)\b/);
  return currency ? Number(currency[1].replace(/[.,]/g, "")) : null;
}

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
}

function enrichQuestion(value: string) {
  const text = normalize(value);
  const aliases: string[] = [];
  if (/\b(dung video|edit video|cat ghep|tiktok|short video)\b/.test(text)) aliases.push("capcut");
  if (/\b(thiet ke|poster|banner|do hoa)\b/.test(text)) aliases.push("canva");
  if (/\b(viet content|tom tat|tro ly ai|chat bot|chatbot)\b/.test(text)) aliases.push("chatgpt");
  if (/\b(xem phim|series|movie|4k)\b/.test(text)) aliases.push("netflix");
  if (/\b(xem video|nghe nhac|podcast|khong quang cao)\b/.test(text)) aliases.push("youtube");
  if (/\b(word|excel|powerpoint|bang tinh|office)\b/.test(text)) aliases.push("m365");
  // Generic AI requests should still retrieve the AI catalog instead of being
  // discarded because the normalized token is only two characters long.
  if (/\b(ai|tri tue nhan tao|chatgpt|gemini|claude|copilot)\b/.test(text)) aliases.push("chatgpt", "gemini");
  return aliases.length ? `${value} ${aliases.join(" ")}` : value;
}

function publicAvailability(product: Product) {
  if (product.availability === "out_of_stock") return "Hết hàng";
  if (product.availability === "low_stock") return "Sắp hết";
  return "Còn hàng";
}

function normalizedIntent(value: RouterIntent | null, fallbackQuestion: string) {
  const purpose = typeof value?.purpose === "string" && value.purpose.trim() ? value.purpose.trim().slice(0, 300) : fallbackQuestion;
  const budget = typeof value?.budgetMax === "number" && Number.isFinite(value.budgetMax) && value.budgetMax >= 0 ? Math.round(value.budgetMax) : parseBudget(fallbackQuestion);
  const duration = typeof value?.durationMonths === "number" && Number.isFinite(value.durationMonths) && value.durationMonths > 0
    ? Math.round(value.durationMonths)
    : parseDurationMonths(fallbackQuestion);
  const preferred = Array.isArray(value?.preferredProducts) ? value.preferredProducts.filter((item): item is string => typeof item === "string").slice(0, 5) : [];
  const comparisonRequested = value?.comparisonRequested === true;
  const needsClarification = value?.needsClarification === true;
  const clarifyingQuestion = typeof value?.clarifyingQuestion === "string" ? value.clarifyingQuestion.trim().slice(0, 300) : "";
  return {purpose, budgetMax: budget, durationMonths: duration, preferredProducts: preferred, comparisonRequested, needsClarification, clarifyingQuestion};
}

function routerFallbackEnabled() {
  return String(process.env.AI_ROUTER_FALLBACK_TO_MOCK || "true").trim().toLowerCase() !== "false";
}

function localGeneralResponse(question: string) {
  const normalized = normalize(question);
  if (!normalized) return null;
  const shortQuestion = normalized.split(" ").length <= 8;
  if (shortQuestion && /\b(ban la ai|ban la ai vay|tro ly la ai|toi ten gi|ten ban la gi|ban ten gi|ai day)\b/.test(normalized)) {
    return {
      success: true,
      answer: "Mình là trợ lý chọn sản phẩm của Shop Premium. Bạn có thể hỏi mình về nhu cầu, ngân sách, thời hạn hoặc các gói AI phù hợp.",
      intent: {purpose: question, budgetMax: null, durationMonths: null},
      recommendations: [],
      needsClarification: false,
      clarifyingQuestion: "",
      provider: "mock" as const,
    };
  }
  if (shortQuestion && /^(xin chao|chao|hello|hi|alo|cam on|thanks|cam on ban)\b/.test(normalized)) {
    return {
      success: true,
      answer: "Chào bạn! Mình có thể giúp chọn sản phẩm theo nhu cầu, ngân sách và thời hạn. Bạn đang cần công cụ gì?",
      intent: {purpose: question, budgetMax: null, durationMonths: null},
      recommendations: [],
      needsClarification: true,
      clarifyingQuestion: "Bạn đang cần công cụ gì, ngân sách khoảng bao nhiêu và muốn dùng trong bao lâu?",
      provider: "mock" as const,
    };
  }
  return null;
}

async function extractRouterIntent(question: string, history: ChatHistoryEntry[]) {
  const response = await routerChat([
    {
      role: "system",
      content: "Bạn là bộ phân tích nhu cầu cho cửa hàng số. Chỉ trả JSON hợp lệ, không markdown. Không được tự tạo sản phẩm, giá hoặc tồn kho. Trích xuất mục đích, ngân sách tối đa theo VND, thời hạn theo tháng, sản phẩm được nhắc đến và yêu cầu so sánh.",
    },
    {
      role: "user",
      content: JSON.stringify({question, history: history.slice(-8)}),
    },
  ], {temperature: 0, maxTokens: 300});
  return normalizedIntent(parseRouterJson<RouterIntent>(response.content), question);
}

async function generateGroundedAnswer(question: string, intent: ReturnType<typeof normalizedIntent>, recommendations: Array<{name: string; price: number; duration?: string; warranty?: string; availability: string; recommendationType?: string; comparison?: {priceDifference: number; addedBenefits: string[]}}>) {
  const response = await routerChat([
    {
      role: "system",
      content: "Bạn là trợ lý bán hàng. Viết câu trả lời tiếng Việt ngắn gọn, thân thiện dựa CHỈ trên danh sách sản phẩm đã được backend chọn. Không được bịa giá, tồn kho, thời hạn, bảo hành, quyền lợi hoặc sản phẩm khác. Không nhắc cost, fees hay profit nội bộ.",
    },
    {
      role: "user",
      content: JSON.stringify({question, intent, recommendations}),
    },
  ], {temperature: 0.2, maxTokens: 500});
  return response.content;
}

function localChat(input: ChatRequest, products: Product[], settings: Awaited<ReturnType<typeof getAdvisorSettings>>, provider: "mock" | "router" = "mock", routerIntent?: ReturnType<typeof normalizedIntent>) {
  const history = validateHistory(input.history);
  const combinedQuestion = mergeQuestionWithHistory(input.question, history);
  const intent = routerIntent || normalizedIntent(null, combinedQuestion);
  const catalog = input.productId ? products.filter((product) => product.id === input.productId) : products;
  if (input.productId && !catalog.length) {
    const error = new Error("PRODUCT_NOT_FOUND") as Error & {status?: number};
    error.status = 404;
    throw error;
  }
  const ignored = new Set(["cho", "minh", "toi", "can", "tim", "goi", "san", "pham", "duoi", "ngan", "sach", "gia", "dung", "thang", "ngay", "bao", "nhieu", "trong", "mot", "cong", "cu", "muon", "nay", "kia", "voi", "the", "nao"]);
  const intentHints = [intent.purpose, ...intent.preferredProducts, intent.budgetMax === null ? "" : `dưới ${intent.budgetMax}đ`, intent.durationMonths === null ? "" : `dùng ${intent.durationMonths} tháng`].filter(Boolean).join(" ");
  const enrichedQuestion = enrichQuestion(`${combinedQuestion} ${intentHints}`);
  const queryTokens = normalize(enrichedQuestion).split(" ").filter((token) => token.length > 2 && !ignored.has(token) && !/^\d+$/.test(token));
  const scoredCatalog = catalog.map((product) => {
    const primary = normalize(`${product.name} ${product.category}`);
    const secondary = normalize(`${product.description} ${product.details || ""}`);
    const relevance = queryTokens.reduce((score, token) => score + (primary.includes(token) ? 6 : 0) + (secondary.includes(token) ? 1 : 0), 0);
    return {product, relevance};
  });
  const maximumRelevance = Math.max(0, ...scoredCatalog.map((item) => item.relevance));
  const relevanceThreshold = Math.max(2, Math.ceil(maximumRelevance * 0.45));
  const relevantCatalog = input.productId
    ? catalog
    : scoredCatalog.filter((item) => item.relevance >= relevanceThreshold).map((item) => item.product);
  if (!relevantCatalog.length) {
    const clarifyingQuestion = "Bạn cần sản phẩm cho mục đích gì, ngân sách bao nhiêu và muốn dùng trong bao lâu?";
    return {
      success: true,
      answer: clarifyingQuestion,
      intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths: intent.durationMonths},
      recommendations: [],
      needsClarification: true,
      clarifyingQuestion,
      provider,
    };
  }
  const result = recommendFromCatalog(relevantCatalog, enrichedQuestion, settings, getLocalProductEconomics());
  const durationMonths = intent.durationMonths;
  const recommendations = result.recommendations.map((item, index) => ({
    productId: item.product.id,
    name: item.product.name,
    price: item.product.price,
    duration: item.product.duration,
    warranty: item.product.warranty,
    availability: publicAvailability(item.product),
    score: Number(Math.max(0.55, 0.95 - index * 0.08).toFixed(2)),
    reason: item.priceDifference > 0
      ? `Cao hơn lựa chọn cơ bản ${item.priceDifference.toLocaleString("vi-VN")}đ${item.addedBenefits.length ? `; nhận thêm ${item.addedBenefits.join(" và ")}` : ""}.`
      : `Phù hợp với nhu cầu đã nêu${item.product.duration ? `, thời hạn ${item.product.duration}` : ""}.`,
    recommendationType: item.recommendationType,
    comparison: {
      priceDifference: item.priceDifference,
      addedBenefits: item.addedBenefits,
    },
  }));
  const needsClarification = recommendations.length === 0 || /cho mình biết thêm|chưa xác định rõ|mục đích gì/iu.test(result.answer);
  const clarifyingQuestion = needsClarification ? result.answer : "";
  return {
    success: true,
    answer: result.answer,
    intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths},
    recommendations,
    needsClarification,
    clarifyingQuestion,
    provider,
  };
}

export async function generateChatResponse(input: ChatRequest) {
  if (isOutOfScopeQuestion(input.question)) {
    return {
      success: true,
      answer: OUT_OF_SCOPE_ANSWER,
      intent: {purpose: input.question, budgetMax: null, durationMonths: null},
      recommendations: [],
      needsClarification: false,
      clarifyingQuestion: "",
      outOfScope: true,
      provider: "guardrail" as const,
    };
  }
  const general = localGeneralResponse(input.question);
  if (general) return general;
  if (aiBackendMode === "mock") {
    const settings = await getAdvisorSettings();
    const catalog = await getProducts("vi");
    return localChat(input, catalog.products, settings);
  }
  if (aiBackendMode === "router") {
    const settings = await getAdvisorSettings();
    const catalog = await getProducts("vi");
    const history = validateHistory(input.history);
    const combinedQuestion = mergeQuestionWithHistory(input.question, history);
    try {
      const intent = await extractRouterIntent(combinedQuestion, history);
      const local = localChat({...input, question: combinedQuestion, history}, catalog.products, settings, "router", intent);
      if (!local.recommendations.length || local.needsClarification) return local;
      if (String(process.env.AI_ROUTER_GENERATE_ANSWER || "false").trim().toLowerCase() === "true") {
        const answer = await generateGroundedAnswer(combinedQuestion, intent, local.recommendations);
        return {...local, answer, provider: "router" as const};
      }
      return local;
    } catch (error) {
      if (routerFallbackEnabled()) return localChat(input, catalog.products, settings);
      throw error;
    }
  }
  return coreFetch<Awaited<ReturnType<typeof localChat>>>(
    aiServicePath("chat"),
    {method: "POST", body: JSON.stringify({...input, history: validateHistory(input.history)})},
  );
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
          content: JSON.stringify({product: {id: product.id, name: product.name, description: product.description, details: product.details, duration: product.duration, warranty: product.warranty, availability: product.availability, stock: product.stock}, options}),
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
