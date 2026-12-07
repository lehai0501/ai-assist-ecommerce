import {describe, expect, it} from "vitest";
import snapshot from "../../public/demo-assets/products.json";
import {buyingProfile, buyingReason, nextBuyingQuestion, productCaution, upgradeValue} from "./advisor-selling";
import type {Product} from "./types";

const products = snapshot.products as Product[];
const byId = (id: string) => products.find((product) => product.id === id)!;

describe("sales consultation policy", () => {
  it("explains warranty upsell as a concrete tradeoff", () => {
    const value = upgradeValue(byId("gptapbh1d"), byId("gptapbh30d_ggpay"));
    expect(value?.difference).toBe(55_000);
    expect(value?.explanation).toContain("bảo hành 30 ngày");
    expect(value?.explanation).toContain("30 ngày");
    expect(value?.tradeoff).toContain("không có căn cứ");
  });
  it("explains a long-term upsell with the minimum term", () => {
    const value = upgradeValue(byId("capcutpro1mcanhan"), byId("capcut_6m_bhf"));
    expect(value?.explanation).toMatch(/6-7 tháng|6 tháng/);
    expect(value?.explanation).toContain("trả trước");
    expect(value?.explanation).toContain("tháng");
  });
  it("does not call a different category an upgrade", () => expect(upgradeValue(byId("cookienetflix"), byId("ytb_3m_bhf"))).toBeNull());
  it("captures saving and refusal preferences", () => {
    expect(buyingProfile(["Mình cần AI", "đắt quá, không nâng gói nữa"])).toMatchObject({priority: "saving", declinedUpgrade: true, objection: "price"});
  });
  it("captures reliability and setup objections", () => {
    expect(buyingProfile(["Mình dùng công việc hàng ngày, muốn yên tâm"])).toMatchObject({priority: "reliability"});
    expect(buyingProfile(["Mình ngại kích hoạt"])).toMatchObject({objection: "setup"});
  });
  it("gives a product-specific reason instead of generic superlatives", () => {
    expect(buyingReason(byId("canvaprobhf"), buyingProfile(["cần thiết kế"]))).toContain("Team");
    expect(buyingReason(byId("tool_sourcebotbandau"), buyingProfile(["cần bán hàng"]))).toContain("kỹ thuật");
  });
  it("asks a useful next question only when a choice remains", () => {
    expect(nextBuyingQuestion([byId("gptapbh1d"), byId("gptapbh30d_ggpay")], buyingProfile(["cần AI"]), null, null)).toMatch(/thử|thường xuyên/);
    expect(nextBuyingQuestion([byId("gptapbh1d")], buyingProfile(["đắt quá"]), 105_000, 1)).toBe("");
  });
  it("returns the policy caveat without inventing a warranty", () => expect(productCaution(byId("linkedin_car3m"))).toMatch(/không bảo hành|điều kiện/));
});
