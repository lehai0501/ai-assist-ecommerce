const CHANNEL_LABELS = {
  facebook: "Facebook",
  tiktok: "TikTok",
  website: "Website",
  zalo: "Zalo"
};

const TONE_OPENERS = {
  "tre-trung": "Biến ý tưởng thành kết quả nhanh hơn",
  "chuyen-nghiep": "Giải pháp rõ ràng cho nhu cầu sử dụng thực tế",
  "than-thien": "Một lựa chọn dễ bắt đầu và dễ sử dụng"
};

const LENGTH_LIMITS = {ngan: 32, "trung-binh": 65, dai: 110};
const CHANNEL_ACTIONS = {
  website: "Xem điều kiện và hướng dẫn kích hoạt trên trang sản phẩm.",
  facebook: "Nhắn tin để hỏi thêm về điều kiện kích hoạt.",
  zalo: "Liên hệ qua Zalo để được hướng dẫn chọn gói.",
  tiktok: "Xem trang sản phẩm để chọn gói phù hợp trước khi kích hoạt."
};
const FACT_LABELS = {name: "Tên", price: "Giá", duration: "Thời hạn", warranty: "Bảo hành", availability: "Tình trạng", stock: "Tồn kho"};

function cleanList(value) {
  return String(value || "")
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function validateContentOptions(options) {
  if (typeof options.keywords !== "string" || !cleanList(options.keywords).length) return "Vui lòng nhập ít nhất một từ khóa.";
  if (options.keywords.length > 500) return "Từ khóa tối đa 500 ký tự.";
  if (options.raw !== undefined && (typeof options.raw !== "string" || options.raw.length > 4000)) return "Mô tả thô phải là văn bản tối đa 4.000 ký tự.";
  for (const [key, choices, label] of [
    ["tone", TONE_OPENERS, "Giọng văn"], ["channel", CHANNEL_LABELS, "Kênh"], ["length", LENGTH_LIMITS, "Độ dài"]
  ]) {
    if (options[key] !== undefined && (typeof options[key] !== "string" || !Object.hasOwn(choices, options[key]))) return `${label} không hợp lệ.`;
  }
  return "";
}

function catalogFacts(product) {
  return Object.fromEntries(Object.keys(FACT_LABELS).map((key) => [key, product[key]]));
}

export function validateLockedFacts(product, facts) {
  const changedKeys = Object.keys(FACT_LABELS).filter((key) => facts?.[key] !== product[key]);
  const warnings = changedKeys.map((key) => `${FACT_LABELS[key]} khác dữ kiện trong catalog.`);
  return {passed: changedKeys.length === 0, changedKeys, warnings};
}

function validateDraftText(product, text) {
  const changed = new Set();
  for (const [, value] of text.matchAll(/^\s*tên(?: sản phẩm)?\s*:\s*([^\r\n;]+)/gimu)) {
    if (value.trim().replace(/\.$/, "").toLowerCase() !== product.name.toLowerCase()) changed.add("name");
  }
  for (const [, value, unit] of text.matchAll(/\bgiá\s*(?:là\s*|:\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(₫|đồng|vnđ|vnd|đ|k|nghìn|ngàn|triệu)(?!\p{L})/giu)) {
    const multiplier = {k: 1000, nghìn: 1000, ngàn: 1000, triệu: 1000000}[unit.toLowerCase()] ?? 1;
    const amount = /^\d{1,3}(?:[.,]\d{3})+$/.test(value) ? value.replace(/[.,]/g, "") : value.replace(",", ".");
    const price = Number(amount) * multiplier;
    if (price !== product.price) changed.add("price");
  }
  for (const [, value] of text.matchAll(/(?:tồn kho|số lượng còn)\s*(?:là\s*|:\s*)?(\d+)\b/giu)) {
    if (Number(value) !== product.stock) changed.add("stock");
  }
  for (const [, label, value] of text.matchAll(/(thời hạn|bảo hành)\s*(?:là\s*|:\s*)?(\d+\s*(?:ngày|tháng|năm))/giu)) {
    const key = label.toLowerCase() === "bảo hành" ? "warranty" : "duration";
    const normalize = (fact) => fact.toLowerCase().replace(/\s/g, "").replace(/^1năm$/, "12tháng").replace(/^1tháng$/, "30ngày");
    if (normalize(value) !== normalize(product[key])) changed.add(key);
  }
  if (product.warranty !== "Không bảo hành" && /bảo hành\s*:\s*không bảo hành/iu.test(text)) changed.add("warranty");
  for (const [, value] of text.matchAll(/tình trạng\s*(?:là\s*|:\s*)?(còn hàng|hết hàng|sắp hết)/giu)) {
    if (value.toLowerCase() !== product.availability.toLowerCase()) changed.add("availability");
  }
  return [...changed];
}

function sentence(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function clampWords(text, maximum) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (words.length <= maximum) return text;
  return `${words.slice(0, maximum).join(" ")}…`;
}

function marketingCopy(product, {channel, tone, length, keywords}) {
  const opener = TONE_OPENERS[tone] || TONE_OPENERS["than-thien"];
  const channelLabel = CHANNEL_LABELS[channel] || CHANNEL_LABELS.website;
  const keywordText = keywords.length ? ` Phù hợp khi bạn quan tâm đến ${keywords.slice(0, 3).join(", ")}.` : "";
  const callToAction = CHANNEL_ACTIONS[channel] || CHANNEL_ACTIONS.website;
  const featureText = length === "ngan" ? "" : ` Điểm nổi bật gồm ${(product.features || []).slice(0, 3).join(", ")}.`;
  const audienceText = length === "dai" ? ` Lựa chọn này phù hợp với ${(product.audiences || []).slice(0, 4).join(", ")}. Hãy đọc kỹ hướng dẫn kích hoạt và chính sách trước khi sử dụng.` : "";
  const copy = `${opener}. ${sentence(product.description)}${keywordText}${featureText}${audienceText}`;
  const facts = `Giá ${product.price.toLocaleString("vi-VN")}đ, thời hạn ${product.duration}, tình trạng ${product.availability}.`;
  return `${channelLabel} · ${product.name}\n${clampWords(copy, LENGTH_LIMITS[length] || LENGTH_LIMITS["trung-binh"])} ${facts} ${callToAction}`;
}

export function generateContentDraft(product, options = {}) {
  if (!product) throw new Error("Không tìm thấy sản phẩm.");

  const tone = options.tone || "than-thien";
  const channel = options.channel || "website";
  const length = options.length || "trung-binh";
  const keywords = cleanList(options.keywords);
  const raw = String(options.raw || "").trim();
  const audiences = product.audiences?.length ? product.audiences : ["Người dùng cần sản phẩm số phù hợp"];
  const warnings = [...new Set([...(product.limitations || []), product.policy].filter(Boolean))];
  const details = raw || product.details || product.description;
  const lockedFacts = catalogFacts(product);
  const changedKeys = validateDraftText(product, [raw, ...keywords].join("\n"));

  return {
    draft: {
      title: `${product.name} - ${TONE_OPENERS[tone] || TONE_OPENERS["than-thien"]}`,
      shortDescription: sentence(product.description),
      introduction: sentence(details),
      targetAudience: audiences.slice(0, 4),
      usage: product.usage.map(String),
      warnings,
      faq: product.faq.map((item) => ({question: String(item.q), answer: String(item.a)})),
      marketingContent: marketingCopy(product, {channel, tone, length, keywords})
    },
    lockedFacts,
    validation: {
      passed: changedKeys.length === 0,
      changedKeys,
      warnings: changedKeys.map((key) => `${FACT_LABELS[key]} trong nội dung nhập khác dữ kiện catalog.`)
    },
    settings: {tone, channel, length, keywords}
  };
}
