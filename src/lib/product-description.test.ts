import {beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({chat: vi.fn()}));
vi.mock("./ai-router", async () => ({routerChat: dependencies.chat, ...await import("./ai-router-parse")}));
vi.mock("./ai-service-runtime", () => ({aiBackendMode: "router"}));
import {generateProductDescription, validateCitations} from "./product-description";
import {parseNewProduct} from "./product-input";
import type {ProductResearch} from "./product-research-types";

const product = parseNewProduct({name: "Canva Pro", category: "canva", price: 50000, stock: 3, availability: "available", duration: "30 ngày", warranty: "Không bảo hành"}, "new");
const quote = "Create presentations and social media designs.";
const research: ProductResearch = {sources: [{id: "source_1", title: "Canva", url: "https://www.canva.com/", text: quote, retrievedAt: "2026-12-07"}], examples: [], warnings: []};
const options = {channel: "website", tone: "than-thien", length: "ngan", keywords: "thiết kế"} as const;
beforeEach(() => dependencies.chat.mockReset());
describe("grounded product description", () => {
  it("asks for facts when both web sources and seller notes are absent", async () => {
    const result = await generateProductDescription(product, {...research, sources: []}, options);
    expect(result).toHaveProperty("questions");
    expect(dependencies.chat).not.toHaveBeenCalled();
  });
  it("passes web evidence and shop examples while preserving seller facts", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({needsClarification: false, shortDescription: "Thiết kế bài đăng.", details: "Tạo bài thuyết trình và thiết kế mạng xã hội.", citations: [{sourceId: "source_1", quote}]})});
    const result = await generateProductDescription(product, research, options);
    expect(result).toMatchObject({provider: "router", citations: [{sourceId: "source_1", quote}]});
    const sent = JSON.parse(dependencies.chat.mock.calls[0][0][1].content);
    expect(sent.sellerProduct.warranty).toBe("Không bảo hành");
    expect(sent.sources).toEqual(research.sources);
    expect(sent).toHaveProperty("shopExamples");
  });
  it("returns model clarification instead of generating a speculative product", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({needsClarification: true, questions: ["Gói dành cho cá nhân hay nhóm?"]})});
    expect(await generateProductDescription(product, research, options)).toEqual({questions: ["Gói dành cho cá nhân hay nhóm?"]});
  });
  it("rejects invented citations and requires a verifiable source quote", async () => {
    expect(validateCitations([{sourceId: "fake", quote}, {sourceId: "source_1", quote: "Invented feature not in source"}], research)).toEqual([]);
    dependencies.chat.mockResolvedValue({content: JSON.stringify({shortDescription: "Mô tả", details: "Nội dung", citations: [{sourceId: "fake", quote}]})});
    expect(await generateProductDescription(product, research, options)).toHaveProperty("questions");
  });
});
