import {describe, expect, it, vi} from "vitest";
import {readProductDraftStream} from "./product-draft-progress";

function streamResponse(text: string, byteSize = 7) {
  const bytes = new TextEncoder().encode(text);
  return new Response(new ReadableStream({start(controller) {
    for (let index = 0; index < bytes.length; index += byteSize) controller.enqueue(bytes.slice(index, index + byteSize));
    controller.close();
  }}));
}

describe("product draft progress stream", () => {
  it("handles UTF-8 and JSON split across arbitrary chunks", async () => {
    const report = vi.fn();
    const response = streamResponse([
      JSON.stringify({type: "progress", progress: {stage: "research", message: "Đang tìm nguồn chính thức"}}),
      JSON.stringify({type: "progress", progress: {stage: "writing", message: "Đang viết seat Standard"}}),
      JSON.stringify({type: "result", payload: {success: true, description: "Mô tả tiếng Việt"}}),
    ].join("\n"), 1);
    expect(await readProductDraftStream(response, report)).toEqual({success: true, description: "Mô tả tiếng Việt"});
    expect(report.mock.calls.map(([event]) => event.stage)).toEqual(["research", "writing"]);
    expect(report.mock.calls[0][0].message).toBe("Đang tìm nguồn chính thức");
  });
  it("shows a server error after progress rather than marking the draft complete", async () => {
    const response = streamResponse('{"type":"progress","progress":{"stage":"writing","message":"Writing"}}\n{"type":"error","error":"Không lưu được bản nháp"}\n');
    await expect(readProductDraftStream(response, vi.fn())).rejects.toThrow("Không lưu được bản nháp");
  });
  it("detects a disconnected stream without a final draft", async () => {
    await expect(readProductDraftStream(streamResponse('{"type":"progress","progress":{"stage":"research","message":"Searching"}}\n'), vi.fn())).rejects.toThrow("Kết nối bị ngắt");
  });
});
