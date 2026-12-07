export type AdvisorStage = "context" | "selection" | "writing" | "validation";
export type AdvisorProgress = {stage: AdvisorStage; message: string};
export type ReportAdvisorProgress = (progress: AdvisorProgress) => void;
export type AdvisorRun = {startedAt: number; finishedAt?: number; failed?: boolean; steps: AdvisorProgress[]};

export async function readAdvisorStream<T>(response: Response, onProgress: ReportAdvisorProgress): Promise<T> {
  if (!response.body) throw new Error("CHAT_STREAM_MISSING");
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
        else if (event.type === "error") throw new Error(event.errorCode || "CHAT_UNAVAILABLE");
      }
      if (done) throw new Error("CHAT_STREAM_INTERRUPTED");
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
