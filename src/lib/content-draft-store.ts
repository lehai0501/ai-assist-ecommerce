import "server-only";

import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";

export type ContentDraftStatus = "draft" | "approved" | "rejected";

export type ContentDraftRecord = {
  id: string;
  productId: string;
  productName: string;
  channel: string;
  tone: string;
  length: string;
  keywords: string;
  raw: string;
  draft: Record<string, unknown>;
  lockedFacts: Record<string, string | number | null>;
  validation: {passed: boolean; changedKeys: string[]; warnings: string[]};
  status: ContentDraftStatus;
  provider?: string;
  model?: string;
  createdAt: string;
  updatedAt: string;
};

const DRAFTS_FILE = path.join(process.cwd(), "mock-data", "content-drafts.json");
let writeQueue = Promise.resolve();

async function readDrafts(): Promise<ContentDraftRecord[]> {
  try {
    const parsed = JSON.parse(await readFile(DRAFTS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed.filter((item): item is ContentDraftRecord => Boolean(item && typeof item === "object" && typeof item.id === "string")) : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeDrafts(drafts: ContentDraftRecord[]) {
  const task = writeQueue.then(async () => {
    await mkdir(path.dirname(DRAFTS_FILE), {recursive: true});
    const temporary = `${DRAFTS_FILE}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(drafts.slice(0, 50), null, 2)}\n`, "utf8");
    await rename(temporary, DRAFTS_FILE);
  });
  writeQueue = task.catch(() => undefined);
  await task;
}

export async function listContentDrafts() {
  return (await readDrafts()).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function createContentDraft(input: Omit<ContentDraftRecord, "id" | "createdAt" | "updatedAt">) {
  const now = new Date().toISOString();
  const record: ContentDraftRecord = {...input, id: randomUUID(), createdAt: now, updatedAt: now};
  await writeDrafts([record, ...(await readDrafts())]);
  return record;
}

export async function updateContentDraftStatus(id: string, status: ContentDraftStatus) {
  const drafts = await readDrafts();
  const index = drafts.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const updated = {...drafts[index], status, updatedAt: new Date().toISOString()};
  drafts[index] = updated;
  await writeDrafts(drafts);
  return updated;
}
