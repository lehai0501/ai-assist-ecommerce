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
  const contextFollowup = /(?:tại sao|vì sao|lý do|cái đó|cái này|nó|đó|adobe|photoshop|illustrator|có .* không)/iu.test(normalized);
  if (!constraintOnly.test(normalized) && !contextFollowup) return question;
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
  // Google is represented by multiple catalog lines (Gemini and YouTube).
  // Expand the brand locally so a broad brand question can list both.
  if (/\bgoogle\b/.test(text)) aliases.push("gemini", "youtube");
  return aliases.length ? `${value} ${aliases.join(" ")}` : value;
}

type CatalogTopic = "design" | "video" | "coding" | "ai" | "office" | "entertainment" | "google" | "tools";

function catalogTopic(value: string): CatalogTopic | null {
  const text = normalize(value);
  if (/\b(adobe|photoshop|illustrator|thiet ke|poster|banner|do hoa|design|canva)\b/.test(text)) return "design";
  if (/\b(lap trinh|viet code|coding|python|javascript|typescript|debug|code)\b/.test(text)) return "coding";
  if (/\b(dung video|edit video|cat ghep|tiktok|short video|video|capcut)\b/.test(text)) return "video";
  if (/\b(word|excel|powerpoint|bang tinh|office|van phong|m365|microsoft)\b/.test(text)) return "office";
  if (/\bgoogle\b/.test(text)) return "google";
  if (/\b(xem phim|series|movie|netflix|xem video|nghe nhac|podcast|giai tri|youtube)\b/.test(text)) return "entertainment";
  if (/\b(viet content|tom tat|tro ly ai|chat bot|chatbot|chatgpt|gemini|claude|copilot|tri tue nhan tao|\bai\b)\b/.test(text)) return "ai";
  if (/\b(bot telegram|tu dong hoa|notion|linkedin|source code|ma nguon)\b/.test(text)) return "tools";
  return null;
}

const topicCategories: Record<CatalogTopic, string[]> = {
  design: ["canva"],
  video: ["capcut"],
  coding: [],
  ai: ["chatgpt", "gemini"],
  office: ["m365"],
  entertainment: ["netflix", "youtube"],
  google: ["gemini", "youtube"],
  tools: ["tools", "notion", "linkedin"],
};

function topicNoMatchAnswer(topic: CatalogTopic) {
  if (topic === "coding") return "Hiện catalog chưa có gói chuyên lập trình hoặc IDE. Mình không muốn gợi ý nhầm sang sản phẩm khác lĩnh vực; bạn có thể hỏi về các gói AI viết nội dung hiện có trong shop.";
  return "Hiện catalog chưa có sản phẩm còn hàng đúng lĩnh vực và điều kiện bạn nêu. Mình không gợi ý sản phẩm khác ngành để tránh tư vấn sai.";
}

function productFromHistory(history: ChatHistoryEntry[], products: Product[]) {
  const text = normalize(history.toReversed().map((entry) => entry.content).join(" "));
  return products
    .filter((product) => text.includes(normalize(product.name)) || text.includes(normalize(product.id)))
    .sort((left, right) => normalize(right.name).length - normalize(left.name).length)[0] || null;
}

