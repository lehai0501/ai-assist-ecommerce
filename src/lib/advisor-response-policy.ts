import {normalize} from "./advisor-language";
import type {advise} from "./advisor-conversation";

export function needsSemanticHelp(answer: ReturnType<typeof advise>, question = "") {
  return /Mình chưa xác định được|Mình chưa rõ bạn muốn hỏi tiếp/.test(answer.answer)
    || (!answer.intent.purpose && normalize(question).split(" ").length >= 5 && !/^(xin chao|cam on|ban la ai)/.test(normalize(question)));
}

export function requestsDetailedWording(question: string) {
  return /\b(phan tich ky|giai thich ky|tu van chi tiet|phan tich chi tiet)\b/.test(normalize(question));
}

export function chatRuntimePolicy() {
  const timeout = Number(process.env.AI_CHAT_TIMEOUT_MS);
  return {
    model: String(process.env.AI_CHAT_MODEL || process.env.AI_ROUTER_MODEL || process.env.NINE_ROUTER_MODEL || "cx/gpt-5.6-luna").trim(),
    // This is a ceiling, not a delay: successful model work resolves immediately.
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? Math.max(500, Math.min(2500, timeout)) : 2500,
    natural: process.env.AI_CHAT_STYLE === "natural",
  };
}

export async function withinChatDeadline<T>(work: (signal: AbortSignal) => Promise<T>, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work(controller.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error("AI_CHAT_DEADLINE"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
