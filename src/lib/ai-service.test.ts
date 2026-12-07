import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import snapshot from "../../public/demo-assets/products.json";
import {DEFAULT_ADVISOR_SETTINGS} from "./advisor-types";

vi.mock("server-only", () => ({}));
const dependencies = vi.hoisted(() => ({routerChat: vi.fn(), coreFetch: vi.fn(), mode: {aiBackendMode: "router"}}));
vi.mock("./ai-service-runtime", () => ({...dependencies.mode, aiServicePath: (path: string) => `/api/ai/${path}`, getAiRuntimeStatus: vi.fn()}));
vi.mock("./ai-router", async () => ({routerChat: dependencies.routerChat, ...(await import("./ai-router-parse"))}));
vi.mock("./advisor-settings", () => ({getAdvisorSettings: async () => DEFAULT_ADVISOR_SETTINGS, getLocalProductEconomics: () => ({gptapbh1d: {cost: 73211, fees: 5321}})}));
vi.mock("./store-service", () => ({getProducts: async () => snapshot}));
vi.mock("./core-api", () => ({coreFetch: dependencies.coreFetch}));
import {generateChatResponse} from "./ai-service";
import {AdvisorRouterHealth, advisorRouterHealth} from "./advisor-router-health";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.stubEnv("AI_CHAT_STYLE", "natural");
  const health = new AdvisorRouterHealth();
  vi.spyOn(advisorRouterHealth, "acquire").mockImplementation(() => health.acquire());
  dependencies.routerChat.mockResolvedValue({content: '{"categories":[],"evidence":""}'});
});
afterEach(() => vi.useRealTimers());

