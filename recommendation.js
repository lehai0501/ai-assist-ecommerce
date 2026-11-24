const STOP_WORDS = new Set([
  "ai", "ban", "can", "cho", "co", "cong", "cu", "duoi", "gi", "gia", "giup",
  "la", "lam", "minh", "mot", "muon", "nao", "phu", "pham", "san", "toi", "tu", "va",
  "con", "dung", "goi", "hang", "ngan", "ngay", "sach", "thang", "thoi", "trieu", "vnd"
]);

const SEARCH_VARIANTS = [
  [/\b(thietke|thiet ke do hoa|design)\b/g, "thiet ke"],
  [/\b(cap cut|capcutt)\b/g, "capcut"],
  [/\b(chat gpt|chatgptt)\b/g, "chatgpt"],
  [/\b(chat bot|chay bot)\b/g, "chatbot"],
  [/\b(edit video|chinh sua video|cat ghep clip|dung clip)\b/g, "dung video"],
  [/\b(viet lach|viet bai|viet contnet|soan email)\b/g, "viet content"],
  [/\b(code|lap trih|debug|coding)\b/g, "lap trinh"],
  [/\b(am nhac|music)\b/g, "nghe nhac"],
  [/\b(xem series|xem movie)\b/g, "xem phim"]
];
const COMPARISON = /\b(so sanh|nen chon|hay|vs|versus|tot hon)\b/;

export function normalizeText(value) {
  return normalizeForParsing(value)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeForParsing(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đ₫]/g, "d");
}

function searchText(value) {
  return SEARCH_VARIANTS.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), normalizeText(value));
}

function queryTokens(text) {
  return new Set(
    text.split(" ")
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
  const million = text.match(/\b(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b/);
  if (million) return Math.round(parseNumber(million[1]) * 1_000_000);

  const thousand = text.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan)\b/);
  if (thousand) return Math.round(parseNumber(thousand[1]) * 1_000);

  const currency = text.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(?:d|dong|vnd)\b/);
  if (currency) return Math.round(parseNumber(currency[1]));

  const plainAmount = text.match(/\b(?:ngan sach|duoi|toi da|tam|khoang|budget)\s+(\d{1,3}(?:[.,]\d{3})+|\d{4,})(?![\d.,])\b(?!\s*(?:ngay|thang|nam|token)\b)/)
    || text.match(/^\s*(\d{1,3}(?:[.,]\d{3})+|\d{4,})\s*$/);
  return plainAmount ? parseNumber(plainAmount[1]) : null;
}

export function parseRequestedMonths(value) {
  const text = normalizeForParsing(value);
  if (/\b(?:ca nam|dai han)\b/.test(text)) return 12;
  if (/\bngan han\b/.test(text)) return 1;
  const years = text.match(/\b(\d+(?:[.,]\d+)?|mot)\s*(?:nam|years?)\b/);
  if (years) return Math.round((years[1] === "mot" ? 1 : parseNumber(years[1])) * 12);
  const months = text.match(/\b(\d+(?:[.,]\d+)?|mot|ba)\s*(?:thang|months?)\b/);
  if (months) return Math.round(({mot: 1, ba: 3})[months[1]] ?? parseNumber(months[1]));
  const days = text.match(/\b(\d+)\s*(?:ngay|days?)\b/);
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
    const value = searchText(rawValue);
    if (!value) continue;
    if (containsPhrase(question, value)) score += phraseWeight;
    const valueTokens = new Set(value.split(" ").filter(Boolean));
    for (const token of tokens) if (valueTokens.has(token)) score += tokenWeight;
  }
  return score;
}

function containsPhrase(text, phrase) {
  return (` ${text} `).includes(` ${phrase} `);
}

function comparisonGroups(products, question) {
  if (!COMPARISON.test(question)) return [];
  const groups = new Map();
  for (const product of products) {
    const [brand, variant, tier] = normalizeText(product.name).split(" ");
    const [alias] = product.id.split("-");
    const plan = brand === "capcut" ? `${brand} ${variant} ${tier}` : `${brand} ${variant}`;
    const specific = brand === "claude" ? containsPhrase(question, tier) : containsPhrase(question, plan);
    if (!specific && !containsPhrase(question, brand) && !containsPhrase(question, alias)) continue;
    const group = groups.get(brand) ?? {specific: [], generic: []};
    (specific ? group.specific : group.generic).push(product.id);
    groups.set(brand, group);
  }
  return [...groups.values()].flatMap(({specific, generic}) => specific.length ? specific.map((id) => [id]) : [generic]);
}

export function extractIntent(question, overrides = {}) {
  const text = String(question ?? "").trim();
  return {
    purpose: String(overrides.purpose || overrides.useCase || text).trim(),
    budgetMax: overrides.budgetMax ?? parseBudget(overrides.budget ?? text),
    durationMonths: overrides.durationMonths ?? parseRequestedMonths(overrides.duration || text)
  };
}

export function recommendProducts(products, input = {}, limit = 3) {
  const options = typeof input === "string" ? {question: input} : input;
  const question = String(options.question || options.useCase || "").trim();
  const intent = extractIntent(question, options);
  const normalizedQuestion = searchText(intent.purpose);
  const tokens = queryTokens(normalizedQuestion);
  const groups = comparisonGroups(products, normalizedQuestion);

  const ranked = products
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

      return {product, score};
    })
    .sort((left, right) => right.score - left.score || left.product.price - right.product.price);

  const matches = groups.length
    ? groups.map((group) => ranked.find(({product}) => group.includes(product.id))).filter(Boolean)
    : ranked.filter(({score}) => score >= 5);

  return matches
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
