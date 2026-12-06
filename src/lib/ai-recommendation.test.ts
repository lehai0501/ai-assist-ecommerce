import {describe, expect, it} from "vitest";

import {recommendFromCatalog} from "./ai-recommendation";
import {DEFAULT_ADVISOR_SETTINGS, type AdvisorSettings} from "./advisor-types";
import type {Product} from "./types";

function product(id: string, price: number, stock = 10, overrides: Partial<Product> = {}): Product {
  return {
    id,
    name: `ChatGPT ${id}`,
    description: "Trợ lý AI viết nội dung",
    category: "chatgpt",
    price,
    currency: "VND",
    availability: "available",
    stock,
    stockKnown: true,
    duration: "1 tháng",
    warranty: "Bảo hành 1 ngày",
    ...overrides,
  };
}

function settings(overrides: Partial<AdvisorSettings>): AdvisorSettings {
  return {...DEFAULT_ADVISOR_SETTINGS, ...overrides};
}

describe("AI advisor ranking", () => {
  it("does not assume a more expensive product is more profitable", () => {
    const result = recommendFromCatalog(
      [product("base", 100_000), product("expensive", 150_000)],
      "cần ChatGPT dưới 200k",
      settings({strategy: "profit"}),
      {base: {cost: 20_000, fees: 0}, expensive: {cost: 120_000, fees: 5_000}},
    );
    expect(result.recommendations[0].product.id).toBe("base");
    expect(result.usedProfitData).toBe(true);
  });

  it("can prioritize a profitable upgrade while preserving the base comparison", () => {
    const result = recommendFromCatalog(
      [product("base", 100_000), product("upgrade", 150_000, 20, {warranty: "Bảo hành 30 ngày"})],
      "cần ChatGPT dưới 200k",
      settings({strategy: "profit"}),
      {base: {cost: 80_000, fees: 5_000}, upgrade: {cost: 40_000, fees: 5_000}},
    );
    expect(result.recommendations[0].product.id).toBe("upgrade");
    expect(result.recommendations.some((item) => item.product.id === "base")).toBe(true);
    expect(result.recommendations[0].priceDifference).toBe(50_000);
    expect(result.recommendations[0].addedBenefits).toContain("bảo hành 30 ngày");
  });

  it("always removes out-of-stock and over-budget products", () => {
    const result = recommendFromCatalog(
      [
        product("valid", 100_000),
        product("sold-out", 90_000, 0, {availability: "out_of_stock"}),
        product("over-budget", 250_000),
      ],
      "cần ChatGPT dưới 200k",
      settings({strategy: "profit", maxUpsellPercent: 100}),
      {valid: {cost: 90_000, fees: 0}, "sold-out": {cost: 1_000, fees: 0}, "over-budget": {cost: 1_000, fees: 0}},
    );
    expect(result.recommendations.map((item) => item.product.id)).toEqual(["valid"]);
  });

  it("falls back to customer fit when any compared product lacks cost data", () => {
    const result = recommendFromCatalog(
      [product("base", 100_000), product("unknown-cost", 150_000)],
      "cần ChatGPT dưới 200k",
      settings({strategy: "profit"}),
      {base: {cost: 95_000, fees: 0}},
    );
    expect(result.usedProfitData).toBe(false);
    expect(result.recommendations[0].product.id).toBe("base");
  });

  it("can prefer healthier inventory without recommending unknown stock", () => {
    const result = recommendFromCatalog(
      [product("low", 100_000, 1), product("healthy", 100_000, 50), product("unknown", 100_000, 0, {stockKnown: false})],
      "cần ChatGPT",
      settings({strategy: "customer_fit", stockPreference: "high_stock", requireKnownStock: true}),
    );
    expect(result.recommendations[0].product.id).toBe("healthy");
    expect(result.recommendations.some((item) => item.product.id === "unknown")).toBe(false);
  });

  it("treats a generic AI request as an AI product request", () => {
    const result = recommendFromCatalog(
      [product("chatgpt", 105_000), product("gemini", 160_000, 10, {name: "Gemini Advanced", category: "gemini", description: "Trợ lý AI"})],
      "cần gói AI dưới 200k dùng 1 tháng",
      settings({strategy: "customer_fit"}),
    );
    expect(result.recommendations[0].product.id).toBe("chatgpt");
  });

  it("does not fall back to unrelated products for a specific unmatched brand", () => {
    const result = recommendFromCatalog(
      [product("chatgpt", 105_000)],
      "có Adobe Photoshop không",
      settings({strategy: "customer_fit"}),
    );
    expect(result.recommendations).toHaveLength(0);
  });

  it("never recommends the seeded demo checkout item", () => {
    const result = recommendFromCatalog(
      [{...product("demo", 1_000), name: "Sản phẩm Demo", category: "Demo"}, product("chatgpt", 105_000)],
      "mình cần máy pha cà phê espresso",
      settings({strategy: "customer_fit"}),
    );
    expect(result.recommendations).toHaveLength(0);
  });

  it("can list all matching packages for a broad brand question", () => {
    const result = recommendFromCatalog(
      [product("gemini", 45_000, 10, {name: "Google AI Pro", category: "gemini"}), product("youtube", 400_000, 10, {name: "YouTube Premium", category: "youtube"})],
      "google có những gói nào gemini youtube",
      settings({strategy: "customer_fit"}),
      {},
      {includeAllCandidates: true},
    );
    expect(result.recommendations.map((item) => item.product.id)).toEqual(["gemini", "youtube"]);
  });

  it("filters products by the requested duration before ranking", () => {
    const result = recommendFromCatalog(
      [product("one-month", 100_000, 10, {duration: "30 ngày"}), product("one-year", 100_000, 10, {duration: "12 tháng"})],
      "cần ChatGPT dùng 1 năm",
      settings({strategy: "customer_fit"}),
    );
    expect(result.recommendations.map((item) => item.product.id)).toEqual(["one-year"]);
  });
});



