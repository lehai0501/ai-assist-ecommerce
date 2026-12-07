import {beforeEach, describe, expect, it, vi} from "vitest";
import {NextRequest} from "next/server";
const {generateChatResponse} = vi.hoisted(() => ({generateChatResponse: vi.fn()}));
vi.mock("@/lib/ai-service", () => ({generateChatResponse}));
import {POST} from "./route";

beforeEach(() => vi.clearAllMocks());
const request = (body: string) => new NextRequest("http://localhost/api/chat", {method: "POST", headers: {"Content-Type": "application/json"}, body});
describe("chat request validation", () => {
  it.each(["null", "{", "[]", '{"question":123}', '{"question":""}', JSON.stringify({question: "a".repeat(301)}), '{"question":"Canva","productId":123}'])("rejects invalid input: %s", async (body) => {
    expect((await POST(request(body))).status).toBe(400);
    expect(generateChatResponse).not.toHaveBeenCalled();
  });
  it("passes the current product and conversation to the advisor", async () => {
    generateChatResponse.mockResolvedValue({success: true, answer: "test", recommendations: []});
    const history = [{role: "user", content: "Canva"}];
    const response = await POST(request(JSON.stringify({question: " Bảo hành? ", history, productId: "canvaprobhf"})));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(generateChatResponse).toHaveBeenCalledWith({question: "Bảo hành?", productId: "canvaprobhf", history});
  });
  it("returns a safe 404 for an invalid product context", async () => {
    generateChatResponse.mockRejectedValue(Object.assign(new Error("PRODUCT_NOT_FOUND"), {status: 404}));
    expect((await POST(request('{"question":"Canva"}'))).status).toBe(404);
  });
});
