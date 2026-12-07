import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {NextRequest} from "next/server";
import {missingProductQuestions, parseNewProduct} from "./product-input";
import {readProductDraftStream} from "./product-draft-progress";
import {ProductDescriptionError} from "./product-description-error";

vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({authenticated: true, research: vi.fn(), generate: vi.fn()}));
vi.mock("./admin-auth", () => ({ADMIN_COOKIE: "test_admin", isAdminSession: () => dependencies.authenticated}));
vi.mock("./ai-service-runtime", () => ({aiBackendMode: "router"}));
vi.mock("./product-research", () => ({researchProduct: dependencies.research}));
vi.mock("./product-description", () => ({generateProductDescription: dependencies.generate}));

let root: string;
let store: typeof import("./product-workspace-store");
let service: typeof import("./store-server");
let generate: typeof import("../app/api/admin/products/draft/route").POST;
let publish: typeof import("../app/api/admin/products/route").POST;
const product = {name: "Canva Pro 1 tháng", category: "canva", price: 59000, stock: 4, availability: "available", duration: "30 ngày", warranty: "30 ngày", warrantyPolicy: "Lỗi đăng nhập thuộc phạm vi gói.", description: "Thiết kế bài đăng và slide.", policy: "Không chia sẻ tài khoản."};
const content = {description: "Thiết kế nội dung cho công việc.", details: "Giá 59.000đ. Thời hạn: 30 ngày. Bảo hành: 30 ngày."};
const sources = [{id: "source_1", title: "Canva Pro", url: "https://www.canva.com/pro/", text: "Official Canva Pro features.", retrievedAt: "2026-12-08"}];
const request = (body: unknown) => new NextRequest("http://localhost/api/admin/products", {method: "POST", body: JSON.stringify(body), headers: {"Content-Type": "application/json"}});

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "product-flow-"));
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(root);
  try {
    store = await import("./product-workspace-store");
    service = await import("./store-server");
    generate = (await import("../app/api/admin/products/draft/route")).POST;
    publish = (await import("../app/api/admin/products/route")).POST;
  } finally { cwd.mockRestore(); }
});
afterAll(async () => { await rm(root, {recursive: true, force: true}); });
beforeEach(() => {
  dependencies.authenticated = true;
  dependencies.research.mockReset().mockResolvedValue({sources, examples: [], warnings: []});
  dependencies.generate.mockReset().mockResolvedValue({...content, provider: "router", citations: []});
});

