import {durationRange, normalize} from "./advisor-language";
import type {Product} from "./types";

export type BuyingPriority = "balanced" | "saving" | "trial" | "reliability" | "long_term";
export type BuyingProfile = {priority: BuyingPriority; declinedUpgrade: boolean; upgradeRequested: boolean; objection: "price" | "trust" | "setup" | null};
export type AdvicePlan = {stage: "recommend" | "compare" | "upgrade" | "downsell"; priority: BuyingPriority; facts: Record<string, string>; requiredFacts: string[]; question: string; atomic?: boolean};
export const formatMoney = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;

export function buyingProfile(turns: string[]): BuyingProfile {
  const profile: BuyingProfile = {priority: "balanced", declinedUpgrade: false, upgradeRequested: false, objection: null};
  for (const turn of turns) {
    const text = normalize(turn);
    if (/\b(uu tien bao hanh|bao hanh (?:day du|ca thang|tron goi|tot|lau|dai|full)|yen tam|an tam|so loi|ngai loi|on dinh|dung hang ngay|dung moi ngay|cong viec hang ngay|lam viec hang ngay|dang lam lai bi vang|so bi vang)\b/.test(text) || /^bao hanh( nhe)?$/.test(text)) profile.priority = "reliability";
    if (/\b(lau dai|dai han|dung deu|dung lau|gan bo)\b/.test(text)) profile.priority = "long_term";
    if (/\b(dung thu|thu truoc|moi dung|chua dung|chua chac|it dung|thinh thoang|ngan han)\b/.test(text)) profile.priority = "trial";
    if (/\b(re hon|re nhat|tiet kiem|dat qua|mac qua|bot tien|chua du tien|khong du tien)\b/.test(text)) { profile.priority = "saving"; profile.objection = "price"; }
    if (/\b(uy tin|lua dao|so mat tien|co tin duoc|sao re|re bat thuong|co on khong)\b/.test(text)) profile.objection = "trust";
    if (/\b(ngai cai|kho dung|khong ranh|so phuc tap|ngai kich hoat|kho kich hoat)\b/.test(text)) profile.objection = "setup";
    if (/\b(khong nang|khong can nang|khong muon nang|giu goi (?:cu|re|co ban)|lay goi re|goi co ban thoi)\b/.test(text)) { profile.declinedUpgrade = true; profile.priority = "saving"; }
    if (/\b(nang goi|nang cap|dang tien hon|loi hon|them tien|goi tot hon|dau tu them|xem lai goi cao)\b/.test(text) && !/\b(khong|chua) (?:can |muon )?(?:nang|them|dau tu)/.test(text)) {
      profile.upgradeRequested = true;
      profile.declinedUpgrade = false;
      if ((profile.priority === "saving" || profile.priority === "trial") && !/\b(dung thu|thu truoc|tiet kiem|re hon)\b/.test(text)) { profile.priority = "balanced"; profile.objection = null; }
    }
  }
  return profile;
}

export function warrantyMonths(product: Product) {
  const warranty = normalize(product.warranty || "");
  if (/khong bao hanh/.test(warranty)) return 0;
  const hours = warranty.match(/(\d+) gio/);
  if (hours) return Number(hours[1]) / (24 * 30);
  if (/trong thoi han|toan bo thoi han|suot thoi gian/.test(warranty)) return durationRange(product.duration || "")?.[0] || 0;
  return durationRange(product.warranty || "")?.[0] || 0;
}

export function sameProductFamily(base: Product, other: Product) {
  const family = (product: Product) => normalize(product.name)
    .replace(/\bbao hanh\b.*$/, "")
    .replace(/\b\d+(?: \d+)? (?:ngay|thang|nam)\b/g, "")
    .replace(/\s+/g, " ").trim();
  return normalize(base.category) === normalize(other.category) && family(base) === family(other);
}

export function warrantyTerms(product: Product) {
  return product.warrantyPolicy ?? product.policy ?? "";
}

export function upgradeValue(base: Product, upgrade: Product) {
  if (!sameProductFamily(base, upgrade) || upgrade.price <= base.price) return null;
  const basePeriod = durationRange(base.duration || "");
  const upgradePeriod = durationRange(upgrade.duration || "");
  const difference = upgrade.price - base.price;
  if (basePeriod && upgradePeriod && upgradePeriod[0] > basePeriod[1]) {
    // Use the shortest promised term; 6-7 months must never be priced as a
    // guaranteed seven-month entitlement. This is an equivalent, not billing.
    const monthly = Math.ceil(upgrade.price / upgradePeriod[0]);
    const baseMonthly = Math.floor(base.price / basePeriod[1]);
    return {
      kind: "duration" as const,
      difference,
      addedBenefits: [`thời hạn ${upgrade.duration}`],
      explanation: `Thêm ${formatMoney(difference)} để dùng ${upgrade.duration}. Tổng trả trước ${formatMoney(upgrade.price)}, quy đổi theo thời hạn tối thiểu khoảng ${formatMoney(monthly)}/tháng${monthly < baseMonthly ? ` (gói cơ bản: ${formatMoney(baseMonthly)}/tháng)` : ""}; không phải gói trả từng tháng.`,
      tradeoff: "Đã dùng quen và muốn dùng lâu thì đáng cân nhắc; còn đang thử thì giữ gói ngắn để chi ít trước.",
    };
  }
  if (warrantyMonths(upgrade) > warrantyMonths(base)) return {
    kind: "warranty" as const,
    difference,
    addedBenefits: [(upgrade.warranty || "").toLocaleLowerCase("vi")],
    explanation: `Thêm ${formatMoney(difference)}: ${upgrade.warranty?.toLocaleLowerCase("vi")} thay cho ${base.warranty?.toLocaleLowerCase("vi")}. Thời hạn sử dụng vẫn ${upgrade.duration}.`,
    tradeoff: "Phần thêm tiền mua thời gian hỗ trợ khi lỗi thuộc bảo hành; không có căn cứ để nói AI mạnh hơn. Hợp nếu bạn dùng đều cho công việc; muốn chi ít thì giữ gói cơ bản.",
  };
  return null;
}

