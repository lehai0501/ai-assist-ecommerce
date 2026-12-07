import {beforeEach, describe, expect, it, vi} from "vitest";
import {NextRequest} from "next/server";
const {generateChatResponse} = vi.hoisted(() => ({generateChatResponse: vi.fn()}));
vi.mock("@/lib/ai-service", () => ({generateChatResponse}));
import {POST} from "./route";

beforeEach(() => vi.clearAllMocks());
const request = (body: string) => new NextRequest("http://localhost/api/chat", {method: "POST", headers: {"Content-Type": "application/json"}, body});
describe("chat request validation", () => {
  it("streams real progress before the final result", async () => {
    generateChatResponse.mockImplementation(async (_input, _signal, report) => {
      report({stage: "writing", message: "AI đang soạn"});
      return {success: true, answer: "Tư vấn"};
    });
    const input = request('{"question":"ChatGPT"}');
    input.headers.set("Accept", "application/x-ndjson");
    const result = await POST(input);
    expect(result.headers.get("content-type")).toContain("application/x-ndjson");
    const events = (await result.text()).trim().split("\n").map((line) => JSON.parse(line));
    expect(events.map((event) => event.type)).toEqual(["progress", "result"]);
    expect(events[1].payload.answer).toBe("Tư vấn");
  });
  it("ends failed generation with a safe error event and no result", async () => {
    generateChatResponse.mockRejectedValue(new Error("private provider details"));
    const input = request('{"question":"ChatGPT"}');
    input.headers.set("Accept", "application/x-ndjson");
    const events = await (await POST(input)).text();
    expect(JSON.parse(events)).toEqual({type: "error", errorCode: "CHAT_UNAVAILABLE"});
  });
  it("aborts generation when the reader disconnects", async () => {
    let signal!: AbortSignal;
    generateChatResponse.mockImplementation((_input, requestSignal) => {
      signal = requestSignal;
      return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), {once: true}));
    });
    const input = request('{"question":"ChatGPT"}');
    input.headers.set("Accept", "application/x-ndjson");
    const result = await POST(input);
    await result.body!.cancel();
    expect(signal.aborted).toBe(true);
  });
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
    expect(generateChatResponse).toHaveBeenCalledWith({question: "Bảo hành?", productId: "canvaprobhf", history}, expect.any(AbortSignal));
  });
  it("returns a safe 404 for an invalid product context", async () => {
    generateChatResponse.mockRejectedValue(Object.assign(new Error("PRODUCT_NOT_FOUND"), {status: 404}));
    expect((await POST(request('{"question":"Canva"}'))).status).toBe(404);
  });
  it("returns a service error, not a successful template, when AI fails", async () => {
    generateChatResponse.mockRejectedValue(new Error("AI_CHAT_INVALID_RESPONSE"));
    const response = await POST(request('{"question":"ChatGPT"}'));
    expect(response.status).toBe(503);
    const payload = await response.json();
    expect(payload).toMatchObject({success: false, errorCode: "AI_CHAT_INVALID_RESPONSE"});
    expect(payload).not.toHaveProperty("answer");
  });
});
