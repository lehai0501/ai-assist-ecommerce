import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({chat: vi.fn(), mode: {aiBackendMode: "router"}}));
vi.mock("./ai-router", async () => ({routerChat: dependencies.chat, ...await import("./ai-router-parse")}));
vi.mock("./ai-service-runtime", () => dependencies.mode);
import {generateProductDescription, validateCitations} from "./product-description";
import {parseNewProduct} from "./product-input";
import type {ProductResearch} from "./product-research-types";

const product = parseNewProduct({name: "Canva Pro", category: "canva", price: 50000, stock: 3, availability: "available", duration: "30 ngày", warranty: "Không bảo hành"}, "new");
const quote = "Create presentations and social media designs.";
const research: ProductResearch = {sources: [{id: "source_1", title: "Canva", url: "https://www.canva.com/", text: quote, retrievedAt: "2026-12-07"}], examples: [], warnings: []};
const options = {channel: "website", tone: "than-thien", length: "ngan", keywords: "thiết kế"} as const;
beforeEach(() => { dependencies.chat.mockReset(); dependencies.mode.aiBackendMode = "router"; vi.stubEnv("AI_ROUTER_FALLBACK_TO_MOCK", "true"); });
afterEach(() => {vi.unstubAllEnvs(); vi.useRealTimers();});
describe("grounded product description", () => {
  it("renders all sourced Cursor benefits from one writing call", async () => {
    const evidence = "Pro benefits: Extended Agent limits and access to frontier models.";
    const cursorResearch = {...research, sources: [{id: "cursor", title: "Cursor Pricing", url: "https://cursor.com/pricing", text: evidence, retrievedAt: "2026-12-08"}]};
    const generic = {usedWeb: false, features: [], webExclusionReason: "", citations: [], shortDescription: "Cursor Pro dùng 30 ngày.", details: "Thời hạn: 30 ngày. Bảo hành: Không bảo hành."};
    dependencies.chat.mockResolvedValueOnce({content: JSON.stringify({...generic, usedWeb: true, features: [
      {name: "Agent", benefit: "Giới hạn Agent mở rộng.", sourceId: "cursor", quote: evidence},
      {name: "Mô hình AI", benefit: "Truy cập các mô hình AI tiên tiến.", sourceId: "cursor", quote: evidence},
    ]})});
    const result = await generateProductDescription({...product, name: "Cursor Pro 1 Tháng"}, cursorResearch, options);
    expect(result.provider).toBe("router");
    expect(result.details).toContain("Tính năng nổi bật\n- Agent: Giới hạn Agent mở rộng.");
    expect(result.details).toContain("- Mô hình AI: Truy cập các mô hình AI tiên tiến.");
    expect(result.citations).toEqual([{sourceId: "cursor", quote: evidence}]);
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("reports omitted web features without silently starting a second writing call", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, features: [], citations: [], shortDescription: "Canva Pro", details: "Dùng theo nhu cầu ngắn hạn."})});
    await expect(generateProductDescription(product, research, options)).rejects.toThrow("bỏ hết tính năng");
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("rejects sources for the wrong product instead of approving a generic article", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, features: [], citations: [], webExclusionReason: "Nguồn source_1 chỉ mô tả Canva, không phải Cursor Pro.", shortDescription: "Cursor Pro", details: "Thời hạn: 30 ngày."})});
    await expect(generateProductDescription({...product, name: "Cursor Pro"}, research, options)).rejects.toThrow("không phải Cursor Pro");
  });
  it.each([
    {name: "Unlimited", benefit: "Không giới hạn.", sourceId: "fake", quote},
    {name: "Unlimited", benefit: "Không giới hạn.", sourceId: "source_1", quote: "A fabricated quote with enough characters."},
    {name: "Giá", benefit: "Giá bán: 1đ.", sourceId: "source_1", quote},
  ])("validates feature evidence and commercial facts before rendering: %j", async (feature) => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: true, features: [feature], citations: [], shortDescription: "Canva Pro", details: "Thời hạn: 30 ngày."})});
    await expect(generateProductDescription(product, research, options)).rejects.toThrow("chưa đạt kiểm tra");
  });
  it("keeps review-only caveats out of the actual Business sales copy", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, reviewNotes: ["Quota chưa nêu rõ phạm vi."], citations: [], shortDescription: "Slot ChatGPT Business seat Standard.", details: "Quyền lợi\n- Quota gấp 2 lần Plus theo thông tin shop công bố; phạm vi quota chưa được nêu rõ.\n- Tối đa 2 thiết bị.\n- Shop mô tả sản phẩm là vô cùng bền; đây là nhận xét quảng cáo và không thay thế cho điều khoản bảo hành cụ thể.\n- Phương thức nhận hoặc kích hoạt gói chưa được cung cấp trong thông tin sản phẩm.\n- Không bảo hành khi tự đổi thông tin tài khoản."})});
    const result = await generateProductDescription({...product, description: "Seat Standard. Quota gấp 2 lần Plus."}, {...research, sources: []}, options);
    expect(result.provider).toBe("router");
    expect(result.details).toContain("Quota gấp 2 lần Plus theo thông tin shop công bố.");
    expect(result.details).toContain("Tối đa 2 thiết bị");
    expect(result.details).toContain("Không bảo hành khi tự đổi thông tin tài khoản");
    expect(result.details).not.toMatch(/chưa được|nhận xét quảng cáo/);
    expect(result.warning).toBe("Quota chưa nêu rõ phạm vi.");
  });
  it("keeps the explicitly selected offline demo separate from AI failures", async () => {
    dependencies.mode.aiBackendMode = "mock";
    const result = await generateProductDescription({...product, warranty: "30 ngày", warrantyPolicy: "Bảo hành lỗi thuộc phạm vi gói.", policy: "Gửi email sau khi mua; không thêm thành viên khác."}, {...research, sources: []}, options);
    const [beforeUsage, afterUsage] = result.details.split("Nhận gói và điều kiện sử dụng");
    expect(beforeUsage).toContain("Bảo hành lỗi thuộc phạm vi gói.");
    expect(beforeUsage).not.toContain("Gửi email");
    expect(afterUsage).toContain("Gửi email sau khi mua");
    expect(result.provider).toBe("mock");
  });
  it("rejects a wrong fact without an automatic second model call", async () => {
    dependencies.chat.mockResolvedValueOnce({content: JSON.stringify({usedWeb: false, citations: [], shortDescription: "Canva Pro", details: "Giá bán: 1đ."})});
    await expect(generateProductDescription(product, {...research, sources: []}, options)).rejects.toThrow("chưa đạt kiểm tra");
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("keeps the seller's 1245-stock draft when the writer formats it as 1.245", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, reviewNotes: [], citations: [], shortDescription: "Slot ChatGPT Business seat Standard.", details: "Quyền lợi\nSeat Standard với quota gấp 2 lần Plus theo thông tin shop.\nThông tin gói\nGiá bán: 150.000đ. Thời hạn: 30 ngày. Bảo hành: 30 ngày. Tồn kho: 1.245 slot.\nĐiều kiện\nTối đa 2 thiết bị."})});
    const result = await generateProductDescription({...product, name: "Slot ChatGPT Business", price: 150000, stock: 1245, warranty: "30 ngày", description: "seat standard\nquota gấp 2 lần plus", policy: "max 2 thiết bị, vô cùng bền"}, {...research, sources: []}, options);
    expect(result.provider).toBe("router");
    expect(result.details).toContain("1.245 slot");
    expect(result.details).toContain("quota gấp 2 lần Plus");
  });
  it("keeps the confirmed seat and removes the user's reported internal disclaimer from sales copy", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, reviewNotes: [], shortDescription: "Gói dùng 30 ngày.", details: "Nhận lời mời qua email.\nLưu ý\n- Các quyền lợi chưa có thông tin xác minh rõ sẽ không được liệt kê trong mô tả.", citations: []})});
    const result = await generateProductDescription({...product, description: "Seat Standard. Nhận lời mời qua email."}, {...research, sources: []}, options);
    expect(result.provider).toBe("router");
    expect(result.details).toContain("Seat Standard");
    expect(result.details).toContain("Nhận lời mời qua email");
    expect(result.details).not.toMatch(/chưa có thông tin xác minh|Lưu ý/);
  });
  it("never substitutes Premium for a seller-confirmed Standard seat", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, shortDescription: "Seat Premium", details: "Seat Premium.", citations: []})});
    await expect(generateProductDescription({...product, description: "Seat Standard. Nhận lời mời qua email."}, {...research, sources: []}, options)).rejects.toThrow("sai loại seat");
  });
  it("retains a confirmed seat even when an old model asks another question", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({needsClarification: true, questions: ["Seat Standard hay Premium?"]})});
    await expect(generateProductDescription({...product, description: "Seat Standard."}, research, options)).rejects.toThrow("chưa viết xong");
  });
  it.each([true, false])("never falls back on provider failure even if global fallback is %s", async (fallback) => {
    vi.stubEnv("AI_ROUTER_FALLBACK_TO_MOCK", String(fallback));
    dependencies.chat.mockRejectedValue(new Error("offline"));
    await expect(generateProductDescription(product, {...research, sources: []}, options)).rejects.toThrow("Chưa tạo bản nháp");
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("still uses AI to write seller facts into prose when research has no sources", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, citations: [], reviewNotes: [], shortDescription: "Gói Seat Standard dành cho thời hạn 30 ngày.", details: "Giới thiệu\nGói Seat Standard, nhận lời mời vào workspace qua email của bạn.\nThời hạn và bảo hành\nThời hạn: 30 ngày. Bảo hành: Không bảo hành."})});
    const result = await generateProductDescription({...product, description: "Nhận lời mời vào workspace. Seat Standard."}, {...research, sources: []}, options);
    expect(result.provider).toBe("router");
    expect(result.details).toContain("nhận lời mời vào workspace");
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("passes web evidence and shop examples while preserving seller facts", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: true, features: [{name: "Thiết kế", benefit: "Tạo bài thuyết trình và thiết kế mạng xã hội.", sourceId: "source_1", quote}], shortDescription: "Thiết kế bài đăng.", details: "Gói dùng cho công việc.", citations: [{sourceId: "source_1", quote}]})});
    const result = await generateProductDescription(product, research, options);
    expect(result).toMatchObject({provider: "router", citations: [{sourceId: "source_1", quote}]});
    const sent = JSON.parse(dependencies.chat.mock.calls[0][0][1].content);
    expect(sent.sellerProduct.warranty).toBe("Không bảo hành");
    expect(sent.sources).toEqual(research.sources);
    expect(sent).toHaveProperty("shopExamples");
  });
  it("does not block or repeat disputed claims when a model still asks optional questions", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({needsClarification: true, questions: ["Gói dành cho cá nhân hay nhóm?"]})});
    await expect(generateProductDescription({...product, description: "Quota gấp đôi, toàn bộ tính năng, model 6 pro"}, research, options)).rejects.toThrow("chưa viết xong");
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("rejects invented citations and requires a verifiable source quote", async () => {
    expect(validateCitations([{sourceId: "fake", quote}, {sourceId: "source_1", quote: "Invented feature not in source"}], research)).toEqual([]);
    dependencies.chat.mockResolvedValue({content: JSON.stringify({shortDescription: "Mô tả", details: "Nội dung", citations: [{sourceId: "fake", quote}]})});
    await expect(generateProductDescription(product, research, options)).rejects.toThrow("chưa đạt kiểm tra");
  });
  it("accepts a useful draft with optional review notes and no speculative quota", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, reviewNotes: ["Đã bỏ quota chưa rõ phạm vi."], shortDescription: "Slot ChatGPT Business, dùng 30 ngày.", details: "Slot ChatGPT Business. Bảo hành: Không bảo hành.", citations: []})});
    const result = await generateProductDescription({...product, name: "Slot ChatGPT Business", description: "Quota gấp đôi bản Plus, toàn bộ tính năng"}, {...research, sources: []}, options);
    expect(result).toMatchObject({provider: "router", warning: "Đã bỏ quota chưa rõ phạm vi."});
    expect(result.details).not.toContain("Quota");
    expect(result).not.toHaveProperty("questions");
  });
  it("keeps waiting for the single AI response until it completes", async () => {
    vi.useFakeTimers();
    let finish!: (response: {content: string}) => void;
    dependencies.chat.mockImplementation(() => new Promise((resolve) => {finish = resolve;}));
    const resolved = vi.fn();
    const controller = new AbortController();
    const pending = generateProductDescription(product, {...research, sources: []}, options, controller.signal).then(resolved);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(dependencies.chat.mock.calls[0][1]).toMatchObject({timeoutMs: null, signal: controller.signal});
    expect(controller.signal.aborted).toBe(false);
    expect(resolved).not.toHaveBeenCalled();
    finish({content: JSON.stringify({usedWeb: false, features: [], citations: [], shortDescription: "Bài do AI viết", details: "Thời hạn: 30 ngày."})});
    await pending;
    expect(resolved).toHaveBeenCalledWith(expect.objectContaining({provider: "router", description: "Bài do AI viết"}));
    expect(dependencies.chat).toHaveBeenCalledTimes(1);
  });
  it("reports an upstream timeout without inventing a local deadline or draft", async () => {
    dependencies.chat.mockRejectedValue(new Error("unavailable", {cause: new DOMException("timeout", "TimeoutError")}));
    await expect(generateProductDescription(product, research, options)).rejects.toThrow("ngắt kết nối");
  });
  it("rejects changed seller facts without asking the seller to re-enter them", async () => {
    dependencies.chat.mockResolvedValue({content: JSON.stringify({usedWeb: false, shortDescription: "Canva Pro", details: "Giá bán: 1đ. Bảo hành: 90 ngày.", citations: []})});
    await expect(generateProductDescription(product, research, options)).rejects.toThrow("chưa đạt kiểm tra");
  });
  it("respects an explicit no-fallback configuration on provider errors", async () => {
    vi.stubEnv("AI_ROUTER_FALLBACK_TO_MOCK", "false");
    dependencies.chat.mockRejectedValue(new Error("offline"));
    await expect(generateProductDescription(product, research, options)).rejects.toThrow("Chưa tạo bản nháp");
  });
});
