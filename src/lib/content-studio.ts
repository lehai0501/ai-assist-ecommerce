import type {Product} from "./types";

export type ContentOptions = {
  channel: "website" | "facebook" | "tiktok" | "zalo";
  tone: "than-thien" | "tre-trung" | "chuyen-nghiep";
  length: "ngan" | "trung-binh" | "dai";
  keywords: string;
  raw?: string;
};

const openers = {
  "than-thien": "Một lựa chọn dễ bắt đầu và dễ sử dụng",
  "tre-trung": "Nâng cấp trải nghiệm ngay hôm nay",
  "chuyen-nghiep": "Giải pháp rõ ràng cho nhu cầu sử dụng thực tế",
};

const callsToAction = {
  website: "Xem chi tiết và chọn mua trên trang sản phẩm.",
  facebook: "Nhắn tin để được tư vấn gói phù hợp.",
  tiktok: "Bấm vào trang sản phẩm để xem đầy đủ điều kiện.",
  zalo: "Liên hệ Zalo để được hướng dẫn nhanh.",
};

const factLabels: Record<string, string> = {
  name: "Tên sản phẩm",
  price: "Giá",
  duration: "Thời hạn",
  warranty: "Bảo hành",
  availability: "Tình trạng",
  stock: "Tồn kho",
};

function availabilityLabel(product: Product) {
  if (product.availability === "out_of_stock") return "Hết hàng";
  if (product.availability === "low_stock") return "Sắp hết";
  return "Còn hàng";
}

function normalizeFact(value: unknown) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").replace(/\s+/g, "").trim();
}

function parseMentionedPrice(value: string, unit: string) {
  const multiplier: Record<string, number> = {k: 1_000, nghin: 1_000, ngan: 1_000, trieu: 1_000_000};
  const normalizedUnit = normalizeFact(unit);
  const numeric = /^\d{1,3}(?:[.,]\d{3})+$/.test(value) ? value.replace(/[.,]/g, "") : value.replace(",", ".");
  return Number(numeric) * (multiplier[normalizedUnit] || 1);
}

function draftText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(draftText).join("\n");
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).map(draftText).join("\n");
  return "";
}

export function validateGeneratedDraftFacts(product: Product, draft: unknown, sourceText = "") {
  const text = `${sourceText}\n${draftText(draft)}`;
  const changed = new Set<string>();
  for (const [, value] of text.matchAll(/^\s*tên(?: sản phẩm)?\s*:\s*([^\r\n;]+)/gimu)) {
    if (normalizeFact(value.replace(/\.$/, "")) !== normalizeFact(product.name)) changed.add("name");
  }
  for (const [, value, unit] of text.matchAll(/\bgiá(?:\s+bán)?\s*(?:là\s*|:\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(₫|đồng|vnđ|vnd|đ|k|nghìn|ngàn|triệu)(?!\p{L})/giu)) {
    if (parseMentionedPrice(value, unit) !== product.price) changed.add("price");
  }
  for (const [, value] of text.matchAll(/(?:tồn kho|số lượng còn|còn)\s*(?:là\s*|:\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+)\b(?![.,]\d)(?!\s*(?:ngày|tháng|năm|giờ|thiết bị|lần)(?!\p{L}))/giu)) {
    if (product.stockKnown !== false && Number(value.replace(/[.,]/g, "")) !== Number(product.stock)) changed.add("stock");
  }
  for (const [, label, value] of text.matchAll(/(thời hạn(?:\s+sử dụng)?|bảo hành)\s*(?:là\s*|:\s*)?([\d.,]+\s*(?:ngày|tháng|năm))/giu)) {
    const key = normalizeFact(label) === "baohanh" ? "warranty" : "duration";
    const expected = key === "warranty" ? product.warranty : product.duration;
    if (expected && !normalizeFact(expected).includes(normalizeFact(value)) && !normalizeFact(value).includes(normalizeFact(expected))) changed.add(key);
  }
  for (const [, value] of text.matchAll(/bảo hành\s*(?:là\s*|:\s*)?(trọn đời|vĩnh viễn|lifetime)/giu)) {
    if (!normalizeFact(product.warranty).includes(normalizeFact(value))) changed.add("warranty");
  }
  for (const [, value] of text.matchAll(/tình trạng\s*(?:là\s*|:\s*)?(còn hàng|hết hàng|sắp hết)/giu)) {
    if (normalizeFact(value) !== normalizeFact(availabilityLabel(product))) changed.add("availability");
  }
  const changedKeys = [...changed];
  return {
    passed: changedKeys.length === 0,
    changedKeys,
    warnings: changedKeys.map((key) => `${factLabels[key] || key} trong nội dung khác dữ kiện catalog.`),
  };
}

export function createContentDraft(product: Product, options: ContentOptions) {
  const keywords = options.keywords.split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean).slice(0, 5);
  if (!keywords.length) throw new Error("KEYWORDS_REQUIRED");
  const facts = {
    name: product.name,
    price: product.price,
    duration: product.duration || "Theo mô tả sản phẩm",
    warranty: product.warranty || "Theo chính sách sản phẩm",
    availability: availabilityLabel(product),
    stock: product.stockKnown === false ? null : product.stock ?? null,
  };
  const keywordLine = `Phù hợp khi bạn quan tâm đến ${keywords.join(", ")}.`;
  const detail = options.raw?.trim() || product.description;
  const extended = options.length === "dai" ? ` ${product.details || ""}` : "";
  const core = `${openers[options.tone]}. ${detail}${extended}`.replace(/\s+/g, " ").trim();
  const maximum = options.length === "ngan" ? 38 : options.length === "dai" ? 120 : 72;
  const words = `${core} ${keywordLine}`.split(/\s+/).filter(Boolean);
  const body = words.length > maximum ? `${words.slice(0, maximum).join(" ")}…` : words.join(" ");
  const stockText = facts.stock === null ? "Tồn kho đang được cập nhật" : `Còn ${facts.stock} sản phẩm`;
  const keyBenefits = [facts.duration, facts.warranty, stockText];
  const marketingCopy = `${body}\n\nGiá ${product.price.toLocaleString("vi-VN")}đ · ${facts.duration} · ${facts.warranty} · ${facts.availability}. ${callsToAction[options.channel]}`;
  const warnings = [product.warrantyPolicy, product.policy].filter((item): item is string => Boolean(item));
  const usage = (product.details || product.description).split("\n").map((item) => item.replace(/^[-•]\s*/, "").trim()).filter(Boolean).slice(0, 5);
  const faq = (product.faq || []).map((item) => ({question: item.question, answer: item.answer}));
  const draft = {
      title: `${product.name} - ${openers[options.tone]}`,
      marketingCopy,
      marketingContent: marketingCopy,
      shortDescription: product.description,
      introduction: detail,
      targetAudience: keywords.length ? keywords : ["Người dùng cần sản phẩm số phù hợp"],
      usage,
      warnings,
      faq,
      keyBenefits,
      callToAction: callsToAction[options.channel],
      channel: options.channel,
      tone: options.tone,
      length: options.length,
  };
  const validation = validateGeneratedDraftFacts(product, draft, options.raw || "");
  return {
    draft,
    lockedFacts: facts,
    factCheck: validation,
    validation,
  };
}
