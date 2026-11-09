const STOP_WORDS = new Set([
  "ai", "ban", "can", "cho", "co", "cong", "cu", "duoi", "gi", "gia", "giup",
  "la", "lam", "minh", "mot", "muon", "nao", "phu", "pham", "san", "toi", "tu", "va"
]);

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeForParsing(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();
}

function queryTokens(value) {
  return new Set(
    normalizeText(value)
      .split(" ")
      .filter((token) => token.length > 2 && !/^\d/.test(token) && !STOP_WORDS.has(token))
  );
}

function parseNumber(value) {
  const compact = String(value).replace(/\s/g, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(compact)) return Number(compact.replace(/[.,]/g, ""));
  return Number(compact.replace(",", "."));
}

export function parseBudget(value) {
  const text = normalizeForParsing(value);
  const million = text.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|m)\b/);
  if (million) return Math.round(parseNumber(million[1]) * 1_000_000);

  const thousand = text.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan)\b/);
  if (thousand) return Math.round(parseNumber(thousand[1]) * 1_000);

  const currency = text.match(/(\d{1,3}(?:[.,]\d{3})+|\d{4,})\s*(?:d|dong|vnd)\b/);
  if (currency) return Math.round(parseNumber(currency[1]));

  const plainAmount = text.match(/\b(\d{4,})\b/);
  return plainAmount ? Number(plainAmount[1]) : null;
}

export function parseRequestedMonths(value) {
  const text = normalizeForParsing(value);
  const years = text.match(/(\d+(?:[.,]\d+)?)\s*(?:nam|year)/);
  if (years) return Math.round(parseNumber(years[1]) * 12);
  const months = text.match(/(\d+(?:[.,]\d+)?)\s*(?:thang|month)/);
  if (months) return Math.round(parseNumber(months[1]));
  const days = text.match(/(\d+)\s*(?:ngay|day)/);
  if (days) return Math.max(1, Math.round(Number(days[1]) / 30));
  return null;
}

function productMonths(product) {
  return parseRequestedMonths(product.duration);
}

function searchableSections(product) {
  return {
    name: [product.name, product.category],
    useCases: product.useCases || [],
    keywords: product.keywords || [],
    audiences: product.audiences || [],
    features: product.features || [],
    description: [product.description, product.details]
  };
}

function scoreSection(question, tokens, values, phraseWeight, tokenWeight) {
  let score = 0;
  for (const rawValue of values) {
    const value = normalizeText(rawValue);
    if (!value) continue;
    if (question.includes(value) || value.includes(question)) score += phraseWeight;
    const valueTokens = new Set(value.split(" ").filter(Boolean));
    for (const token of tokens) if (valueTokens.has(token)) score += tokenWeight;
  }
  return score;
}

export function extractIntent(question, overrides = {}) {
  const text = String(question ?? "").trim();
  return {
    purpose: String(overrides.purpose || overrides.useCase || text).trim(),
    budgetMax: overrides.budgetMax ?? overrides.budget ?? parseBudget(text),
    durationMonths: overrides.durationMonths ?? parseRequestedMonths(overrides.duration || text)
  };
}

export function recommendProducts(products, input = {}, limit = 3) {
  const options = typeof input === "string" ? {question: input} : input;
  const question = String(options.question || options.useCase || "").trim();
  const normalizedQuestion = normalizeText(question);
  const tokens = queryTokens(question);
  const intent = extractIntent(question, options);
  const hasConstraint = intent.budgetMax !== null || intent.durationMonths !== null;

  return products
    .filter((product) => product.stock > 0 && normalizeText(product.availability) !== "het hang")
    .filter((product) => intent.budgetMax === null || product.price <= intent.budgetMax)
    .filter((product) => {
      if (intent.durationMonths === null) return true;
      const months = productMonths(product);
      return months === intent.durationMonths;
    })
    .map((product) => {
      const sections = searchableSections(product);
      let score = product.id === options.productId ? 100 : 0;
      score += scoreSection(normalizedQuestion, tokens, sections.name, 12, 3);
      score += scoreSection(normalizedQuestion, tokens, sections.useCases, 10, 3);
      score += scoreSection(normalizedQuestion, tokens, sections.keywords, 8, 2.5);
      score += scoreSection(normalizedQuestion, tokens, sections.audiences, 6, 2);
      score += scoreSection(normalizedQuestion, tokens, sections.features, 5, 1.5);
      score += scoreSection(normalizedQuestion, tokens, sections.description, 3, 1);

      if (hasConstraint && tokens.size === 0 && score === 0) score = 1;
      const months = productMonths(product);
      if (intent.durationMonths !== null && months === intent.durationMonths) score += 8;

      return {product, score, months};
    })
    .filter(({score}) => score >= 5 || (hasConstraint && tokens.size === 0) || Boolean(options.productId))
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      if (intent.durationMonths !== null) {
        const leftGap = Math.abs((left.months ?? 999) - intent.durationMonths);
        const rightGap = Math.abs((right.months ?? 999) - intent.durationMonths);
        if (leftGap !== rightGap) return leftGap - rightGap;
      }
      return left.product.price - right.product.price;
    })
    .slice(0, Math.max(1, Math.min(3, limit)))
    .map(({product, score}) => ({
      product,
      score: Number(Math.min(0.99, score / 35).toFixed(2)),
      reason: buildReason(product, intent)
    }));
}

function buildReason(product, intent) {
  const reasons = [];
  const useCase = product.useCases?.[0];
  if (useCase) reasons.push(`phù hợp cho ${useCase.toLowerCase()}`);
  if (intent.budgetMax !== null) reasons.push(`nằm trong ngân sách ${intent.budgetMax.toLocaleString("vi-VN")}đ`);
  if (intent.durationMonths !== null) reasons.push(`có thời hạn ${product.duration}`);
  return `Sản phẩm ${reasons.join(", ") || "phù hợp với nhu cầu đã nêu"}.`;
}

export function toRecommendation(item) {
  const {product, score, reason} = item;
  return {
    productId: product.id,
    name: product.name,
    price: product.price,
    duration: product.duration,
    warranty: product.warranty,
    availability: product.availability,
    score,
    reason
  };
}
