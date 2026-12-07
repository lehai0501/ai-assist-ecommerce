import {parseBudget, parseDurationMonths, fitsDuration, durationRange} from "./advisor-language";
export {parseBudget, parseDurationMonths} from "./advisor-language";
import {DEFAULT_ADVISOR_SETTINGS, type AdvisorSettings, type ProductEconomics} from "./advisor-types";
import type {Product} from "./types";
import {sameProductFamily} from "./advisor-selling";

export type RankedRecommendation = {
  product: Product;
  score: number;
  priceDifference: number;
  addedBenefits: string[];
  recommendationType: "base" | "primary" | "upgrade";
};

function normalize(value: string) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenSet(value: string) {
  return new Set(normalize(value).split(" ").filter(Boolean));
}

const ignored = new Set(["cho", "minh", "toi", "can", "tim", "goi", "san", "pham", "duoi", "ngan", "sach", "gia"]);
const genericTokens = new Set(["cong", "cu", "dung", "trong", "mot", "thang", "ngay", "nam", "bao", "nhieu", "phu", "hop", "tu", "van", "toi", "muon", "tim", "can", "goi", "san", "pham", "gia", "duoi", "ngan", "sach"]);

function publicBenefits(base: Product, product: Product) {
  if (!sameProductFamily(base, product)) return [];
  const benefits: string[] = [];
  if (product.duration && (durationRange(product.duration)?.[0] || 0) > (durationRange(base.duration || "")?.[1] || 0)) benefits.push(`thời hạn ${product.duration}`);
  if (product.warranty && (durationRange(product.warranty)?.[0] || 0) > (durationRange(base.warranty || "")?.[1] || 0)) benefits.push(product.warranty.toLocaleLowerCase("vi"));
  return benefits.slice(0, 2);
}

function profitFor(product: Product, economics: Record<string, ProductEconomics | undefined>) {
  const item = economics[product.id];
  if (!item || !Number.isFinite(item.cost) || !Number.isFinite(item.fees) || item.cost < 0 || item.fees < 0 || product.promotions?.length) return null;
  return product.price - item.cost - item.fees;
}

function normalizedValue(value: number, values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return max === min ? 1 : (value - min) / (max - min);
}

