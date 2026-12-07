import {beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({chat: vi.fn(), mode: {aiBackendMode: "router"}}));
vi.mock("./ai-router", () => ({routerChat: dependencies.chat}));
vi.mock("./ai-service-runtime", () => dependencies.mode);
import {researchProduct, chooseShopExamples} from "./product-research";
import {parseNewProduct} from "./product-input";
const product = parseNewProduct({name: "Canva Pro", category: "canva", price: 50000, stock: 3, availability: "available", duration: "30 ngày", warranty: "Không bảo hành"}, "new");
beforeEach(() => { dependencies.chat.mockReset(); dependencies.mode.aiBackendMode = "router"; });
describe("9router web product research", () => {
  it("uses native web search and accepts only citation metadata", async () => {
    dependencies.chat.mockResolvedValue({content: "Features from the official source. https://invented.example", webSearchPerformed: true, webSources: [{url: "https://www.canva.com/pro/", title: "Canva Pro"}, {url: "javascript:alert(1)", title: "fake"}]});
    const result = await researchProduct(product, []);
    expect(dependencies.chat.mock.calls[0][1]).toMatchObject({webSearch: true});
    expect(result.sources).toHaveLength(1);
    expect(result.sources[0]).toMatchObject({url: "https://www.canva.com/pro/", kind: "router_search"});
    const prompt = JSON.parse(dependencies.chat.mock.calls[0][0][1].content);
    expect(prompt).not.toHaveProperty("price");
    expect(prompt).not.toHaveProperty("warranty");
  });
  it.each([
    {webSearchPerformed: false, webSources: [{url: "https://example.com", title: "Fake"}]},
    {webSearchPerformed: true, webSources: []},
  ])("does not claim research happened without verified tool output: %j", async (result) => {
    dependencies.chat.mockResolvedValue({content: "A claimed web search result", ...result});
    const response = await researchProduct(product, []);
    expect(response.sources).toEqual([]);
    expect(response.warnings).not.toEqual([]);
  });
  it("preserves offline mode without calling the router", async () => {
    dependencies.mode.aiBackendMode = "mock";
    expect((await researchProduct(product, [])).sources).toEqual([]);
    expect(dependencies.chat).not.toHaveBeenCalled();
  });
  it("reports router failure without fabricated sources", async () => {
    dependencies.chat.mockRejectedValue(new Error("offline"));
    const response = await researchProduct(product, []);
    expect(response.sources).toEqual([]);
    expect(response.warnings.length).toBeGreaterThan(0);
  });
  it("selects similar catalog descriptions for style only", () => {
    const examples = chooseShopExamples(product, [{...product, id: "unrelated", name: "Other", category: "other"}, {...product, id: "similar", warranty: "99 năm"}]);
    expect(examples[0].id).toBe("similar");
    expect(examples[0]).not.toHaveProperty("price");
    expect(examples[0]).not.toHaveProperty("warranty");
  });
});
