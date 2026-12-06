function normalize(value: string) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const codingPatterns = [
  /\b(biet code|viet (?:cho minh )?code|tao (?:cho minh )?code|code hello|hello world)\b/,
  /\b(python|javascript|typescript|java|golang|rust|debug|sua loi code|doan code|lap trinh)\b/,
];

const shoppingSignals = /\b(goi|mua|gia|ngan sach|thoi han|dung trong|can cong cu|tim cong cu|san pham|tai khoan|subscription|premium|bao nhieu|ton kho|tu van|so sanh|nen chon|capcut|canva|chatgpt|gemini|netflix|youtube|m365|codex)\b/;

export function isOutOfScopeQuestion(value: string) {
  const text = normalize(value);
  return codingPatterns.some((pattern) => pattern.test(text)) && !shoppingSignals.test(text);
}

export const OUT_OF_SCOPE_ANSWER = "Mình chỉ hỗ trợ tư vấn và so sánh sản phẩm trong Shop Premium. Bạn có thể hỏi về gói phù hợp, giá, thời hạn, bảo hành hoặc tồn kho nhé.";