export function recommendFromCatalog(
  products: Product[],
  question: string,
  settings: AdvisorSettings = DEFAULT_ADVISOR_SETTINGS,
  economics: Record<string, ProductEconomics | undefined> = {},
  options: {allowDemoProduct?: boolean; includeAllCandidates?: boolean; budgetMax?: number | null; durationMonths?: number | null; trustedCandidates?: boolean} = {},
) {
  const normalizedQuestion = normalize(question);
  const expandedQuestion = /\b(ai|tri tue nhan tao|chatgpt|gemini|claude|copilot)\b/.test(normalizedQuestion)
    ? `${normalizedQuestion} chatgpt gemini claude copilot`
    : normalizedQuestion;
  const genericAiRequest = /\b(ai|tri tue nhan tao)\b/.test(normalizedQuestion);
  const budget = options.budgetMax !== undefined ? options.budgetMax : parseBudget(question);
  const durationMonths = options.durationMonths !== undefined ? options.durationMonths : parseDurationMonths(question);
  const tokens = expandedQuestion.split(" ").filter((token) => token.length > 2 && !ignored.has(token) && !/^\d+$/.test(token));
  const hasSpecificQuerySignal = tokens.some((token) => !genericTokens.has(token));
  const eligible = products
    .filter((product) => product.availability !== "out_of_stock")
    // The seeded checkout item is for flow testing and must never be sold by the advisor.
    .filter((product) => options.allowDemoProduct || normalize(product.category) !== "demo")
    .filter((product) => Number.isFinite(product.price) && product.price >= 0)
    .filter((product) => !settings.requireKnownStock || (product.stockKnown !== false && Number.isFinite(product.stock)))
    .filter((product) => !Number.isFinite(product.stock) || Number(product.stock) >= Math.max(1, settings.minimumStock))
    .filter((product) => budget === null || product.price <= budget)
    .filter((product) => fitsDuration(product.duration, durationMonths))
    .map((product) => {
      const name = `${product.name} ${product.category}`;
      const details = `${product.description} ${product.details || ""} ${product.duration || ""} ${product.warranty || ""}`;
      const nameTokens = tokenSet(name);
      const detailTokens = tokenSet(details);
      const aiBonus = genericAiRequest && ["chatgpt", "gemini", "claude", "copilot", "grok"].some((token) => nameTokens.has(token)) ? 8 : 0;
      const fitScore = (options.trustedCandidates ? 1 : 0) + aiBonus + tokens.reduce((total, token) => total + (nameTokens.has(token) ? 6 : 0) + (detailTokens.has(token) ? 2 : 0), 0);
      return {product, fitScore, profit: profitFor(product, economics)};
    });

  const aiEligible = genericAiRequest
    ? eligible.filter((item) => /(chatgpt|gemini|claude|copilot|grok)/.test(normalize(`${item.product.name} ${item.product.category}`)))
    : eligible;
  const matched = aiEligible.filter((item) => item.fitScore > 0);
  // Never use the full catalog as a fallback after a specific query misses.
  // Returning no match is safer than recommending an unrelated product.
  const candidates = matched.length ? matched : hasSpecificQuerySignal ? [] : aiEligible;
  if (!candidates.length) {
    return {
      answer: "Hiện chưa có sản phẩm còn hàng phù hợp với ngân sách và điều kiện tồn kho này. Bạn thử tăng ngân sách hoặc đổi nhu cầu nhé.",
      recommendations: [] as RankedRecommendation[],
      budget,
      durationMonths,
      usedProfitData: false,
    };
  }

  // Set the upsell baseline within the best-matching options. A cheap but
  // weaker match must not price-cap the product the customer actually needs.
  const bestFit = Math.max(...candidates.map((item) => item.fitScore));
  const base = candidates.filter((item) => item.fitScore === bestFit).sort((left, right) => left.product.price - right.product.price)[0];
  const upsellCeiling = Math.round(base.product.price * (1 + settings.maxUpsellPercent / 100));
  const allowed = options.includeAllCandidates
    ? candidates
    : settings.allowUpsell
    ? candidates.filter((item) => item.product.price <= upsellCeiling)
    : candidates.filter((item) => item.product.price === base.product.price);
  const rankingPool = allowed.length ? allowed : [base];
  const knownProfits = rankingPool.flatMap((item) => item.profit === null ? [] : [item.profit]);
  const knownStocks = rankingPool.flatMap((item) => item.product.stockKnown === false ? [] : [Number(item.product.stock) || 0]);
  const useProfit = settings.strategy !== "customer_fit" && knownProfits.length === rankingPool.length;

  const ranked = rankingPool.map((item) => {
    const profitScore = useProfit && item.profit !== null ? normalizedValue(item.profit, knownProfits) : 0;
    const stockScore = settings.stockPreference === "high_stock" && item.product.stockKnown !== false
      ? normalizedValue(Number(item.product.stock) || 0, knownStocks)
      : 0;
    return {...item, score: item.fitScore, profitScore, stockScore};
  }).sort((left, right) => right.fitScore - left.fitScore
    || right.profitScore - left.profitScore
    || right.stockScore - left.stockScore
    || left.product.price - right.product.price);

  let selected = ranked.slice(0, settings.maxRecommendations);
  if (settings.maxRecommendations > 1 && !selected.some((item) => item.product.id === base.product.id)) {
    selected = [...selected.slice(0, Math.max(0, settings.maxRecommendations - 1)), ranked.find((item) => item.product.id === base.product.id)!];
  }
  const primaryId = selected[0]?.product.id;
  const recommendations = selected.map((item): RankedRecommendation => ({
    product: item.product,
    score: item.score,
    priceDifference: Math.max(0, item.product.price - base.product.price),
    addedBenefits: publicBenefits(base.product, item.product),
    recommendationType: item.product.price > base.product.price && normalize(item.product.category) === normalize(base.product.category) && publicBenefits(base.product, item.product).length > 0 ? "upgrade" : item.product.id === primaryId ? "primary" : "base",
  }));

  const primary = recommendations[0];
  const baseOption = recommendations.find((item) => item.recommendationType === "base");
  const comparison = primary.priceDifference > 0 && baseOption
    ? ` Nếu muốn tiết kiệm, ${baseOption.product.name} thấp hơn ${primary.priceDifference.toLocaleString("vi-VN")}đ.`
    : "";
  const intro = matched.length
    ? `Mình đề xuất ${primary.product.name} (${primary.product.price.toLocaleString("vi-VN")}đ).`
    : budget
      ? `Mình chưa xác định rõ mục đích, nhưng ${primary.product.name} còn hàng và nằm trong ngân sách ${budget.toLocaleString("vi-VN")}đ.`
      : `Bạn cho mình biết thêm mục đích hoặc ngân sách nhé. Trước mắt ${primary.product.name} là một lựa chọn còn hàng.`;

  return {answer: `${intro}${comparison}`, recommendations, budget, durationMonths, usedProfitData: useProfit};
}



