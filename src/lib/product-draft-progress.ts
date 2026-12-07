export type DraftStage = "catalog" | "research" | "writing" | "saving";
export type DraftProgress = {
  stage: DraftStage;
  message: string;
  sources?: Array<{title: string; url: string}>;
  examples?: string[];
};
export type ReportDraftProgress = (progress: DraftProgress) => void;

export async function readProductDraftStream<T>(response: Response, onProgress: ReportDraftProgress): Promise<T> {
  if (!response.body) throw new Error("Không nhận được tiến trình. Thông tin đã nhập vẫn được giữ, hãy thử lại.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const {value, done} = await reader.read();
      buffer += decoder.decode(value, {stream: !done});
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      if (done && buffer.trim()) lines.push(buffer);
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type === "progress") onProgress(event.progress);
        else if (event.type === "result") return event.payload as T;
        else if (event.type === "error") throw new Error(event.error || "Không tạo được bản nháp. Hãy thử lại.");
      }
      if (done) throw new Error("Kết nối bị ngắt trước khi nhận bản nháp. Thông tin đã nhập vẫn được giữ, hãy thử lại.");
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
