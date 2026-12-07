"use client";

import {useEffect, useState} from "react";
import {Check, CircleAlert, LoaderCircle} from "lucide-react";
import type {AdvisorRun, AdvisorStage} from "@/lib/advisor-progress";

const titles: Record<AdvisorStage, [string, string]> = {
  context: ["Đọc nhu cầu và hội thoại", "Read needs and conversation"],
  selection: ["Đối chiếu các gói phù hợp", "Match suitable plans"],
  writing: ["AI soạn lời tư vấn", "AI composes advice"],
  validation: ["Kiểm tra dữ kiện", "Check product facts"],
};

export function AdvisorProgressView({run, vietnamese}: {run: AdvisorRun; vietnamese: boolean}) {
  const [now, setNow] = useState(run.startedAt);
  useEffect(() => {
    if (run.finishedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [run.startedAt, run.finishedAt]);
  const seconds = Math.max(0, Math.floor(((run.finishedAt ?? now) - run.startedAt) / 1000));
  const title = run.failed ? (vietnamese ? "Tư vấn bị gián đoạn" : "Advice interrupted")
    : run.finishedAt ? (vietnamese ? "Đã xử lý câu hỏi" : "Question processed")
      : (vietnamese ? "Đang chuẩn bị câu trả lời" : "Preparing your answer");
  const steps = <ol>{run.steps.map((step, index) => {
    const last = index === run.steps.length - 1;
    const failed = last && run.failed;
    const active = last && !run.finishedAt;
    const Icon = failed ? CircleAlert : active ? LoaderCircle : Check;
    return <li key={step.stage} className={failed ? "failed" : active ? "active" : "done"} aria-current={active ? "step" : undefined}>
      <Icon size={15} aria-hidden="true" />
      <div><strong>{titles[step.stage][vietnamese ? 0 : 1]}</strong><small>{failed ? (vietnamese ? "Chưa hoàn tất. Bạn có thể thử lại." : "Not completed. Please retry.") : active ? (vietnamese ? step.message : "Working on this step...") : (vietnamese ? "Hoàn tất" : "Completed")}</small></div>
    </li>;
  })}</ol>;
  return <div className="advisor-progress">
    {run.finishedAt ? <details><summary>{title}<time>{seconds}s</time></summary>{steps}</details>
      : <><header><strong>{title}</strong><time aria-hidden="true">{seconds}s</time></header><div role="status" aria-live="polite">{run.steps.length ? steps : <p>{vietnamese ? "Đang kết nối với trợ lý..." : "Connecting to the assistant..."}</p>}</div></>}
  </div>;
}