describe("router consultation boundary", () => {
  it("preserves local facts if the model returns malformed JSON", async () => {
    dependencies.routerChat.mockResolvedValue({content: "Mua gói bất kỳ giá 1 đồng"});
    const result = await generateChatResponse({question: "Cần Netflix dưới 50k"});
    expect(result.recommendations[0].price).toBe(38_000);
    expect(result.answer).not.toContain("1 đồng");
  });
  it("does not let the model override a known need or budget", async () => {
    dependencies.routerChat.mockResolvedValue({content: JSON.stringify({categories: ["chatgpt"], evidence: "Canva", budgetMax: 9999999, durationMonths: 1})});
    const result = await generateChatResponse({question: "Canva dưới 50k"});
    expect(result.intent.budgetMax).toBe(50_000);
    expect(result.recommendations).toHaveLength(0);
  });
  it("uses a validated semantic hint for an unfamiliar expression", async () => {
    dependencies.routerChat.mockResolvedValue({content: JSON.stringify({categories: ["canva"], evidence: "lên visual cho chiến dịch"})});
    const result = await generateChatResponse({question: "Mình lên visual cho chiến dịch cho shop, có 100k"});
    expect(result.recommendations[0].productId).toBe("canvaprobhf");
  });
  it("gives the intent model richer confirmed context and up to twelve recent turns", async () => {
    const history = Array.from({length: 14}, (_, index) => ({
      role: index % 2 ? "assistant" as const : "user" as const,
      content: index === 12 ? "Không muốn Gemini, mình dùng đều cho công việc" : `Tin nhắn ${index}`,
    }));
    dependencies.routerChat.mockResolvedValue({content: JSON.stringify({categories: ["canva"], evidence: "lên visual cho chiến dịch"})});
    await generateChatResponse({question: "Mình lên visual cho chiến dịch cho shop, có 100k", history});
    const messages = dependencies.routerChat.mock.calls[0][0];
    const payload = JSON.parse(messages[1].content);
    expect(payload.history).toHaveLength(12);
    expect(payload.confirmedContext).toEqual(expect.objectContaining({budgetMax: 100_000, flexibleBudget: false}));
    expect(payload.confirmedContext).toHaveProperty("profile");
    expect(payload.confirmedContext).toHaveProperty("constraints");
    expect(messages[0].content).toContain("Ví dụ few-shot");
    expect(messages[0].content).toContain("Mua rồi nhưng chưa đăng nhập được");
  });
  it("rejects evidence invented by the model", async () => {
    dependencies.routerChat.mockResolvedValue({content: JSON.stringify({categories: ["canva"], evidence: "thiết kế"})});
    expect((await generateChatResponse({question: "Chưa biết mua gì"})).recommendations).toHaveLength(0);
  });
  it("rejects unsupported categories", async () => {
    dependencies.routerChat.mockResolvedValue({content: JSON.stringify({categories: ["adobe"], evidence: "mua Photoshop"})});
    expect((await generateChatResponse({question: "mua Photoshop"})).recommendations).toHaveLength(0);
  });
  it("keeps local consultation working during a router outage", async () => {
    dependencies.routerChat.mockRejectedValue(new Error("timeout"));
    const result = await generateChatResponse({question: "CapCut dưới 100k trong 1 tháng"});
    expect(result).toMatchObject({provider: "catalog", fallbackReason: "AI_ROUTER_UNAVAILABLE"});
    expect(result.recommendations[0].productId).toBe("capcutpro1mcanhan");
  });
  it("respects the configured no-fallback mode", async () => {
    vi.stubEnv("AI_ROUTER_FALLBACK_TO_MOCK", "false");
    dependencies.routerChat.mockRejectedValue(new Error("timeout"));
    await expect(generateChatResponse({question: "CapCut"})).rejects.toThrow("timeout");
  });
  it("never sends private economics to the model", async () => {
    await generateChatResponse({question: "ChatGPT dưới 200k"});
    expect(JSON.stringify(dependencies.routerChat.mock.calls)).not.toMatch(/73211|5321|"cost"|"fees"/);
  });
  it("does not read account instructions as coding requests", async () => {
    const result = await generateChatResponse({question: "Dùng Codex với ChatGPT bảo hành không?", productId: "gptapbh30d_ggpay"});
    expect(result.answer).toContain("Không bảo hành Codex");
  });
  it("composes natural wording while keeping grounded facts mandatory", async () => {
    dependencies.routerChat.mockImplementation(async (messages: Array<{content: string}>) => {
      const input = JSON.parse(messages[1].content);
      if (!input.facts) return {content: '{"categories":[],"evidence":""}'};
      return {content: JSON.stringify({message: `Bạn mới thử thì mình ưu tiên ít tiền trả trước. ${input.requiredFacts.map((id: string) => `{{${id}}}`).join("\n\n")}`, question: input.suggestedQuestion})};
    });
    const result = await generateChatResponse({question: "ChatGPT dùng thử dưới 200k"});
    expect(result).toMatchObject({answerStyle: "ai"});
    expect(result.answer).toContain("Bạn mới thử");
    expect(result.recommendations[0].price).toBe(105_000);
    expect(result).not.toHaveProperty("advicePlan");
  });
  it("returns immediately after intent interpretation without a writing call", async () => {
    dependencies.routerChat.mockResolvedValueOnce({content: '{"categories":["canva"],"evidence":"lên visual cho chiến dịch"}'}).mockRejectedValueOnce(new Error("writer timeout"));
    const result = await generateChatResponse({question: "Mình lên visual cho chiến dịch cho shop, có 100k"});
    expect(result.recommendations[0].productId).toBe("canvaprobhf");
    expect(result).toMatchObject({provider: "router", answerStyle: "local"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
  });
  it("rejects a writer that omits the policy or invents a discount", async () => {
    dependencies.routerChat.mockResolvedValueOnce({content: '{"categories":[],"evidence":""}'}).mockResolvedValueOnce({content: '{"message":"Giảm giá 99k, mua ngay {{primary}}","question":""}'});
    const result = await generateChatResponse({question: "ChatGPT dưới 200k"});
    expect(result).toMatchObject({answerStyle: "local"});
    expect(result.answer).not.toContain("99k");
    expect(result.answer).toContain("Không bảo hành");
  });
  it("uses a quoted priority to understand colloquial concerns", async () => {
    dependencies.routerChat.mockResolvedValueOnce({content: JSON.stringify({categories: ["chatgpt"], evidence: "ChatGPT", priority: "reliability", objection: null, preferenceEvidence: "đang làm lại bị văng"})});
    const result = await generateChatResponse({question: "ChatGPT có 200k, chỉ sợ đang làm lại bị văng"});
    expect(result.recommendations[0].productId).toBe("gptapbh30d_ggpay");
  });
  it("ignores a model priority whose evidence was invented", async () => {
    dependencies.routerChat.mockResolvedValueOnce({content: JSON.stringify({categories: ["chatgpt"], evidence: "ChatGPT", priority: "reliability", preferenceEvidence: "ưu tiên bảo hành"})});
    const result = await generateChatResponse({question: "ChatGPT có 200k"});
    expect(result.recommendations[0].productId).toBe("gptapbh1d");
  });
  it("makes only one model call for a known recommendation", async () => {
    await generateChatResponse({question: "ChatGPT dưới 200k"});
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
    expect(dependencies.routerChat.mock.calls[0][1]).toMatchObject({timeoutMs: 2500, reasoningEffort: "low"});
  });
  it("keeps the customer's context without repeatedly sending old catalog answers to the writer", async () => {
    await generateChatResponse({question: "Có bảo hành dài hơn không?", history: [
      {role: "user", content: "AI học tập dưới 150k"},
      {role: "assistant", content: "Link Google AI Pro Jio 18 tháng: 45.000đ. ANCIENT_CATALOG_TEXT"},
    ]});
    const payload = JSON.parse(dependencies.routerChat.mock.calls[0][0][1].content);
    expect(payload.history).toEqual([{role: "user", content: "AI học tập dưới 150k"}]);
    expect(JSON.stringify(payload)).not.toContain("ANCIENT_CATALOG_TEXT");
    expect(payload.intent.budgetMax).toBe(150_000);
    expect(payload.facts.primary).toContain("160.000đ");
  });
  it("passes the writer a customer profile and more user turns without assistant catalog prose", async () => {
    const history = Array.from({length: 12}, (_, index) => ({
      role: index % 2 ? "assistant" as const : "user" as const,
      content: index % 2 ? `CATALOG_PROSE_${index}` : index === 10 ? "Mình muốn dùng thử trước" : `Nhu cầu ${index}`,
    }));
    await generateChatResponse({question: "ChatGPT dưới 200k", history});
    const payload = JSON.parse(dependencies.routerChat.mock.calls[0][0][1].content);
    expect(payload.history).toHaveLength(6);
    expect(payload.history.every((entry: {role: string}) => entry.role === "user")).toBe(true);
    expect(JSON.stringify(payload)).not.toContain("CATALOG_PROSE");
    expect(payload.customerProfile).toEqual(expect.objectContaining({priority: "trial", purpose: expect.any(String)}));
  });
  it("still lets the model answer a factual follow-up in natural mode", async () => {
    const result = await generateChatResponse({question: "Bảo hành bao lâu?", productId: "gptapbh1d"});
    expect(result.answer).toContain("1 ngày");
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
    expect(JSON.parse(dependencies.routerChat.mock.calls[0][0][1].content).facts.primary).toContain("1 ngày");
  });
  it("returns a complete recommendation after at most 800ms if optional wording stalls", async () => {
    vi.useFakeTimers();
    dependencies.routerChat.mockImplementation(() => new Promise(() => {}));
    const pending = generateChatResponse({question: "CapCut dưới 100k trong 1 tháng"});
    await vi.advanceTimersByTimeAsync(800);
    const result = await pending;
    expect(result).toMatchObject({provider: "catalog", fallbackReason: "AI_CHAT_DEADLINE"});
    expect(result.recommendations[0].productId).toBe("capcutpro1mcanhan");
    expect(dependencies.routerChat.mock.calls[0][1].signal.aborted).toBe(true);
    expect(dependencies.routerChat).toHaveBeenCalledTimes(1);
  });
  it.each([100, 500])("returns a valid model answer immediately at %d ms without waiting for the ceiling", async (latency) => {
    vi.useFakeTimers();
    dependencies.routerChat.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, latency));
      return {content: JSON.stringify({message: "Mình giải thích phần bạn đang quan tâm nhé. {{primary}}", question: ""})};
    });
    const started = Date.now();
    const pending = generateChatResponse({question: "Bảo hành bao lâu?", productId: "gptapbh1d"});
    await vi.advanceTimersByTimeAsync(latency);
    const result = await pending;
    expect(result).toMatchObject({answerStyle: "ai", provider: "router"});
    expect(Date.now() - started).toBe(latency);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("can explicitly select fast local answers without losing facts", async () => {
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    const result = await generateChatResponse({question: "Bảo hành bao lâu?", productId: "gptapbh1d"});
    expect(result.answer).toContain("1 ngày");
    expect(dependencies.routerChat).not.toHaveBeenCalled();
  });
  it.each(["Chào shop", "CapCut dưới 100k trong 1 tháng", "ChatGPT dưới 200k"])("does not wait for a stalled router for a known request: %s", async (question) => {
    vi.useFakeTimers();
    vi.stubEnv("AI_CHAT_STYLE", "");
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
