import {afterEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.resetModules(); });
describe("router tool and structured output transport", () => {
  it("disables product deadlines while preserving caller cancellation and ordinary chat timeouts", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetch = vi.fn().mockImplementation(async () => Response.json({output: [{type: "message", content: [{type: "output_text", text: "Done"}]}]}));
    vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    await routerChat([{role: "user", content: "research"}], {timeoutMs: null, webSearch: true});
    expect(timeout).not.toHaveBeenCalled();
    expect(fetch.mock.calls[0][1].signal).toBeUndefined();
    expect(fetch.mock.calls[0][1].dispatcher).toBeDefined();
    const controller = new AbortController();
    await routerChat([{role: "user", content: "write"}], {timeoutMs: null, signal: controller.signal});
    expect(fetch.mock.calls[1][1].signal).toBe(controller.signal);
    expect(timeout).not.toHaveBeenCalled();
    await routerChat([{role: "user", content: "chat"}]);
    expect(timeout).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[2][1]).not.toHaveProperty("dispatcher");
  });
  it("requests web search and extracts completed tool calls and URL citations", async () => {
    vi.stubEnv("AI_ROUTER_WIRE_API", "responses");
    const fetch = vi.fn().mockResolvedValue(Response.json({output: [
      {type: "web_search_call", status: "completed"},
      {type: "message", content: [{type: "output_text", text: "Feature summary", annotations: [{type: "url_citation", url: "https://www.canva.com/pro/", title: "Canva Pro"}]}]},
    ]}));
    vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    const response = await routerChat([{role: "user", content: "Canva Pro"}], {webSearch: true});
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({tools: [{type: "web_search", search_context_size: "low"}], tool_choice: "required", max_tool_calls: 1});
    expect(response).toMatchObject({webSearchPerformed: true, webSources: [{url: "https://www.canva.com/pro/", title: "Canva Pro"}]});
  });
  it("adds JSON schema for description generation without changing ordinary calls", async () => {
    vi.stubEnv("AI_ROUTER_WIRE_API", "responses");
    const fetch = vi.fn().mockImplementation(async () => Response.json({output: [{type: "message", content: [{type: "output_text", text: "{}"}]}]}));
    vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    await routerChat([{role: "user", content: "write"}], {schema: {name: "test", schema: {type: "object"}}});
    expect(JSON.parse(fetch.mock.calls[0][1].body).text.format).toMatchObject({type: "json_schema", strict: true, name: "test"});
    await routerChat([{role: "user", content: "chat"}]);
    const ordinary = JSON.parse(fetch.mock.calls[1][1].body);
    expect(ordinary).not.toHaveProperty("tools");
    expect(ordinary).not.toHaveProperty("text");
  });
  it("gives research a larger bounded search budget without changing ordinary calls", async () => {
    const fetch = vi.fn().mockImplementation(async () => Response.json({output: [{type: "message", content: [{type: "output_text", text: "Research"}]}]}));
    vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    await routerChat([{role: "user", content: "research"}], {webSearch: true, webSearchMaxCalls: 3, webSearchContextSize: "medium", reasoningEffort: "medium"});
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({tools: [{type: "web_search", search_context_size: "medium"}], max_tool_calls: 3, reasoning: {effort: "medium"}});
    await routerChat([{role: "user", content: "chat"}]);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).not.toHaveProperty("max_tool_calls");
  });
  it("reads source metadata from completed search actions when annotations are absent", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({output: [
      {type: "web_search_call", status: "completed", action: {sources: [{url: "https://help.openai.com/", title: "OpenAI"}, {url: "https://help.openai.com/"}]}},
      {type: "web_search_call", status: "failed", action: {sources: [{url: "https://failed.example/"}]}},
      {type: "message", content: [{type: "output_text", text: "A summary with https://invented.example/"}]},
    ]})));
    const {routerChat} = await import("./ai-router");
    const response = await routerChat([{role: "user", content: "search"}], {webSearch: true});
    expect(response.webSources).toEqual([{url: "https://help.openai.com/", title: "OpenAI"}]);
  });
  it("does not disguise a response body timeout as empty model output", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ok: true, json: async () => {throw new DOMException("Timed out", "TimeoutError");}}));
    const {routerChat} = await import("./ai-router");
    await expect(routerChat([{role: "user", content: "search"}], {webSearch: true})).rejects.toMatchObject({name: "TimeoutError"});
  });
  it("reports unsupported web search on the chat-completions wire API", async () => {
    vi.stubEnv("AI_ROUTER_WIRE_API", "chat_completions");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    await expect(routerChat([{role: "user", content: "search"}], {webSearch: true})).rejects.toThrow("AI_WEB_SEARCH_REQUIRES_RESPONSES");
    expect(fetch).not.toHaveBeenCalled();
  });
});
