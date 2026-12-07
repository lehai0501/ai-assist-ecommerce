import {formatMoney, productCaution, warrantyMonths, type AdvicePlan, type BuyingPriority} from "./advisor-selling";
import {normalize} from "./advisor-language";
import type {Product} from "./types";

function delivery(product: Product) {
  const text = normalize(`${product.description} ${product.policy || ""}`);
  if (/\b(email|mail)\b/.test(text) && /\b(fam|family|nhom|workspace|team)\b/.test(text)) return "Tham gia nhóm/workspace bằng email bạn cung cấp.";
  if (/\b(giao|nhan|cung cap)\b/.test(text) && /\bmat khau\b/.test(text)) return "Shop giao tài khoản kèm thông tin đăng nhập.";
  return product.description;
}

export function compareProductPlans(products: [Product, Product], priority: BuyingPriority, previousAnswers: string[]) {
  const [first, second] = products;
  const warranty = (product: Product) => product.warranty?.replace(/^bảo hành\s*/i, "") || "chưa công bố";
  const terms = (product: Product) => `${formatMoney(product.price)}; dùng ${product.duration || "thời hạn chưa công bố"}; bảo hành ${warranty(product)}`;
  const facts: Record<string, string> = {
    primary: first.name, option0: second.name,
    firstTerms: `${terms(first)}. ${delivery(first)}`, secondTerms: `${terms(second)}. ${delivery(second)}`,
    firstBenefit: first.description, secondBenefit: second.description,
    difference: first.price === second.price ? "Hai gói có cùng giá bán." : `Hai gói chênh ${formatMoney(Math.abs(first.price - second.price))}.`,
  };
  const longer = warrantyMonths(first) > warrantyMonths(second) ? first : warrantyMonths(second) > warrantyMonths(first) ? second : null;
  const cheaper = first.price < second.price ? first : second.price < first.price ? second : null;
  if (longer) facts.choice = `Nếu ưu tiên thời gian bảo hành, ${longer.name} có thời gian dài hơn${cheaper && cheaper.id !== longer.id ? `; ${cheaper.name} giúp giảm tiền trả trước` : ""}. Cần cân nhắc cả hình thức nhận gói và điều kiện sử dụng.`;
  const shown = previousAnswers.join("\n");
  products.forEach((product, index) => {
    const caution = productCaution(product);
    if (caution && !shown.includes(caution)) facts[`condition${index}`] = `${product.name}: ${caution}`;
  });
  const plan: AdvicePlan = {stage: "compare", priority, facts, requiredFacts: Object.keys(facts).filter((key) => key !== "choice" && !key.endsWith("Benefit")), question: "", atomic: true};
  const answer = [
    "Mình so sánh cách nhận gói, giá và bảo hành để bạn dễ chọn nhé:",
    `- ${first.name}: ${facts.firstTerms}`,
    `- ${second.name}: ${facts.secondTerms}`,
    [facts.difference, facts.choice].filter(Boolean).join(" "),
    ...Object.entries(facts).filter(([key]) => key.startsWith("condition")).map(([, value]) => value),
  ].join("\n\n");
  return {plan, answer};
}