function deterministicCatalogAnswer(question: string, history: ChatHistoryEntry[], products: Product[]) {
  const normalized = normalize(question);
  const asksAdobe = /\b(adobe|photoshop|illustrator)\b/.test(normalized);
  const asksWhy = /\b(tai sao|vi sao|ly do)\b/.test(normalized);
  if (!asksAdobe && !asksWhy) return null;

  const mentioned = productFromHistory(history, products);
  if (asksWhy && !mentioned && catalogTopic(question) !== "design") return null;
  const designFallback = products.find((product) => product.category.toLowerCase() === "canva" && product.availability !== "out_of_stock");
  const product = mentioned || designFallback;
  if (!product) return null;

  const recommendation = {
    productId: product.id,
    name: product.name,
    price: product.price,
    duration: product.duration,
    warranty: product.warranty,
    availability: publicAvailability(product),
    score: 1,
    reason: "Thuộc đúng nhóm sản phẩm thiết kế trong catalog và còn hàng.",
    recommendationType: "primary" as const,
    comparison: {priceDifference: 0, addedBenefits: [] as string[]},
  };
  const parts: string[] = [];
  if (asksWhy) parts.push(`Mình đề xuất ${product.name} vì đây là sản phẩm thuộc nhóm thiết kế trong catalog, giá ${product.price.toLocaleString("vi-VN")}đ và thời hạn ${product.duration || "đang được niêm yết"}.`);
  if (asksAdobe) parts.push("Hiện catalog chưa có Adobe, Photoshop hoặc Illustrator nên mình không thể khẳng định shop đang bán các sản phẩm đó. Nếu bạn cần, Canva là lựa chọn thiết kế hiện có gần nhất trong catalog.");
  return {
    success: true,
    answer: parts.join(" "),
    intent: {purpose: question, budgetMax: parseBudget(question), durationMonths: parseDurationMonths(question)},
    recommendations: [recommendation],
    needsClarification: false,
    clarifyingQuestion: "",
    provider: "catalog" as const,
  };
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
  // Router output can help parse numeric constraints, but it must not inject
  // product names into retrieval. Retrieval is grounded only in user text,
  // validated history, and local aliases.
  const trustedConstraints = [intent.budgetMax === null ? "" : `dưới ${intent.budgetMax}đ`, intent.durationMonths === null ? "" : `dùng ${intent.durationMonths} tháng`].filter(Boolean).join(" ");
  const enrichedQuestion = enrichQuestion(`${combinedQuestion} ${trustedConstraints}`);
  const topic = catalogTopic(enrichedQuestion);
  const sellableCatalog = input.productId ? catalog : catalog.filter((product) => normalize(product.category) !== "demo");
  const topicCatalog = topic ? sellableCatalog.filter((product) => topicCategories[topic].includes(product.category.toLowerCase())) : sellableCatalog;
  if (topic && !topicCatalog.length) {
    return {
      success: true,
      answer: topicNoMatchAnswer(topic),
      intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths: intent.durationMonths},
      recommendations: [],
      needsClarification: false,
      clarifyingQuestion: "",
      provider,
    };
  }
  const queryTokens = normalize(enrichedQuestion).split(" ").filter((token) => token.length > 2 && !ignored.has(token) && !/^\d+$/.test(token));
  const genericRequestTokens = new Set(["mua", "san", "pham", "bat", "ky", "de", "xuat", "catalog", "shop", "premium", "tim", "can", "muon", "cho", "minh", "toi", "goi", "hop", "phu", "tu", "van"]);
  const hasSpecificSignal = queryTokens.some((token) => !genericRequestTokens.has(token));
  // An unknown domain must never reach the global catalog ranker. This also
  // prevents prompt text such as "pick anything" from selecting a product.
  if (!input.productId && !topic && hasSpecificSignal) {
    return {
      success: true,
      answer: "Hiện catalog chưa có sản phẩm phù hợp với nhu cầu này. Mình không gợi ý sản phẩm khác ngành để tránh tư vấn sai.",
      intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths: intent.durationMonths},
      recommendations: [],
      needsClarification: false,
      clarifyingQuestion: "",
      provider,
    };
  }
  const scoredCatalog = topicCatalog.map((product) => {
    const primary = new Set(normalize(`${product.name} ${product.category}`).split(" ").filter(Boolean));
    const secondary = new Set(normalize(`${product.description} ${product.details || ""}`).split(" ").filter(Boolean));
    const relevance = queryTokens.reduce((score, token) => score + (primary.has(token) ? 6 : 0) + (secondary.has(token) ? 1 : 0), 0);
    return {product, relevance};
  });
  const maximumRelevance = Math.max(0, ...scoredCatalog.map((item) => item.relevance));
  const relevanceThreshold = Math.max(2, Math.ceil(maximumRelevance * 0.45));
  const broadCatalogRequest = /\b(co nhung goi|nhung goi nao|cac goi|danh sach|goi nao)\b/.test(normalize(enrichedQuestion));
  const relevantCatalog = input.productId
    ? catalog
    : broadCatalogRequest && topic
      ? topicCatalog
    : scoredCatalog.filter((item) => item.relevance >= relevanceThreshold).map((item) => item.product);
  if (!relevantCatalog.length) {
    const clarifyingQuestion = "Bạn cần sản phẩm cho mục đích gì, ngân sách bao nhiêu và muốn dùng trong bao lâu?";
    const noMatchAnswer = "Hiện catalog chưa có sản phẩm phù hợp với nhu cầu này. Mình không gợi ý sản phẩm khác ngành để tránh tư vấn sai.";
    return {
      success: true,
      answer: hasSpecificSignal ? noMatchAnswer : clarifyingQuestion,
      intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths: intent.durationMonths},
      recommendations: [],
      needsClarification: !hasSpecificSignal,
      clarifyingQuestion: hasSpecificSignal ? "" : clarifyingQuestion,
      provider,
    };
  }
  const result = recommendFromCatalog(relevantCatalog, enrichedQuestion, settings, getLocalProductEconomics(), {
    allowDemoProduct: Boolean(input.productId),
    includeAllCandidates: broadCatalogRequest,
  });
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
  const answer = broadCatalogRequest && recommendations.length > 1
    ? `Catalog hiện có các gói phù hợp: ${recommendations.map((item) => `${item.name} (${item.price.toLocaleString("vi-VN")}đ)`).join(", ")}.`
    : result.answer;
  const needsClarification = recommendations.length === 0 || /cho mình biết thêm|chưa xác định rõ|mục đích gì/iu.test(result.answer);
  const clarifyingQuestion = needsClarification ? result.answer : "";
  return {
    success: true,
    answer,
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
    const deterministic = deterministicCatalogAnswer(input.question, validateHistory(input.history), catalog.products);
    if (deterministic) return deterministic;
    return localChat(input, catalog.products, settings);
  }
  if (aiBackendMode === "router") {
    const settings = await getAdvisorSettings();
    const catalog = await getProducts("vi");
    const history = validateHistory(input.history);
    const combinedQuestion = mergeQuestionWithHistory(input.question, history);
    try {
      const deterministic = deterministicCatalogAnswer(input.question, history, catalog.products);
      if (deterministic) return deterministic;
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
