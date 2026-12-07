import {afterEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
describe("router tool and structured output transport", () => {
  it("requests web search and extracts completed tool calls and URL citations", async () => {
    vi.stubEnv("AI_ROUTER_WIRE_API", "responses");
    const fetch = vi.fn().mockResolvedValue(Response.json({output: [
      {type: "web_search_call", status: "completed"},
      {type: "message", content: [{type: "output_text", text: "Feature summary", annotations: [{type: "url_citation", url: "https://www.canva.com/pro/", title: "Canva Pro"}]}]},
    ]}));
    vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    const response = await routerChat([{role: "user", content: "Canva Pro"}], {webSearch: true});
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({tools: [{type: "web_search"}], tool_choice: "required"});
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
  it("reports unsupported web search on the chat-completions wire API", async () => {
    vi.stubEnv("AI_ROUTER_WIRE_API", "chat_completions");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const {routerChat} = await import("./ai-router");
    await expect(routerChat([{role: "user", content: "search"}], {webSearch: true})).rejects.toThrow("AI_WEB_SEARCH_REQUIRES_RESPONSES");
    expect(fetch).not.toHaveBeenCalled();
  });
});
