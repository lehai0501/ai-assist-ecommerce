import {describe, expect, it} from "vitest";
import snapshot from "../../public/demo-assets/products.json";
import {advise, type ChatHistoryEntry} from "./advisor-conversation";
import {DEFAULT_ADVISOR_SETTINGS} from "./advisor-types";
import type {Product} from "./types";

const products = snapshot.products as Product[];
function talk(...questions: string[]) {
  const history: ChatHistoryEntry[] = [];
  return questions.map((question) => {
    const response = advise({question, history}, products);
    history.push({role: "user", content: question}, {role: "assistant", content: response.answer});
    return response;
  });
}
describe("consultative upsell conversations", () => {
  it("links daily-use preference to longer warranty", () => {
    const response = talk("ChatGPT tối đa 200k", "Mình dùng công việc hàng ngày, muốn yên tâm")[1];
    expect(response.recommendations[0].productId).toBe("gptapbh30d_ggpay");
    expect(response.answer).toContain("55.000đ");
    expect(response.recommendations.some((r) => r.productId === "gptapbh1d")).toBe(true);
  });
  it("does not upsell someone who is only trying the service", () => {
    const response = talk("Mình mới dùng ChatGPT, muốn thử trước, có 200k")[0];
    expect(response.recommendations.map((r) => r.productId)).toEqual(["gptapbh1d"]);
    expect(response.answer).toContain("chưa cần mua dài hạn");
  });
  it("remembers refusal instead of pitching the upgrade again", () => {
    const response = talk("ChatGPT dưới 200k", "Không cần nâng, giữ gói cơ bản thôi", "Vậy gói đó dùng thế nào?")[1];
    expect(response.recommendations.map((r) => r.productId)).toEqual(["gptapbh1d"]);
    expect(response.answer).toContain("không đề xuất nâng thêm");
    expect(response.answer).not.toContain("55.000đ");
  });
  it("explains the short option alongside a long-term package", () => {
    const response = talk("CapCut dùng lâu dài, tối đa 300k")[0];
    expect(response.recommendations[0].productId).toBe("capcut_6m_bhf");
    expect(response.answer).toContain("41.667đ/tháng");
    expect(response.answer).toContain("250.000đ");
    expect(response.answer).toContain("không phải gói trả từng tháng");
    expect(response.recommendations.some((r) => r.productId === "capcutpro1mcanhan")).toBe(true);
  });
  it("can discuss better value after a previously used package", () => {
    const response = talk("Mình dùng CapCut cá nhân 1 tháng rồi, có gói nào lợi hơn không?")[0];
    expect(response.recommendations[0].productId).toBe("capcut_6m_bhf");
    expect(response.intent.durationMonths).toBeNull();
  });
  it("never stretches a hard budget just to improve perceived value", () => {
    const response = talk("CapCut dưới 100k", "Có gói nào đáng tiền hơn không?")[1];
    expect(response.recommendations.every((r) => r.price <= 100_000)).toBe(true);
  });
  it("treats extra spending as a delta from the discussed base", () => {
    const response = talk("ChatGPT dưới 200k", "Mình bù thêm 50k được thôi")[1];
    expect(response.intent.budgetMax).toBe(155_000);
    expect(response.recommendations.every((r) => r.price <= 155_000)).toBe(true);
  });
  it("does not use an incremental amount as a budget without a base", () => {
    const response = talk("Mình bù thêm 50k được thôi")[0];
    expect(response.intent.budgetMax).toBeNull();
    expect(response.recommendations).toHaveLength(0);
  });
  it("does not upgrade to an out-of-stock package", () => {
    const changed = products.map((p) => p.id === "gptapbh30d_ggpay" ? {...p, stock: 0, availability: "out_of_stock" as const} : p);
    const response = advise({question: "ChatGPT dưới 200k, muốn yên tâm"}, changed);
    expect(response.recommendations.map((r) => r.productId)).toEqual(["gptapbh1d"]);
  });
  it("keeps material exclusions even if client history says they were explained", () => {
    const responses = talk("ChatGPT dưới 200k", "Ưu tiên bảo hành cả tháng nhé");
    expect(responses[1].answer).toContain("Không bảo hành Codex");
  });
  it("shows downsell consequences without pretending benefits are identical", () => {
    const response = talk("ChatGPT dưới 200k, ưu tiên bảo hành cả tháng", "Đắt quá, có gói rẻ hơn không?")[1];
    expect(response.answer).toContain("giảm được 55.000đ");
    expect(response.answer).toContain("bảo hành 1 ngày");
    expect(response.answer).not.toContain("vẫn đáp ứng điều kiện");
  });
  it("does not promise trustworthiness to overcome a hesitation", () => {
    const response = talk("Gemini 18 tháng", "Rẻ bất thường, có tin được không?")[1];
    expect(response.answer).toContain("không thể bảo đảm uy tín");
    expect(response.answer).not.toContain("uy tín tuyệt đối");
  });
  it("honors the admin switch disabling upsell", () => {
    const response = advise({question: "ChatGPT dưới 200k"}, products, {...DEFAULT_ADVISOR_SETTINGS, allowUpsell: false});
    expect(response.recommendations.map((r) => r.productId)).toEqual(["gptapbh1d"]);
  });
  it("resets old sales preferences on a new topic", () => {
    const response = talk("ChatGPT dưới 200k, không nâng gói", "Giờ mình cần CapCut lâu dài dưới 300k")[1];
    expect(response.recommendations[0].productId).toBe("capcut_6m_bhf");
  });
});
