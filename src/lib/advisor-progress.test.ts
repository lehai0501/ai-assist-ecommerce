import {describe, expect, it, vi} from "vitest";
import {readAdvisorStream} from "./advisor-progress";

function response(events: unknown[]) {
  const bytes = new TextEncoder().encode(events.map((event) => JSON.stringify(event)).join("\n"));
  return new Response(new ReadableStream({start(output) {
    for (const byte of bytes) output.enqueue(new Uint8Array([byte]));
    output.close();
  }}));
}

describe("advisor progress stream", () => {
  it("preserves Vietnamese across split bytes and ignores heartbeats", async () => {
    const report = vi.fn();
    const progress = {stage: "writing", message: "Đang soạn lời tư vấn"};
    const payload = {success: true, answer: "Bảo hành 30 ngày"};
    expect(await readAdvisorStream(response([{type: "progress", progress}, {type: "heartbeat"}, {type: "result", payload}]), report)).toEqual(payload);
    expect(report).toHaveBeenCalledExactlyOnceWith(progress);
  });
  it("does not treat server errors as completed answers", async () => {
    await expect(readAdvisorStream(response([{type: "error", errorCode: "CHAT_UNAVAILABLE"}]), vi.fn())).rejects.toThrow("CHAT_UNAVAILABLE");
  });
  it("rejects interrupted streams even after progress", async () => {
    await expect(readAdvisorStream(response([{type: "progress", progress: {stage: "writing"}}]), vi.fn())).rejects.toThrow("CHAT_STREAM_INTERRUPTED");
  });
});
