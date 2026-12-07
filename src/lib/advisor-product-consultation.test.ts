import {describe, expect, it} from "vitest";
import snapshot from "../../public/demo-assets/products.json";
import {advise, type ChatHistoryEntry} from "./advisor-conversation";
import {DEFAULT_ADVISOR_SETTINGS} from "./advisor-types";
import {upgradeValue} from "./advisor-selling";
import {conversationalPlan} from "./advisor-writer";
import type {Product} from "./types";

const original = snapshot.products as Product[];
const business: Product = {id: "business", name: "Slot ChatGPT Business", category: "chatgpt", price: 120000, stock: 10, availability: "available", currency: "VND", duration: "30 ngày", warranty: "30 ngày", warrantyPolicy: "Hỗ trợ lỗi đăng nhập trong thời hạn bảo hành.", policy: "Gửi email để nhận lời mời, không thêm thành viên khác.", description: "Slot tham gia workspace bằng email của bạn."};
const cursor: Product = {...business, id: "cursor", category: "cursor", name: "Cursor Pro 1 Tháng", description: "Công cụ lập trình trong trình soạn thảo.", details: "Tính năng nổi bật\n- Agent: Hỗ trợ chỉnh sửa nhiều tệp trong dự án.\n- Tab: Gợi ý đoạn mã trong trình soạn thảo.\n\nThông tin gói\nThời hạn: 30 ngày."};
const products = [...original, business, cursor];
const historyFor = (question: string): ChatHistoryEntry[] => [{role: "user", content: question}, {role: "assistant", content: advise({question}, products).answer}];

describe("consulting on the current shop catalog", () => {
  it("recognizes a newly published category and answers from its approved features", () => {
    const result = advise({question: "Cursor Pro có tính năng gì?"}, products);
    expect(result.answer).toContain("Agent: Hỗ trợ chỉnh sửa nhiều tệp");
    expect(result.answer).toContain("Tab: Gợi ý đoạn mã");
    expect(result.answer).not.toContain("chưa thấy cursor");
    expect(result.recommendations[0].productId).toBe("cursor");
  });
  it("switches from ChatGPT to a named product filed under a broad category", () => {
    const mixedCatalog = [...original, {...cursor, category: "tools"}];
    const history = historyFor("ChatGPT có những gói nào?");
    const result = advise({question: "Cursor Pro có tính năng gì?", history}, mixedCatalog);
    expect(result.answer).toContain("Agent: Hỗ trợ chỉnh sửa nhiều tệp");
    expect(result.recommendations.map((item) => item.productId)).toEqual(["cursor"]);
    const next = advise({question: "Bảo hành thế nào?", history: [...history, {role: "user", content: "Cursor Pro có tính năng gì?"}, {role: "assistant", content: result.answer}]}, mixedCatalog);
    expect(next.answer).toContain(cursor.name);
    expect(next.answer).not.toContain("Telegram");
  });
  it("uses warranty terms rather than delivery instructions for warranty questions", () => {
    const result = advise({question: "Bảo hành thế nào?", productId: "business"}, products);
    expect(result.answer).toContain(business.warrantyPolicy);
    expect(result.answer).not.toContain("Gửi email");
  });
  it("does not infer warranty scope from usage conditions if no scope is published", () => {
    const result = advise({question: "Bảo hành thế nào?", productId: "business"}, [...original, {...business, warrantyPolicy: ""}]);
    expect(result.answer).toContain("chưa công bố chi tiết");
    expect(result.answer).not.toContain("Gửi email");
  });
  it("does not describe Business as merely a longer-warranty Plus upgrade", () => {
    const plus = original.find((product) => product.id === "gptapbh1d")!;
    expect(upgradeValue(plus, business)).toBeNull();
    const result = advise({question: "So sánh ChatGPT Plus và ChatGPT Business"}, [plus, business]);
    expect(result.answer).toContain("Tham gia nhóm/workspace bằng email");
    expect(result.answer).not.toContain("Phần thêm tiền mua thời gian hỗ trợ");
    expect(result.recommendations.every((item) => item.recommendationType !== "upgrade")).toBe(true);
  });
  it("keeps an explicit Plus choice on follow-up instead of switching to profitable Business", () => {
    const history = historyFor("ChatGPT Plus có những gói nào?");
    const result = advise({question: "Ưu tiên bảo hành lâu", history}, products, {...DEFAULT_ADVISOR_SETTINGS, strategy: "profit"}, {business: {cost: 1000, fees: 0}});
    expect(result.recommendations[0].productId).toBe("gptapbh30d_ggpay");
    expect(result.recommendations.every((item) => item.productId !== "business")).toBe(true);
  });
  it("explains the reported Business/Plus pair and omits policies already shown", () => {
    const plus = original.find((product) => product.id === "gptapbh1d")!;
    const history: ChatHistoryEntry[] = [
      {role: "user", content: "Mình cần công cụ AI để viết nội dung, tư vấn giúp mình."},
      {role: "user", content: "chatgpt"},
      {role: "assistant", content: `${business.name}: ${business.warrantyPolicy}\n${business.policy}\n${plus.name}: ${plus.policy}`},
    ];
    const result = advise({question: "hai gói này khác gì nhau", history}, products);
    expect(result.answer).toContain("15.000đ");
    expect(result.answer).toContain("Tham gia nhóm/workspace bằng email");
    expect(result.answer).toContain("Shop giao tài khoản kèm thông tin đăng nhập");
    expect(result.answer).not.toContain("Điều kiện gói");
    expect(result.answer).not.toContain("30 ngày. 30 ngày.");
    expect(result.answer).toContain("Nếu ưu tiên thời gian bảo hành");
    expect(result.advicePlan?.atomic).toBe(true);
  });
  it("asks which two products when the preceding list contained three", () => {
    const result = advise({question: "hai gói đó khác gì nhau", history: historyFor("ChatGPT có những gói nào?")}, products);
    expect(result.needsClarification).toBe(true);
    expect(result.recommendations).toHaveLength(0);
    expect(result.answer).toContain("hai gói nào");
  });
  it("preserves the best fit ahead of a cheaper profitable alternative in the conversation", () => {
    const fit = {...business, id: "fit", description: "Phân tích PDF và tóm tắt tài liệu.", price: 130000};
    const alternative = {...business, id: "alternative", description: "Viết nội dung."};
    const result = advise({question: "ChatGPT phân tích PDF dưới 200k"}, [fit, alternative], {...DEFAULT_ADVISOR_SETTINGS, strategy: "profit"}, {fit: {cost: 129000, fees: 0}, alternative: {cost: 1000, fees: 0}});
    expect(result.recommendations[0].productId).toBe("fit");
  });
  it("lets AI compose a new-product recommendation from facts and the approved description", () => {
    const result = advise({question: "Tư vấn Cursor dưới 200k"}, products);
    const plan = conversationalPlan(result.advicePlan!, [cursor], []);
    expect(plan.atomic).toBe(true);
    expect(plan.facts.primary).toBe(cursor.name);
    expect(plan.facts.primaryBenefit).toBe(cursor.description);
    expect(plan.requiredFacts).toContain("primaryTerms");
    expect(JSON.stringify(plan)).not.toMatch(/"cost"|"profit"/);
  });
});