export function productCaution(product: Product) {
  // Material exclusions precede benign instructions such as "no card needed".
  const policies = [...new Set([warrantyTerms(product), product.policy].filter(Boolean))];
  if (policies.length) return policies.join("\n");
  return (product.details || "").split("\n").map((line) => line.replace(/^[-\s]+/, "")).find((line) => /không bảo hành|không chia sẻ|cần kiến thức|không tự ý/.test(line.toLowerCase())) || "";
}

export function buyingReason(product: Product, profile: BuyingProfile) {
  if (profile.priority === "trial") return "Nếu chưa biết mình có dùng thường xuyên không, bắt đầu với mức trả trước thấp sẽ dễ quyết định hơn; chưa cần mua dài hạn chỉ vì giá quy đổi hấp dẫn.";
  if (profile.priority === "saving") return "Mình ưu tiên giảm số tiền bạn phải trả trước. Bạn vẫn cần cân nhắc phạm vi bảo hành và điều kiện sử dụng của gói này.";
  if (profile.priority === "reliability" && warrantyMonths(product) > 0) return "Bạn ưu tiên yên tâm khi dùng, nên mình so thời gian và phạm vi hỗ trợ khi gặp lỗi thuộc bảo hành.";
  if (profile.priority === "long_term") return "Vì bạn muốn dùng lâu, mình cân nhắc tổng tiền trả trước và thời hạn thực nhận, thay vì chỉ nhìn giá của lần mua đầu.";
  const category = normalize(product.category);
  if (category === "chatgpt") return `Bảo hành: ${product.warranty?.replace(/^bảo hành\s*/i, "") || "cần xác nhận"}. ${product.description}`;
  if (category === "gemini") return `Mức trả trước ${formatMoney(product.price)} phù hợp nếu bạn muốn chi ít; cần kiểm tra tài khoản có đủ điều kiện kích hoạt và lưu ý ${product.warranty?.toLocaleLowerCase("vi") || "phạm vi bảo hành chưa rõ"}, tách biệt với thời hạn sử dụng.`;
  if (category === "canva") return "Điểm cần chốt ở đây là bạn có thoải mái dùng theo hình thức Team hay không, vì đây không phải lựa chọn tài khoản riêng.";
  if (category === "netflix") return "Bạn nên cân nhắc hình thức đăng nhập và thiết bị muốn xem trước khi chốt, thay vì chỉ nhìn tên Premium.";
  if (category === "tools") return "Gói này hợp hơn khi bạn có người triển khai kỹ thuật; mua mã nguồn chưa đồng nghĩa có một shop đã vận hành sẵn.";
  return "Mình chọn phương án này để bạn có điểm bắt đầu cụ thể, rồi cân nhắc thêm dựa trên cách bạn sẽ dùng.";
}

export function nextBuyingQuestion(products: Product[], profile: BuyingProfile, budget: number | null, duration: number | null) {
  if (profile.declinedUpgrade || profile.priority === "saving" || profile.priority === "reliability") return "";
  if (profile.objection === "trust") return "Bạn đang lo điều kiện tài khoản, phạm vi bảo hành hay cách nhận hàng nhất?";
  if (profile.objection === "setup") return "Bạn đang vướng ở việc dùng tài khoản hiện có hay ở bước kích hoạt?";
  if (profile.upgradeRequested) return budget === null ? "Tổng tiền trả trước này có vừa mức bạn muốn chi không?" : "";
  const categories = new Set(products.map((p) => normalize(p.category)));
  if (categories.size > 1) return "Bạn ưu tiên chi ít ban đầu hay có thời gian bảo hành dài hơn?";
  if (products.length > 1 && profile.priority === "balanced") return "Bạn muốn dùng thử trước hay đây là công cụ bạn dùng thường xuyên cho công việc?";
  if (duration === null && profile.priority === "balanced" && categories.has("capcut")) return "Bạn mới thử dựng video hay đã làm đều và muốn dùng lâu dài?";
  if (budget === null && (profile.priority === "long_term" || profile.upgradeRequested)) return "Bạn thấy tổng tiền trả trước của gói này có vừa mức mình muốn chi không?";
  return "";
}

export function renderAdvicePlan(plan: AdvicePlan) {
  return [...Object.values(plan.facts), plan.question].filter(Boolean).join("\n\n");
}
