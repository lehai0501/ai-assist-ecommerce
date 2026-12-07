import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({chat: vi.fn(), mode: {aiBackendMode: "router"}}));
vi.mock("./ai-router", () => ({routerChat: dependencies.chat}));
vi.mock("./ai-service-runtime", () => dependencies.mode);
import {researchProduct, chooseShopExamples} from "./product-research";
import {parseNewProduct} from "./product-input";
let product: ReturnType<typeof parseNewProduct>;
let sequence = 0;
beforeEach(() => {
  product = parseNewProduct({name: `Canva Pro ${++sequence}`, category: "canva", price: 50000, stock: 3, availability: "available", duration: "30 ngày", warranty: "Không bảo hành"}, "new");
  dependencies.chat.mockReset(); dependencies.mode.aiBackendMode = "router";
});
afterEach(() => vi.useRealTimers());
describe("9router web product research", () => {
  it("keeps researching from the name beyond old deadlines without seller feature input", async () => {
    vi.useFakeTimers();
    let finish!: (response: unknown) => void;
    dependencies.chat.mockImplementation(() => new Promise((resolve) => {finish = resolve;}));
    const resolved = vi.fn();
    const pending = researchProduct({...product, description: ""}, []).then(resolved);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(resolved).not.toHaveBeenCalled();
    expect(dependencies.chat.mock.calls[0][1]).toMatchObject({timeoutMs: null});
    expect(dependencies.chat.mock.calls[0][1].signal).toBeUndefined();
    expect(JSON.parse(dependencies.chat.mock.calls[0][0][1].content).name).toBe(product.name);
    finish({content: "Verified official features", webSearchPerformed: true, webSources: [{url: "https://www.canva.com/pro/", title: "Canva"}]});
    await pending;
    expect(resolved).toHaveBeenCalledWith(expect.objectContaining({sources: [expect.objectContaining({title: "Canva"})]}));
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("keeps separately cited plan evidence attached to its own source", async () => {
    dependencies.chat.mockResolvedValue({content: "Pro benefits: Agent. (https://cursor.com/pricing)\nLegacy limits differ. (https://cursor.com/legacy)", webSearchPerformed: true, webSources: [{url: "https://cursor.com/pricing", title: "Pro"}, {url: "https://cursor.com/legacy", title: "Legacy"}]});
    const result = await researchProduct(product, []);
    expect(result.sources[0].text).toContain("Pro benefits");
    expect(result.sources[0].text).not.toContain("Legacy");
    expect(result.sources[1].text).not.toContain("Pro benefits");
  });
  it("uses native web search and accepts only citation metadata", async () => {
    dependencies.chat.mockResolvedValue({content: "Features from the official source. https://invented.example", webSearchPerformed: true, webSources: [{url: "https://www.canva.com/pro/", title: "Canva Pro"}, {url: "javascript:alert(1)", title: "fake"}]});
    const result = await researchProduct(product, []);
    expect(dependencies.chat.mock.calls[0][1]).toMatchObject({webSearch: true, webSearchMaxCalls: 3, webSearchContextSize: "medium", timeoutMs: null, reasoningEffort: "medium"});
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
    await expect(researchProduct(product, [])).rejects.toThrow("chưa tạo bản nháp");
  });
  it("preserves offline mode without calling the router", async () => {
    dependencies.mode.aiBackendMode = "mock";
    expect((await researchProduct(product, [])).sources).toEqual([]);
    expect(dependencies.chat).not.toHaveBeenCalled();
  });
  it("reports router failure without fabricated sources", async () => {
    dependencies.chat.mockRejectedValue(new Error("offline"));
    await expect(researchProduct(product, [])).rejects.toThrow("chưa tạo bản nháp");
  });
  it.each([
    [new Error("AI_ROUTER_UNAVAILABLE", {cause: new DOMException("Timed out", "TimeoutError")}), "ngắt kết nối"],
    [new Error("AI_WEB_SEARCH_REQUIRES_RESPONSES"), "Chat Completions"],
    [new Error("WEB_SEARCH_NOT_PERFORMED"), "không xác nhận đã chạy"],
    [new Error("WEB_SEARCH_SOURCES_MISSING"), "không trả về URL"],
    [new Error("AI_ROUTER_AUTH_FAILED"), "từ chối xác thực"],
  ])("reports the actual research failure without leaking provider details", async (error, expected) => {
    dependencies.chat.mockRejectedValue(error);
    await expect(researchProduct(product, [])).rejects.toThrow(expected);
  });
  it("selects similar catalog descriptions for style only", () => {
    const examples = chooseShopExamples(product, [{...product, id: "unrelated", name: "Other", category: "other"}, {...product, id: "similar", warranty: "99 năm"}]);
    expect(examples[0].id).toBe("similar");
    expect(examples[0]).not.toHaveProperty("price");
    expect(examples[0]).not.toHaveProperty("warranty");
  });
  it("reuses research across edits, deduplicates concurrent searches and isolates warnings", async () => {
    dependencies.chat.mockResolvedValue({content: "Verified official features", webSearchPerformed: true, webSources: [{url: "https://www.canva.com/pro/", title: "Canva"}]});
    const [first, second] = await Promise.all([researchProduct(product, []), researchProduct({...product, price: 90000, description: "new notes"}, [])]);
    first.warnings.push("Draft-only warning");
    first.sources[0].text = "Changed";
    const sample = {...product, id: "sample", description: "Current shop style"};
    const third = await researchProduct({...product, warranty: "30 ngày"}, [sample]);
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
    expect(second.warnings).toEqual([]);
    expect(third.sources[0].text).toBe("Verified official features");
    expect(third.examples[0].description).toBe("Current shop style");
  });
  it("searches again when the name/category changes or evidence expires", async () => {
    vi.useFakeTimers();
    dependencies.chat.mockResolvedValue({content: "Verified official features", webSearchPerformed: true, webSources: [{url: "https://www.canva.com/pro/", title: "Canva"}]});
    await researchProduct(product, []);
    await researchProduct({...product, name: `${product.name} Team`}, []);
    await researchProduct({...product, category: "other"}, []);
    await vi.advanceTimersByTimeAsync(10 * 60_000 + 1);
    await researchProduct(product, []);
    expect(dependencies.chat).toHaveBeenCalledTimes(4);
  });
  it("briefly caches failures and retries after the cooldown", async () => {
    vi.useFakeTimers();
    dependencies.chat.mockRejectedValue(new Error("offline"));
    await expect(researchProduct(product, [])).rejects.toThrow("chưa tạo bản nháp");
    await expect(researchProduct(product, [])).rejects.toThrow("chưa tạo bản nháp");
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30_001);
    await expect(researchProduct(product, [])).rejects.toThrow("chưa tạo bản nháp");
    expect(dependencies.chat).toHaveBeenCalledTimes(2);
  });
  it("researches the confirmed seat and invalidates evidence when the seller changes it", async () => {
    dependencies.chat.mockResolvedValue({content: "Verified seat features", webSearchPerformed: true, webSources: [{url: "https://example.com/features", title: "Features"}]});
    const report = vi.fn();
    await researchProduct({...product, description: "Seat Standard"}, [], report);
    expect(JSON.parse(dependencies.chat.mock.calls[0][0][1].content).confirmedSeat).toBe("Standard");
    expect(report.mock.calls[0][0].message).toContain("seat Standard");
    await researchProduct({...product, description: "Seat Standard. Giao qua email"}, [], report);
    expect(report.mock.calls[1][0].message).toContain("dùng lại");
    await researchProduct({...product, description: "Seat Premium"}, []);
    expect(dependencies.chat).toHaveBeenCalledTimes(2);
  });
});
