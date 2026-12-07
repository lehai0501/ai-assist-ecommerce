import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import snapshot from "../../public/demo-assets/products.json";
import {DEFAULT_ADVISOR_SETTINGS} from "./advisor-types";
vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({routerChat: vi.fn(), coreFetch: vi.fn()}));
vi.mock("./ai-service-runtime", () => ({aiBackendMode: "router", aiServicePath: (path: string) => "/api/ai/" + path, getAiRuntimeStatus: vi.fn()}));
vi.mock("./ai-router", async () => ({routerChat: dependencies.routerChat, ...await import("./ai-router-parse")}));
vi.mock("./advisor-settings", () => ({getAdvisorSettings: async () => DEFAULT_ADVISOR_SETTINGS, getLocalProductEconomics: () => ({gptapbh1d: {cost: 73211, fees: 5321}})}));
vi.mock("./store-service", () => ({getProducts: async () => snapshot}));
vi.mock("./core-api", () => ({coreFetch: dependencies.coreFetch}));
import {generateChatResponse} from "./ai-service";
import {AdvisorRouterHealth, advisorRouterHealth} from "./advisor-router-health";

function validWriting(messages: Array<{content: string}>) {
  const input = JSON.parse(messages[1].content);
  return {content: JSON.stringify({message: input.requiredFacts.map((id: string) => "{{" + id + "}}").join("\n\n"), question: ""})};
}
beforeEach(() => {
  vi.restoreAllMocks(); vi.resetAllMocks(); vi.unstubAllEnvs();
  vi.stubEnv("AI_CHAT_STYLE", "natural");
  vi.stubEnv("AI_CHAT_TIMEOUT_MS", "5000");
  const health = new AdvisorRouterHealth();
  vi.spyOn(advisorRouterHealth, "acquire").mockImplementation(() => health.acquire());
  dependencies.routerChat.mockImplementation(async (messages: Array<{content: string}>) => {
    const input = JSON.parse(messages[1].content);
    return input.facts ? validWriting(messages) : {content: '{"categories":[],"evidence":""}'};
  });
});
afterEach(() => {vi.useRealTimers(); vi.unstubAllEnvs();});

