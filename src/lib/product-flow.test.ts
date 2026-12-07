import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {NextRequest} from "next/server";
import {missingProductQuestions, parseNewProduct} from "./product-input";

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
const product = {name: "Canva Pro 1 tháng", category: "canva", price: 59000, stock: 4, availability: "available", duration: "30 ngày", warranty: "30 ngày", description: "Thiết kế bài đăng và slide.", policy: "Không chia sẻ tài khoản."};
const content = {description: "Thiết kế nội dung cho công việc.", details: "Giá 59.000đ. Thời hạn: 30 ngày. Bảo hành: 30 ngày."};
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
  dependencies.research.mockReset().mockResolvedValue({sources: [], examples: [], warnings: []});
  dependencies.generate.mockReset().mockResolvedValue({...content, provider: "router", citations: []});
});

describe("new product creation and approval", () => {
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
  it("asks model follow-up questions without persisting a product", async () => {
    dependencies.generate.mockResolvedValue({questions: ["Bạn giao tài khoản hay lời mời vào nhóm?"]});
    const before = await store.getPublishedProducts();
    const response = await generate(request({product, tone: "than-thien", length: "ngan"}));
    expect(response.status).toBe(422);
    expect((await response.json()).questions[0].field).toBe("description");
    expect(await store.getPublishedProducts()).toEqual(before);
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
    expect(published).toMatchObject({...reviewed, price: product.price, warranty: product.warranty, paymentMethods: ["vnd"]});
    expect((await service.getProducts("vi")).products).toContainEqual(published);
    const retry = await publish(request({draftId: draft.id, ...reviewed}));
    expect((await retry.json()).product.id).toBe(published.id);
    expect((await store.getPublishedProducts()).filter((item) => item.id === published.id)).toHaveLength(1);
    const order = await service.createOrder({productId: published.id, quantity: 1, email: "test@example.com", locale: "vi", idempotencyKey: "new-product-test"});
    expect(order.order).toMatchObject({productId: published.id, amount: product.price});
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
