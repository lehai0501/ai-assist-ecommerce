"use client";

import {useEffect, useState} from "react";
import {Check, Circle, Clock3, FileCheck2, Globe2, LoaderCircle, Search, TriangleAlert} from "lucide-react";
import type {DraftProgress, DraftStage} from "@/lib/product-draft-progress";

const steps: Array<{id: DraftStage; title: string}> = [
  {id: "catalog", title: "Kiểm tra thông tin và tham khảo shop"},
  {id: "research", title: "Tìm nguồn cho đúng sản phẩm, loại seat"},
  {id: "writing", title: "Viết mô tả và quyền lợi của gói"},
  {id: "saving", title: "Kiểm tra dữ kiện và lưu bản nháp"},
];

export function ProductDraftProgress({updates, startedAt, running, error}: {updates: DraftProgress[]; startedAt: number; running: boolean; error: string}) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [running, startedAt]);
  const current = updates.at(-1);
  const active = steps.findIndex((step) => step.id === current?.stage);
  const completed = !running && !error;
  const sources = updates.findLast((update) => update.sources)?.sources || [];
  const examples = updates.findLast((update) => update.examples)?.examples || [];
  return <section className="draft-progress" aria-label="Tiến trình tạo mô tả">
    <header>
      <div>{error ? <TriangleAlert size={20} /> : completed ? <FileCheck2 size={20} /> : <Search size={20} />}<h3>{error ? "Tạo mô tả bị gián đoạn" : completed ? "Bản nháp đã sẵn sàng" : "Đang tạo mô tả cho bạn"}</h3></div>
      <span aria-live="off"><Clock3 size={14} aria-hidden="true" />{elapsed}s</span>
    </header>
    <ol>{steps.map((step, index) => {
      const done = completed || index < active;
      const working = index === active && running;
      const detail = updates.findLast((update) => update.stage === step.id)?.message;
      return <li key={step.id} data-state={done ? "done" : working ? "active" : "pending"} aria-current={working ? "step" : undefined}>
        <span className="draft-step-icon" aria-hidden="true">{done ? <Check size={17} /> : working ? <LoaderCircle size={17} className="draft-progress-spin" /> : <Circle size={14} />}</span>
        <div><strong>{step.title}</strong><span className="sr-only">{done ? " — Hoàn tất" : working ? " — Đang thực hiện" : " — Chưa thực hiện"}</span>{detail ? <p>{detail}</p> : null}</div>
      </li>;
    })}</ol>
    <p className={running && current ? "sr-only" : "draft-progress-status"} role="status">{error || (completed ? "Bạn có thể sửa nội dung rồi duyệt và đăng bán." : current?.message || "Đang gửi thông tin đến máy chủ...")}</p>
    {running && elapsed >= 15 ? <p className="draft-progress-wait">{current?.stage === "research" ? "AI đang đọc và đối chiếu nguồn cho đúng gói, gồm tính năng, giới hạn và quyền lợi." : current?.stage === "writing" ? "AI đang tổng hợp tính năng và viết bài đầy đủ trong một lượt. Bạn có thể tiếp tục chờ tại đây." : "Đang xử lý thông tin sản phẩm. Tiến trình sẽ cập nhật khi chuyển bước."}</p> : null}
    {sources.length ? <div className="draft-progress-sources"><h4><Globe2 size={16} />Nguồn đã nhận</h4><ul>{sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{new URL(source.url).hostname}</a></li>)}</ul></div> : null}
    {examples.length ? <details><summary>Đang tham khảo cách viết từ {examples.length} sản phẩm trong shop</summary><ul>{examples.map((name) => <li key={name}>{name}</li>)}</ul></details> : null}
  </section>;
}