describe("quality-first AI consultation", () => {
  it("lets AI phrase the content-writing need without forcing a full canned paragraph", async () => {
    await generateChatResponse({question: "Mình cần công cụ AI để viết nội dung, tư vấn giúp mình."});
    const input = JSON.parse(dependencies.routerChat.mock.calls[0][0][1].content);
    expect(input.atomic).toBe(true);
    expect(input.facts.primary).not.toContain("Mình ghi nhận");
    expect(input.suggestedQuestion).toContain("chi tối đa");
  });
  it("reports validation only after the model has actually answered", async () => {
    const report = vi.fn();
    dependencies.routerChat.mockImplementation(async (messages) => {
      expect(report.mock.calls.map(([step]) => step.stage)).toEqual(["context", "selection", "writing"]);
      return validWriting(messages);
    });
    await generateChatResponse({question: "ChatGPT dưới 200k"}, undefined, report);
    expect(report.mock.calls.map(([step]) => step.stage)).toEqual(["context", "selection", "writing", "validation"]);
  });
  it("does not claim AI composition or validation on a direct greeting", async () => {
    const report = vi.fn();
    await generateChatResponse({question: "xin chào"}, undefined, report);
    expect(report.mock.calls.map(([step]) => step.stage)).toEqual(["context", "selection"]);
  });
  it("still responds to a greeting without unnecessary model work", async () => {
    const result = await generateChatResponse({question: "xin chào"});
    expect(result.answer).toContain("Chào bạn");
    expect(dependencies.routerChat).not.toHaveBeenCalled();
  });
  it.each(["ggpay là gì", "bạn là AI hay trả lời sẵn", "Mua rồi nhưng chưa đăng nhập được"])("lets AI address the customer's question: %s", async (question) => {
    expect(await generateChatResponse({question})).toMatchObject({provider: "router", answerStyle: "ai"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
  });
  it.each([true, false])("does not substitute canned text on provider failure even if global fallback is %s", async (fallback) => {
    vi.stubEnv("AI_ROUTER_FALLBACK_TO_MOCK", String(fallback));
    dependencies.routerChat.mockRejectedValue(new Error("unavailable"));
    await expect(generateChatResponse({question: "CapCut dưới 100k trong 1 tháng"})).rejects.toThrow("unavailable");
  });
  it.each(["bad JSON", '{"message":"Giảm giá 99k {{primary}}","question":""}'])("rejects invalid or fabricated advice without a local replacement", async (content) => {
    dependencies.routerChat.mockResolvedValue({content});
    await expect(generateChatResponse({question: "ChatGPT dưới 200k"})).rejects.toThrow("AI_CHAT_INVALID_RESPONSE");
  });
  it("does not silently return a template while the provider circuit is open", async () => {
    dependencies.routerChat.mockRejectedValue(new Error("unavailable"));
    for (let i = 0; i < 2; i++) await expect(generateChatResponse({question: "ChatGPT dưới 200k"})).rejects.toThrow("unavailable");
    await expect(generateChatResponse({question: "ChatGPT dưới 200k"})).rejects.toThrow("AI_CHAT_CIRCUIT_OPEN");
    expect(dependencies.routerChat).toHaveBeenCalledTimes(2);
  });
  it("waits for one complete AI answer beyond the old deadline", async () => {
    vi.useFakeTimers();
    let finish!: (response: {content: string}) => void;
    dependencies.routerChat.mockImplementation(() => new Promise((resolve) => {finish = resolve;}));
    const completed = vi.fn();
    const pending = generateChatResponse({question: "ChatGPT dưới 200k"}).then(completed);
    await vi.advanceTimersByTimeAsync(120000);
    expect(completed).not.toHaveBeenCalled();
    expect(dependencies.routerChat.mock.calls[0][1]).toMatchObject({timeoutMs: null, reasoningEffort: "medium"});
    expect(dependencies.routerChat.mock.calls[0][1].signal.aborted).toBe(false);
    finish(validWriting(dependencies.routerChat.mock.calls[0][0]));
    await pending;
    expect(completed).toHaveBeenCalledWith(expect.objectContaining({provider: "router", answerStyle: "ai"}));
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("cancels disconnected requests without treating the provider as broken", async () => {
    vi.useFakeTimers();
    dependencies.routerChat.mockImplementation(() => new Promise(() => {}));
    for (let i = 0; i < 2; i++) {
      const controller = new AbortController();
      const pending = generateChatResponse({question: "ChatGPT dưới 200k"}, controller.signal);
      const rejection = expect(pending).rejects.toMatchObject({name: "AbortError"});
      await vi.advanceTimersByTimeAsync(1);
      controller.abort();
      await rejection;
    }
    dependencies.routerChat.mockImplementation(async (messages) => validWriting(messages));
    expect(await generateChatResponse({question: "ChatGPT dưới 200k"})).toMatchObject({answerStyle: "ai"});
  });
  it("interprets an unfamiliar need then asks AI to explain the grounded selection", async () => {
    dependencies.routerChat.mockResolvedValueOnce({content: '{"categories":["canva"],"evidence":"lên visual cho chiến dịch"}'});
    const result = await generateChatResponse({question: "Mình lên visual cho chiến dịch cho shop, có 100k"});
    expect(result.recommendations[0].productId).toBe("canvaprobhf");
    expect(result).toMatchObject({provider: "router", answerStyle: "ai"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(2);
  });
  it("rejects invented intent evidence and does not recommend an unsupported product", async () => {
    dependencies.routerChat.mockResolvedValueOnce({content: '{"categories":["canva"],"evidence":"thiết kế"}'});
    const result = await generateChatResponse({question: "Chưa biết mua gì"});
    expect(result.recommendations).toHaveLength(0);
  });
  it("keeps confirmed budget and product selection authoritative", async () => {
    const result = await generateChatResponse({question: "Canva dưới 50k"});
    expect(result.intent.budgetMax).toBe(50000);
    expect(result.recommendations).toHaveLength(0);
  });
  it("keeps public warranty exclusions in an AI factual answer", async () => {
    const result = await generateChatResponse({question: "Dùng Codex với ChatGPT bảo hành không?", productId: "gptapbh30d_ggpay"});
    expect(result.answer).toContain("Không bảo hành Codex");
    expect(result).toMatchObject({answerStyle: "ai"});
  });
  it("never exposes private economics to AI or the customer", async () => {
    const result = await generateChatResponse({question: "ChatGPT dưới 200k"});
    expect(JSON.stringify(dependencies.routerChat.mock.calls)).not.toMatch(/73211|5321|"cost"|"fees"/);
    expect(result).not.toHaveProperty("advicePlan");
  });
  it("sends both sides of recent conversation so AI can resolve follow-ups", async () => {
    const history = [{role: "user" as const, content: "Mình muốn viết nội dung"}, {role: "assistant" as const, content: "Bạn muốn dùng thử hay dùng thường xuyên?"}];
    await generateChatResponse({question: "ChatGPT dưới 200k", history});
    const input = JSON.parse(dependencies.routerChat.mock.calls[0][0][1].content);
    expect(input.history).toEqual(history);
    expect(input.customerProfile.constraints).toContain("viết nội dung");
    expect(input.requiredFacts.length).toBeGreaterThan(0);
  });
  it("respects trial and warranty priorities before any profit tie-breaker", async () => {
    const trial = await generateChatResponse({question: "ChatGPT dùng thử dưới 200k"});
    expect(trial.recommendations[0].price).toBe(105000);
    const warranty = await generateChatResponse({question: "ChatGPT có 200k, ưu tiên bảo hành"});
    expect(warranty.recommendations[0].productId).toBe("gptapbh30d_ggpay");
  });
  it("can explicitly select fast local answers without losing facts", async () => {
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    const result = await generateChatResponse({question: "Bảo hành bao lâu?", productId: "gptapbh1d"});
    expect(result.answer).toContain("1 ngày");
    expect(dependencies.routerChat).not.toHaveBeenCalled();
  });
  it.each(["Chào shop", "CapCut dưới 100k trong 1 tháng", "ChatGPT dưới 200k"])("does not wait for a stalled router for a known request: %s", async (question) => {
    vi.useFakeTimers();
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    dependencies.routerChat.mockImplementation(() => new Promise(() => {}));
    const result = await generateChatResponse({question});
    expect(result).toMatchObject({provider: "catalog", answerStyle: "local"});
    expect(result.answer).toBeTruthy();
    expect(dependencies.routerChat).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("still interprets unfamiliar needs in fast mode within the semantic budget", async () => {
    vi.useFakeTimers();
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    dependencies.routerChat.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      return {content: JSON.stringify({categories: ["canva"], evidence: "lên visual cho chiến dịch"})};
    });
    const pending = generateChatResponse({question: "Mình lên visual cho chiến dịch cho shop, có 100k"});
    await vi.advanceTimersByTimeAsync(1200);
    const result = await pending;
    expect(result.recommendations[0].productId).toBe("canvaprobhf");
    expect(result).toMatchObject({provider: "router"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
  });
  it("aborts semantic calls at 2500ms, skips a failing router and recovers after cooldown", async () => {
    vi.useFakeTimers();
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    dependencies.routerChat.mockImplementation(() => new Promise(() => {}));
    const input = {question: "Mình lên visual cho chiến dịch cho shop, có 100k"};
    for (let index = 0; index < 2; index++) {
      const pending = generateChatResponse(input);
      await vi.advanceTimersByTimeAsync(2500);
      const response = await pending;
      expect(response).toMatchObject({provider: "catalog", fallbackReason: "AI_CHAT_DEADLINE", needsClarification: true});
      expect(dependencies.routerChat.mock.calls[index][1].signal.aborted).toBe(true);
    }
    expect(await generateChatResponse(input)).toMatchObject({fallbackReason: "AI_CHAT_CIRCUIT_OPEN"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(30_000);
    dependencies.routerChat.mockResolvedValue({content: JSON.stringify({categories: ["canva"], evidence: "lên visual cho chiến dịch"})});
    expect((await generateChatResponse(input)).recommendations[0].productId).toBe("canvaprobhf");
    expect(dependencies.routerChat).toHaveBeenCalledTimes(3);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("returns immediately under load instead of queuing a third model call", async () => {
    vi.useFakeTimers();
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    dependencies.routerChat.mockImplementation(() => new Promise(() => {}));
    const input = {question: "Mình lên visual cho chiến dịch cho shop, có 100k"};
    const first = generateChatResponse(input);
    const second = generateChatResponse(input);
    expect(await generateChatResponse(input)).toMatchObject({fallbackReason: "AI_CHAT_CIRCUIT_OPEN"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2500);
    await Promise.all([first, second]);
  });
});
