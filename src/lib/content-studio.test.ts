import {describe, expect, it} from "vitest";

import {createContentDraft, validateGeneratedDraftFacts} from "./content-studio";
import type {Product} from "./types";

const product: Product = {
  id: "capcut",
  name: "CapCut Pro 1 tháng",
  description: "Công cụ dựng video ngắn.",
  details: "Dùng cho TikTok và Reels.",
  category: "capcut",
  price: 50_000,
  currency: "VND",
  availability: "available",
  stock: 8,
  stockKnown: true,
  duration: "30 ngày",
  warranty: "Bảo hành 30 ngày",
  policy: "Không chia sẻ tài khoản.",
};

describe("Content Studio locked facts", () => {
  it("accepts thousands separators in real inventory without mistaking devices for stock", () => {
    for (const stock of ["1245", "1.245", "1,245"]) {
      expect(validateGeneratedDraftFacts({...product, stock: 1245}, {details: `Tồn kho: ${stock} slot. Còn 2 thiết bị đang dùng.`}).passed).toBe(true);
    }
    expect(validateGeneratedDraftFacts({...product, stock: 1245}, {details: "Còn 1.246 slot."}).changedKeys).toContain("stock");
  });
  it("keeps catalog facts and accepts a grounded draft", () => {
    const result = createContentDraft(product, {channel: "facebook", tone: "tre-trung", length: "ngan", keywords: "TikTok, creator"});
    expect(result.lockedFacts).toEqual({name: product.name, price: product.price, duration: product.duration, warranty: product.warranty, availability: "Còn hàng", stock: product.stock});
    expect(result.validation.passed).toBe(true);
  });

  it("blocks altered price and stock in generated text", () => {
    const validation = validateGeneratedDraftFacts(product, {
      title: product.name,
      marketingContent: "Giá 99.000đ. Tồn kho: 999 sản phẩm.",
    });
    expect(validation.passed).toBe(false);
    expect(validation.changedKeys).toEqual(expect.arrayContaining(["price", "stock"]));
  });

  it("blocks incorrect raw facts before approval", () => {
    const result = createContentDraft(product, {channel: "website", tone: "than-thien", length: "trung-binh", keywords: "video", raw: "Giá: 1 triệu"});
    expect(result.validation.passed).toBe(false);
    expect(result.validation.changedKeys).toContain("price");
  });
  it("checks storefront labels and unsupported lifetime warranty promises", () => {
    expect(validateGeneratedDraftFacts(product, {details: "Giá bán: 1đ. Thời hạn sử dụng: 99 năm. Bảo hành trọn đời."}).changedKeys)
      .toEqual(expect.arrayContaining(["price", "duration", "warranty"]));
  });
});
