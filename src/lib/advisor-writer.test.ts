import {describe, expect, it} from "vitest";
import {validateWrittenAdvice} from "./advisor-writer";
import type {AdvicePlan} from "./advisor-selling";

const plan: AdvicePlan = {stage: "upgrade", priority: "reliability", facts: {primary: "Gói cơ bản 105.000đ.", upgrade: "Thêm 55.000đ để có bảo hành 30 ngày.", condition0: "Không tự đổi mật khẩu."}, requiredFacts: ["primary", "upgrade", "condition0"], question: "Bạn ưu tiên yên tâm hay tiết kiệm hơn?"};

describe("AI answer writer guard", () => {
  it("renders only approved placeholders", () => {
    expect(validateWrittenAdvice({message: "Mình nghiêng về {{primary}} vì {{upgrade}} {{condition0}}", question: "Bạn ưu tiên yên tâm hay tiết kiệm hơn?"}, plan)).toContain("Thêm 55.000đ");
  });
  it("appends the confirmed pending question even when the model returns an empty question", () => {
    const result = validateWrittenAdvice({message: "{{primary}} {{upgrade}} {{condition0}}", question: ""}, plan);
    expect(result).toContain(plan.question);
    expect(result?.match(/\?/g)).toHaveLength(1);
  });
  it("rejects an omitted grounded fact", () => expect(validateWrittenAdvice({message: "Mình nghiêng về {{primary}}", question: plan.question}, plan)).toBeNull());
  it("rejects unknown placeholders", () => expect(validateWrittenAdvice({message: "{{primary}} {{upgrade}} {{condition0}} {{madeUp}}", question: plan.question}, plan)).toBeNull());
  it("rejects model-invented prices and promises", () => expect(validateWrittenAdvice({message: "Mình cam kết gói này mạnh hơn và chỉ 99k {{primary}} {{upgrade}} {{condition0}}", question: plan.question}, plan)).toBeNull());
  it("rejects a question when the backend requested no follow-up", () => expect(validateWrittenAdvice({message: "{{primary}} {{upgrade}} {{condition0}}", question: "Mua không?"}, {...plan, question: ""})).toBeNull());
  it("rejects model attempts to act as checkout", () => expect(validateWrittenAdvice({message: "{{primary}} {{upgrade}} {{condition0}}", question: "Mình đã thanh toán rồi?"}, plan)).toBeNull());
});
