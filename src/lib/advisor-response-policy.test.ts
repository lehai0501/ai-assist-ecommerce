import {afterEach, describe, expect, it, vi} from "vitest";
import {chatRuntimePolicy, withinChatDeadline} from "./advisor-response-policy";

afterEach(() => {vi.useRealTimers(); vi.unstubAllEnvs();});

describe("chat latency budget", () => {
  it("defaults to natural answers with an eight-second ceiling", () => {
    vi.stubEnv("AI_CHAT_STYLE", "");
    vi.stubEnv("AI_CHAT_TIMEOUT_MS", "");
    expect(chatRuntimePolicy()).toMatchObject({natural: true, timeoutMs: 8000});
  });
  it("uses the chat-only model without changing content studio", () => {
    vi.stubEnv("AI_CHAT_MODEL", "cx/gpt-5.6-luna");
    vi.stubEnv("AI_ROUTER_MODEL", "cx/gpt-reserve");
    expect(chatRuntimePolicy().model).toBe("cx/gpt-5.6-luna");
  });
  it("aborts a stalled provider and settles at the deadline", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const pending = withinChatDeadline((value) => {signal = value; return new Promise(() => {});}, 4000);
    const rejection = expect(pending).rejects.toThrow("AI_CHAT_DEADLINE");
    await vi.advanceTimersByTimeAsync(4000);
    await rejection;
    expect(signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("clears its timeout after success", async () => {
    vi.useFakeTimers();
    expect(await withinChatDeadline(async () => "done", 4000)).toBe("done");
    expect(vi.getTimerCount()).toBe(0);
  });
});
