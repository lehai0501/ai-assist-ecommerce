import {afterEach, describe, expect, it, vi} from "vitest";
import {chatRuntimePolicy, withinChatDeadline} from "./advisor-response-policy";

afterEach(() => {vi.useRealTimers(); vi.unstubAllEnvs();});

describe("chat latency budget", () => {
  it("waits for natural consultation without an automatic deadline", () => {
    vi.stubEnv("AI_CHAT_STYLE", "");
    vi.stubEnv("AI_CHAT_TIMEOUT_MS", "");
    expect(chatRuntimePolicy()).toMatchObject({natural: true, timeoutMs: null});
  });
  it("caps oversized timeouts and keeps fast mode's short deadline", () => {
    vi.stubEnv("AI_CHAT_TIMEOUT_MS", "60000");
    vi.stubEnv("AI_CHAT_STYLE", "natural");
    expect(chatRuntimePolicy()).toMatchObject({natural: true, timeoutMs: null});
    vi.stubEnv("AI_CHAT_STYLE", "fast");
    expect(chatRuntimePolicy()).toMatchObject({natural: false, timeoutMs: 2500});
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
  it("keeps waiting beyond old deadlines and still cancels on disconnect", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    let received: AbortSignal | undefined;
    const pending = withinChatDeadline(async (signal) => {received = signal; return new Promise(() => {});}, null, controller.signal);
    const rejection = expect(pending).rejects.toMatchObject({name: "AbortError"});
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(received?.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    controller.abort();
    await rejection;
    expect(received?.aborted).toBe(true);
  });
});
