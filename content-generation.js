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

function cleanList(value) {
  return String(value || "")
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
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
  const callToAction = channel === "tiktok"
    ? "Xem thông tin gói và chọn thời hạn phù hợp ngay hôm nay."
    : "Xem chi tiết để kiểm tra điều kiện tài khoản trước khi kích hoạt.";
  const featureText = length === "ngan" ? "" : ` Điểm nổi bật gồm ${(product.features || []).slice(0, 3).join(", ")}.`;
  const audienceText = length === "dai" ? ` Lựa chọn này phù hợp với ${(product.audiences || []).slice(0, 4).join(", ")}. Hãy đọc kỹ hướng dẫn kích hoạt và chính sách trước khi sử dụng.` : "";
  const copy = `${opener}: ${product.name}. ${sentence(product.description)}${keywordText}${featureText}${audienceText} Giá ${product.price.toLocaleString("vi-VN")}đ, thời hạn ${product.duration}, tình trạng ${product.availability}. ${callToAction} Nội dung dành cho kênh ${channelLabel}.`;
  const limits = {ngan: 45, "trung-binh": 80, dai: 130};
  return clampWords(copy, limits[length] || limits["trung-binh"]);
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
    lockedFacts: {
      name: product.name,
      price: product.price,
      duration: product.duration,
      warranty: product.warranty,
      availability: product.availability,
      stock: product.stock
    },
    validation: {
      passed: true,
      changedKeys: [],
      warnings: []
    },
    settings: {tone, channel, length, keywords}
  };
}
