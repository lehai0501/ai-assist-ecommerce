import {normalize} from "./advisor-language";
import type {advise} from "./advisor-conversation";

export function needsSemanticHelp(answer: ReturnType<typeof advise>, question = "") {
  return /Mình chưa xác định được|Mình chưa rõ bạn muốn hỏi tiếp/.test(answer.answer)
    || (!answer.intent.purpose && answer.needsClarification && normalize(question).split(" ").length >= 5 && !/^(xin chao|cam on|ban la ai)/.test(normalize(question)));
}

export function requestsDetailedWording(question: string) {
  return /\b(phan tich ky|giai thich ky|tu van chi tiet|phan tich chi tiet)\b/.test(normalize(question));
}

export function chatRuntimePolicy() {
  const timeout = Number(process.env.AI_CHAT_TIMEOUT_MS);
  const natural = process.env.AI_CHAT_STYLE !== "fast";
  return {
    model: String(process.env.AI_CHAT_MODEL || process.env.AI_ROUTER_MODEL || process.env.NINE_ROUTER_MODEL || "cx/gpt-5.6-luna").trim(),
    // Natural consultation waits for AI; only the explicit fast demo has a deadline.
    timeoutMs: natural ? null : Number.isFinite(timeout) && timeout > 0 ? Math.max(500, Math.min(2500, timeout)) : 2500,
    natural,
  };
}

export async function withinChatDeadline<T>(work: (signal: AbortSignal) => Promise<T>, timeoutMs: number | null, requestSignal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const signal = requestSignal ? AbortSignal.any([requestSignal, controller.signal]) : controller.signal;
  signal.throwIfAborted();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  try {
    return await Promise.race([
      work(signal),
      new Promise<never>((_, reject) => {
        onAbort = () => reject(signal.reason);
        signal.addEventListener("abort", onAbort, {once: true});
        if (signal.aborted) onAbort();
        if (timeoutMs !== null) timer = setTimeout(() => controller.abort(new Error("AI_CHAT_DEADLINE")), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
}
