import {describe, expect, it} from "vitest";
import snapshot from "../../public/demo-assets/products.json";
import {advise, type ChatHistoryEntry} from "./advisor-conversation";
import {budgetOfferReply} from "./advisor-followup";
import {DEFAULT_ADVISOR_SETTINGS} from "./advisor-types";
import type {Product} from "./types";

const products = snapshot.products as Product[];
function talk(...questions: string[]) {
  const history: ChatHistoryEntry[] = [];
  return questions.map((question) => {
    const result = advise({question, history}, products);
    history.push({role: "user", content: question}, {role: "assistant", content: result.answer});
    return result;
  });
}

describe("natural follow-up decisions", () => {
  it("treats the customer's short warranty choice as a preference, not a Gemini fact question", () => {
    const response = talk("Mình cần AI học tập dưới 200k", "cần thời gian bảo hành")[1];
    expect(response.recommendations[0].productId).toBe("gptapbh30d_ggpay");
    expect(response.answer).not.toMatch(/^Link Google/);
  });
  it("briefly explains a follow-up comparison without repeating already shown exclusions", () => {
    const [listing, comparison] = talk("tư vấn thêm về Chatgpt xem có những gói nào", "hai gói đó khác gì nhau");
    expect(comparison.answer).toContain("55.000đ");
    expect(comparison.answer).toContain("30 ngày");
    expect(comparison.answer.length).toBeLessThan(listing.answer.length);
    expect(comparison.answer).not.toContain("Không bảo hành Codex");
  });
  it("answers the abbreviation honestly instead of replying with an unrelated clarification", () => {
    const result = talk("ChatGPT có những gói nào", "ggpay là gì")[1];
    expect(result.answer).toContain("chưa giải thích");
    expect(result.answer).not.toContain("Google Pay");
    expect(result.needsClarification).toBe(false);
  });
  it("acknowledges frustration and explains that it is an automated assistant", () => {
    const results = talk("bạn có ngu k", "bạn là AI hay trả lời sẵn");
    expect(results[0].answer).toContain("Xin lỗi");
    expect(results[1].answer).toContain("trợ lý tự động");
    expect(results.every((r) => !r.needsClarification && r.recommendations.length === 0)).toBe(true);
  });
  it("replays the customer's study-budget conversation and searches for longer warranty", () => {
    const results = talk("chào bạn, mình cần mua AI", "mình dùng học tập, tầm 150k", "có bảo hành dài hơn k", "cái nào bảo hành dài hơn không");
    expect(results[2].recommendations.map((r) => r.productId)).toEqual(["gptapbh1d"]);
    expect(results[2].answer).toContain("160.000đ");
    expect(results[2].answer).toContain("vượt ngân sách 10.000đ");
    expect(results[2].intent.budgetMax).toBe(150_000);
    expect(results[3].recommendations.every((r) => r.price <= 150_000)).toBe(true);
    expect(results[3].answer).not.toMatch(/^Link Google/);
  });
  it("allows the longer warranty after an explicit budget increase", () => {
    const results = talk("cần AI học tập dưới 150k", "có bảo hành dài hơn không", "Vậy tăng ngân sách lên 160k, bảo hành cả tháng");
    expect(results[2].recommendations[0].productId).toBe("gptapbh30d_ggpay");
  });
  it.each(["Được", "Ok", "Đồng ý nhé", "Ừ", "Nâng lên"]) ("understands acceptance of the concrete warranty offer: %s", (acceptance) => {
    const result = talk("AI học tập tầm 150k", "có bảo hành dài hơn k", acceptance)[2];
    expect(result.intent.budgetMax).toBe(160_000);
    expect(result.recommendations[0].productId).toBe("gptapbh30d_ggpay");
    expect(result.recommendations.some((p) => p.productId === "gptapbh1d")).toBe(true);
    expect(result.answer).toContain("55.000đ");
  });
  it.each(["Không", "Thôi", "Giữ mức hiện tại", "Không tăng ngân sách"]) ("respects rejection of the budget increase: %s", (rejection) => {
    const result = talk("AI học tập tầm 150k", "có bảo hành dài hơn k", rejection, "có bảo hành dài hơn không");
    for (const answer of result.slice(2)) {
      expect(answer.intent.budgetMax).toBe(150_000);
      expect(answer.recommendations[0].productId).toBe("gptapbh1d");
      expect(answer.answer).not.toContain("nâng ngân sách");
      expect(answer.answer).not.toContain("160.000đ");
    }
  });
  it("does not treat an uncertain response as consent", () => {
    const result = talk("AI học tập tầm 150k", "có bảo hành dài hơn k", "để mình suy nghĩ đã")[2];
    expect(result.intent.budgetMax).toBe(150_000);
    expect(result.recommendations.every((p) => p.price <= 150_000)).toBe(true);
  });
  it("does not confuse the budget gap with the price difference between plans", () => {
    const result = talk("AI học tập tầm 150k", "có bảo hành dài hơn k")[1];
    expect(result.answer).toContain("vượt ngân sách 10.000đ");
    expect(result.answer).toContain("cần thêm 55.000đ");
    expect(result.answer).toContain("Bảo hành 30 ngày");
    expect(result.needsClarification).toBe(true);
  });
  it.each(["bh dài hơn k", "loại nào bảo hành lâu hơn", "dài hơn nữa không"]) ("finds warranty alternatives in conversational wording: %s", (question) => {
    const result = talk("AI học tập 150k", "có bảo hành dài hơn k", question)[2];
    expect(result.recommendations[0].productId).toBe("gptapbh1d");
    expect(result.answer).toContain("160.000đ");
  });
  it("does not promise an unavailable minimum warranty or confuse it with subscription duration", () => {
    const result = talk("ChatGPT 200k", "cần bảo hành ít nhất 3 tháng")[1];
    expect(result.intent.durationMonths).toBeNull();
    expect(result.recommendations).toHaveLength(0);
    expect(result.answer).toContain("bảo hành tối thiểu");
  });
  it("remembers minimum warranty when the customer changes budget", () => {
    const result = talk("AI học tập 150k", "bảo hành tối thiểu 30 ngày", "Vậy ngân sách 200k");
    expect(result[1].recommendations).toHaveLength(0);
    expect(result[2].recommendations.map((p) => p.productId)).toEqual(["gptapbh30d_ggpay"]);
    expect(result[2].intent.durationMonths).toBeNull();
  });
  it("never offers an out-of-stock warranty upgrade", () => {
    const modified: Product[] = products.map((p) => p.id === "gptapbh30d_ggpay" ? {...p, stock: 0, availability: "out_of_stock"} : p);
    const result = advise({question: "AI học tập 150k, có bảo hành dài hơn không"}, modified);
    expect(result.answer).not.toContain("160.000đ");
    expect(result.recommendations.every((p) => p.productId !== "gptapbh30d_ggpay")).toBe(true);
  });
  it.each(["gói nào hỗ trợ tốt hơn", "cái nào yên tâm hơn", "bảo hành nhiều hơn không"]) ("treats support-quality wording as a warranty search: %s", (question) => {
    const result = talk("AI học tập 150k", "đang dùng gói cơ bản", question)[2];
    expect(result.recommendations[0].productId).toBe("gptapbh1d");
  });
  it("does not interpret agreement with an unrelated question as a budget increase", () => {
    expect(budgetOfferReply("Được", "Bạn muốn xem điều kiện bảo hành không?", products)).toBeNull();
    expect(budgetOfferReply("Được", "Bạn muốn nâng ngân sách lên 999.000đ không?", products)).toBeNull();
  });
  it("keeps a reliability answer focused and does not ask the preference again", () => {
    const result = talk("mình muốn AI hỗ trợ ôn thi", "160k", "mình ưu tiên bảo hành, sự ổn định trong quá trình dùng")[2];
    expect(result.recommendations.map((item) => item.productId)).toEqual(["gptapbh30d_ggpay", "gptapbh1d"]);
    expect(result.answer).not.toContain("Link Google AI");
    expect(result.answer).not.toContain("Bạn ưu tiên chi ít");
    expect(result.answer.split("\n\n").length).toBeLessThanOrEqual(5);
    expect(result.answer).toContain("55.000đ");
    expect(result.answer).toContain("không có nghĩa tài khoản sẽ không gặp lỗi");
    expect(result.answer.length).toBeLessThan(1000);
    expect(result.advicePlan?.question).toBe("");
    expect(Object.values(result.advicePlan?.facts || {}).join(" ")).not.toContain("Link Google");
  });
  it("chooses warranty before the one-card display limit", () => {
    const result = advise({question: "AI học tập 160k, ưu tiên bảo hành ổn định"}, products, {...DEFAULT_ADVISOR_SETTINGS, maxRecommendations: 1});
    expect(result.recommendations.map((p) => p.productId)).toEqual(["gptapbh30d_ggpay"]);
  });
  it("still compares both brands when explicitly requested after choosing a preference", () => {
    const result = talk("AI học tập 160k", "Ưu tiên bảo hành", "So sánh ChatGPT với Gemini")[2];
    expect(result.recommendations.some((p) => p.productId === "sale_link18mgemini")).toBe(true);
    expect(result.recommendations.some((p) => p.productId.startsWith("gpt"))).toBe(true);
  });
  it.each(["Thêm 55k được gì?", "AI có mạnh hơn không?", "Có đáng thêm tiền không?"]) ("explains the upgrade without treating a question as spending consent: %s", (question) => {
    const result = talk("AI học tập 150k", "có bảo hành dài hơn k", question)[2];
    expect(result.intent.budgetMax).toBe(150_000);
    expect(result.answer).toContain("55.000đ");
    expect(result.answer).toContain("không có căn cứ để nói AI mạnh hơn");
    expect(result.recommendations.every((p) => p.price <= 150_000)).toBe(true);
  });
  it("resolves the second option and stops offering the other one", () => {
    const results = talk("ChatGPT dưới 200k", "Mình chọn cái thứ hai");
    expect(results[1].recommendations.map((r) => r.productId)).toEqual([results[0].recommendations[1].productId]);
  });
  it("treats a quoted package price as a reference, not a new spending limit", () => {
    const result = talk("ChatGPT tối đa 200k", "Gói 105k bảo hành sao?")[1];
    expect(result.intent.budgetMax).toBe(200_000);
    expect(result.answer).toContain("1 ngày");
  });
  it("understands a short preference answer", () => {
    const result = talk("ChatGPT dưới 200k", "Bảo hành nhé")[1];
    expect(result.recommendations[0].productId).toBe("gptapbh30d_ggpay");
    expect(result.needsClarification).toBe(false);
  });
  it("keeps the cheapest option when customer says saving, without looking for an even cheaper nonexistent plan", () => {
    const result = talk("ChatGPT dưới 200k", "Tiết kiệm thôi")[1];
    expect(result.recommendations.map((r) => r.productId)).toEqual(["gptapbh1d"]);
  });
  it("distinguishes monthly spending from upfront subscription price", () => {
    const result = talk("YouTube ngân sách 50k mỗi tháng")[0];
    expect(result.answer).toContain("tổng tiền cho cả gói");
    expect(result.intent.budgetMax).toBeNull();
    expect(result.recommendations).toHaveLength(0);
  });
  it("does not confuse a one-month subscription with monthly installments", () => {
    const result = talk("CapCut ngân sách 100k dùng 1 tháng")[0];
    expect(result.recommendations[0].productId).toBe("capcutpro1mcanhan");
    expect(result.intent.budgetMax).toBe(100_000);
  });
  it("switches from selling to support after a purchase problem", () => {
    const result = talk("Mình đã mua ChatGPT rồi nhưng không đăng nhập được")[0];
    expect(result.answer).toContain("hỗ trợ đơn đã mua");
    expect(result.answer).toContain("mã đơn");
    expect(result.recommendations).toHaveLength(0);
    expect(result.answer).not.toContain("mua gói");
    expect(result.answer).not.toContain("Bảo hành 1 ngày");
  });
  it("keeps a short error follow-up in support mode", () => {
    const result = talk("Mình đã mua ChatGPT nhưng không vào được", "Vẫn lỗi, liên hệ ở đâu?")[1];
    expect(result.recommendations).toHaveLength(0);
    expect(result.answer).toContain("hỗ trợ đơn đã mua");
    expect(result.answer).toContain("mã đơn");
  });
  it("lets a hesitant customer pause without repeating a sales pitch", () => {
    const result = talk("ChatGPT 200k", "Để mình suy nghĩ đã")[1];
    expect(result.recommendations).toHaveLength(0);
    expect(result.needsClarification).toBe(false);
  });
  it("handles an out-of-range ordinal by asking instead of choosing another package", () => {
    const result = talk("ChatGPT dưới 200k", "Lấy cái thứ ba")[1];
    expect(result.recommendations).toHaveLength(0);
  });
});
