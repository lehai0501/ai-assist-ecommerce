import {DEFAULT_ADVISOR_SETTINGS, type AdvisorSettings, type ProductEconomics} from "./advisor-types";
import type {Product} from "./types";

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

export function parseBudget(question: string) {
  const text = normalize(question);
  const million = text.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b/);
  if (million) return Math.round(Number(million[1].replace(",", ".")) * 1_000_000);
  const thousand = text.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan)\b/);
  if (thousand) return Math.round(Number(thousand[1].replace(",", ".")) * 1_000);
  const currency = text.match(/(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(?:d|vnd|dong)\b/);
  return currency ? Number(currency[1].replace(/[.,]/g, "")) : null;
}

export function parseDurationMonths(value: string) {
  const text = normalize(value);
  const years = text.match(/\b(\d+(?:[.,]\d+)?)\s*nam\b/);
  if (years) return Math.max(1, Math.round(Number(years[1].replace(",", ".")) * 12));
  const months = text.match(/\b(\d+(?:[.,]\d+)?)\s*thang\b/);
  if (months) return Math.max(1, Math.round(Number(months[1].replace(",", "."))));
  const days = text.match(/\b(\d+)\s*ngay\b/);
  return days ? Math.max(1, Math.round(Number(days[1]) / 30)) : null;
}

function productDurationRange(value?: string) {
  const text = normalize(value || "");
  const yearRange = text.match(/(\d+(?:[.,]\d+)?)\s*(?:-|den)\s*(\d+(?:[.,]\d+)?)\s*nam/);
  if (yearRange) return [Math.round(Number(yearRange[1].replace(",", ".")) * 12), Math.round(Number(yearRange[2].replace(",", ".")) * 12)];
  const monthRange = text.match(/(\d+(?:[.,]\d+)?)\s*(?:-|den)\s*(\d+(?:[.,]\d+)?)\s*thang/);
  if (monthRange) return [Math.round(Number(monthRange[1].replace(",", "."))), Math.round(Number(monthRange[2].replace(",", ".")))];
  const duration = parseDurationMonths(text);
  return duration === null ? null : [duration, duration];
}

const ignored = new Set(["cho", "minh", "toi", "can", "tim", "goi", "san", "pham", "duoi", "ngan", "sach", "gia"]);
const genericTokens = new Set(["cong", "cu", "dung", "trong", "mot", "thang", "ngay", "nam", "bao", "nhieu", "phu", "hop", "tu", "van", "toi", "muon", "tim", "can", "goi", "san", "pham", "gia", "duoi", "ngan", "sach"]);

function publicBenefits(base: Product, product: Product) {
  const benefits: string[] = [];
  if (product.duration && product.duration !== base.duration) benefits.push(`thời hạn ${product.duration}`);
  if (product.warranty && product.warranty !== base.warranty) benefits.push(product.warranty.toLocaleLowerCase("vi"));
  if (product.availability === "available" && base.availability === "low_stock") benefits.push("tồn kho ổn định hơn");
  return benefits.slice(0, 2);
}

function profitFor(product: Product, economics: Record<string, ProductEconomics | undefined>) {
  const item = economics[product.id];
  if (!item || !Number.isFinite(item.cost) || !Number.isFinite(item.fees)) return null;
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
  options: {allowDemoProduct?: boolean; includeAllCandidates?: boolean} = {},
) {
  const normalizedQuestion = normalize(question);
  const expandedQuestion = /\b(ai|tri tue nhan tao|chatgpt|gemini|claude|copilot)\b/.test(normalizedQuestion)
    ? `${normalizedQuestion} chatgpt gemini claude copilot`
    : normalizedQuestion;
  const genericAiRequest = /\b(ai|tri tue nhan tao)\b/.test(normalizedQuestion);
  const budget = parseBudget(question);
  const durationMonths = parseDurationMonths(question);
  const tokens = expandedQuestion.split(" ").filter((token) => token.length > 2 && !ignored.has(token) && !/^\d+$/.test(token));
  const hasSpecificQuerySignal = tokens.some((token) => !genericTokens.has(token));
  const eligible = products
    .filter((product) => product.availability !== "out_of_stock")
    // The seeded checkout item is for flow testing and must never be sold by the advisor.
    .filter((product) => options.allowDemoProduct || normalize(product.category) !== "demo")
    .filter((product) => !settings.requireKnownStock || product.stockKnown !== false)
    .filter((product) => !product.stockKnown || Number(product.stock) >= settings.minimumStock)
    .filter((product) => budget === null || product.price <= budget)
    .filter((product) => {
      if (durationMonths === null) return true;
      const range = productDurationRange(product.duration);
      return range ? durationMonths >= range[0] && durationMonths <= range[1] : false;
    })
    .map((product) => {
      const name = `${product.name} ${product.category}`;
      const details = `${product.description} ${product.details || ""} ${product.duration || ""} ${product.warranty || ""}`;
      const nameTokens = tokenSet(name);
      const detailTokens = tokenSet(details);
      const aiBonus = genericAiRequest && ["chatgpt", "gemini", "claude", "copilot", "grok"].some((token) => nameTokens.has(token)) ? 8 : 0;
      const fitScore = aiBonus + tokens.reduce((total, token) => total + (nameTokens.has(token) ? 6 : 0) + (detailTokens.has(token) ? 2 : 0), 0);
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

  const base = [...candidates].sort((left, right) => left.product.price - right.product.price || right.fitScore - left.fitScore)[0];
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
    const profitWeight = settings.strategy === "profit" ? 3 : settings.strategy === "balanced" ? 1 : 0;
    return {...item, score: item.fitScore + profitScore * profitWeight + stockScore};
  }).sort((left, right) => right.score - left.score || left.product.price - right.product.price);

  let selected = ranked.slice(0, settings.maxRecommendations);
  if (!selected.some((item) => item.product.id === base.product.id)) {
    selected = [...selected.slice(0, Math.max(0, settings.maxRecommendations - 1)), ranked.find((item) => item.product.id === base.product.id) || {...base, score: base.fitScore}];
  }
  const primaryId = selected[0]?.product.id;
  const recommendations = selected.map((item): RankedRecommendation => ({
    product: item.product,
    score: item.score,
    priceDifference: Math.max(0, item.product.price - base.product.price),
    addedBenefits: publicBenefits(base.product, item.product),
    recommendationType: item.product.price > base.product.price ? "upgrade" : item.product.id === primaryId ? "primary" : "base",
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