describe("new product creation and approval", () => {
  it.each(["json", "stream"])("does not write or save a fallback when web sources are missing: %s", async (transport) => {
    const snapshot = () => readFile(path.join(root, "mock-data", "product-workspace.json"), "utf8").catch(() => "[]");
    const before = await snapshot();
    dependencies.research.mockResolvedValue({sources: [], examples: [], warnings: []});
    const input = request({product: {...product, description: ""}, tone: "than-thien", length: "dai"});
    if (transport === "stream") input.headers.set("accept", "application/x-ndjson");
    const response = await generate(input);
    if (transport === "stream") {
      const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
      expect(events.at(-1)).toMatchObject({type: "error", errorCode: "AI_DESCRIPTION_FAILED"});
      expect(events.some((event) => event.type === "result" || ["writing", "saving"].includes(event.progress?.stage))).toBe(false);
    } else {
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({success: false, errorCode: "AI_DESCRIPTION_FAILED"});
    }
    expect(dependencies.generate).not.toHaveBeenCalled();
    expect(await snapshot()).toBe(before);
  });
  it.each(["json", "stream"])("does not save or announce success when AI fails: %s", async (transport) => {
    const snapshot = () => readFile(path.join(root, "mock-data", "product-workspace.json"), "utf8").catch(() => "[]");
    const before = await snapshot();
    dependencies.generate.mockRejectedValue(new ProductDescriptionError("AI chưa trả bài hợp lệ. Chưa tạo bản nháp."));
    const input = request({product, tone: "than-thien", length: "dai"});
    if (transport === "stream") input.headers.set("accept", "application/x-ndjson");
    const response = await generate(input);
    if (transport === "stream") {
      const progress = vi.fn();
      await expect(readProductDraftStream(response, progress)).rejects.toThrow("AI chưa trả bài hợp lệ");
      expect(progress.mock.calls.some(([event]) => event.stage === "saving")).toBe(false);
    } else {
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({success: false, errorCode: "AI_DESCRIPTION_FAILED"});
    }
    expect(await snapshot()).toBe(before);
  });
  it("rejects a local replacement in router mode even if a generator returns one", async () => {
    dependencies.generate.mockResolvedValue({...content, provider: "mock", citations: []});
    const response = await generate(request({product, tone: "than-thien", length: "dai"}));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).toMatchObject({success: false, errorCode: "AI_DESCRIPTION_FAILED"});
    expect(body).not.toHaveProperty("draft");
  });
  it("streams real workflow stages before returning the same private draft payload", async () => {
    dependencies.research.mockImplementation(async (_product, _catalog, report) => {
      report({stage: "research", message: "Searching Standard seat"});
      return {sources, examples: [], warnings: []};
    });
    const input = request({product, tone: "than-thien", length: "ngan"});
    input.headers.set("accept", "application/x-ndjson");
    const response = await generate(input);
    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    const report = vi.fn();
    const result = await readProductDraftStream<{success: boolean; draft: {status: string; description: string}}>(response, report);
    expect(result).toMatchObject({success: true, draft: {status: "draft", description: content.description}});
    expect(report.mock.calls.map(([progress]) => progress.stage)).toEqual(["catalog", "research", "writing", "saving"]);
  });
  it("returns required-field validation as JSON before opening a progress stream", async () => {
    const input = request({product: {...product, warranty: ""}, tone: "than-thien", length: "ngan"});
    input.headers.set("accept", "application/x-ndjson");
    const response = await generate(input);
    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(dependencies.research).not.toHaveBeenCalled();
  });
  it("reports mid-stream provider failure without a result or saving step", async () => {
    dependencies.generate.mockRejectedValue(new Error("provider offline"));
    const input = request({product, tone: "than-thien", length: "ngan"});
    input.headers.set("accept", "application/x-ndjson");
    const report = vi.fn();
    await expect(readProductDraftStream(await generate(input), report)).rejects.toThrow("Không tạo được bản nháp");
    expect(report.mock.calls.some(([event]) => event.stage === "saving")).toBe(false);
  });
  it("asks about a missing warranty without calling research or the model", async () => {
    const response = await generate(request({product: {...product, warranty: " "}, tone: "than-thien", length: "ngan"}));
    expect(response.status).toBe(422);
    expect((await response.json()).questions).toEqual([expect.objectContaining({field: "warranty", question: expect.stringContaining("bảo hành")})]);
    expect(dependencies.research).not.toHaveBeenCalled();
    expect(dependencies.generate).not.toHaveBeenCalled();
  });
  it("distinguishes missing stock from an explicit zero", () => {
    expect(missingProductQuestions({...product, stock: null})).toEqual([expect.objectContaining({field: "stock"})]);
    expect(missingProductQuestions({...product, stock: 0, warranty: "Không bảo hành"})).toEqual([]);
    expect(() => parseNewProduct({...product, stock: 0}, "test")).toThrow("Hết hàng");
    expect(parseNewProduct({...product, stock: 0, availability: "out_of_stock", warranty: "Không bảo hành"}, "test").warranty).toBe("Không bảo hành");
  });
  it("requires admin auth for generating and publishing", async () => {
    dependencies.authenticated = false;
    expect((await generate(request({product}))).status).toBe(401);
    expect((await publish(request({draftId: "fake", ...content}))).status).toBe(401);
    expect(dependencies.research).not.toHaveBeenCalled();
  });
  it("returns optional review notes with a private draft instead of another questionnaire", async () => {
    dependencies.generate.mockResolvedValue({...content, provider: "router", citations: [], warning: "Đã bỏ quota chưa xác minh."});
    const before = await store.getPublishedProducts();
    const response = await generate(request({product, tone: "than-thien", length: "ngan"}));
    expect(response.status).toBe(201);
    const payload = await response.json();
    expect(payload).not.toHaveProperty("questions");
    expect(payload.draft.description).toBe(content.description);
    expect(payload.research.warnings).toContain("Đã bỏ quota chưa xác minh.");
    expect(await store.getPublishedProducts()).toEqual(before);
  });
  it("asks all missing required fields together before doing any AI work", async () => {
    const response = await generate(request({product: {...product, warranty: "", duration: "", price: null}, tone: "than-thien", length: "ngan"}));
    expect(response.status).toBe(422);
    expect((await response.json()).questions.map((item: {field: string}) => item.field)).toEqual(["price", "duration", "warranty"]);
    expect(dependencies.research).not.toHaveBeenCalled();
  });
  it("keeps drafts private, publishes reviewed text, preserves facts and supports checkout", async () => {
    const response = await generate(request({product, tone: "than-thien", length: "ngan"}));
    expect(response.status).toBe(201);
    const {draft} = await response.json();
    expect((await service.getProducts("vi")).products.some((item) => item.id === draft.product.id)).toBe(false);
    const reviewed = {...content, description: "Mô tả đã được người bán duyệt."};
    const saved = await publish(request({draftId: draft.id, ...reviewed, product: {...product, price: 1}, validation: {passed: true}}));
    expect(saved.status).toBe(201);
    const {product: published} = await saved.json();
    expect(published).toMatchObject({...reviewed, price: product.price, warranty: product.warranty, warrantyPolicy: product.warrantyPolicy, policy: product.policy, paymentMethods: ["vnd"]});
    expect((await service.getProducts("vi")).products).toContainEqual(published);
    const retry = await publish(request({draftId: draft.id, ...reviewed}));
    expect((await retry.json()).product.id).toBe(published.id);
    expect((await store.getPublishedProducts()).filter((item) => item.id === published.id)).toHaveLength(1);
    const order = await service.createOrder({productId: published.id, quantity: 1, email: "test@example.com", locale: "vi", idempotencyKey: "new-product-test"});
    expect(order.order).toMatchObject({productId: published.id, amount: product.price});
  });
  it("reads legacy creator products with usage terms separated from warranty", async () => {
    const legacy = parseNewProduct({...product, policy: "Gửi email để nhận gói. Không thêm thành viên khác."}, "legacy-usage-policy");
    delete legacy.warrantyPolicy;
    const draft = await store.saveNewProductDraft(legacy, content);
    const published = await store.publishNewProduct(draft.id, content);
    expect(published.warrantyPolicy).toBe("");
    expect(published.warranty).toBe("30 ngày");
    expect(published.policy).toBe(legacy.policy);
    expect((await store.getPublishedProducts()).find((item) => item.id === legacy.id)).toEqual(published);
  });
  it("rejects modified commercial facts even if the client claims validation passed", async () => {
    const draft = await store.saveNewProductDraft(parseNewProduct(product, "locked-facts"), content);
    const response = await publish(request({draftId: draft.id, description: content.description, details: "Giá bán: 1đ. Bảo hành: 90 ngày.", validation: {passed: true}}));
    expect(response.status).toBe(400);
    expect((await store.getPublishedProducts()).some((item) => item.id === "locked-facts")).toBe(false);
  });
  it("does not lose drafts or duplicate products on concurrent saves", async () => {
    const drafts = await Promise.all([1, 2, 3].map((index) => store.saveNewProductDraft(parseNewProduct(product, `parallel-${index}`), content)));
    await Promise.all(drafts.flatMap((draft) => [store.publishNewProduct(draft.id, content), store.publishNewProduct(draft.id, content)]));
    expect((await store.getPublishedProducts()).filter((item) => item.id.startsWith("parallel-"))).toHaveLength(3);
  });
  it.each([{price: -1}, {stock: 1.5}, {price: "59000"}, {name: "x".repeat(161)}])("rejects invalid input %j", async (change) => {
    const response = await generate(request({product: {...product, ...change}, tone: "than-thien", length: "ngan"}));
    expect(response.status).toBe(400);
    expect(dependencies.research).not.toHaveBeenCalled();
  });
});
