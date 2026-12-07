import "server-only";

import {randomUUID} from "node:crypto";
import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";
import {validateGeneratedDraftFacts} from "./content-studio";
import {parseProductDescription, ProductInputError} from "./product-input";
import type {Product} from "./types";
import type {ProductResearch} from "./product-research-types";
import type {SourceCitation} from "./product-description";

export type ProductDraft = {
  id: string;
  product: Product;
  description: string;
  details: string;
  status: "draft" | "published";
  createdAt: string;
  research?: ProductResearch;
  citations?: SourceCitation[];
};

const file = path.join(process.cwd(), "mock-data", "product-workspace.json");
let queue: Promise<unknown> = Promise.resolve();

async function readDrafts(): Promise<ProductDraft[]> {
  try {
    const data: unknown = JSON.parse(await readFile(file, "utf8"));
    if (!Array.isArray(data)) throw new Error("PRODUCT_WORKSPACE_INVALID");
    // Older creator drafts stored usage instructions in policy, not warranty terms.
    return (data as ProductDraft[]).map((draft) => ({...draft, product: {...draft.product, warrantyPolicy: draft.product.warrantyPolicy ?? ""}}));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

// Serialize the whole read/modify/write so concurrent saves cannot lose products.
function update<T>(mutate: (drafts: ProductDraft[]) => T) {
  const task = queue.then(async () => {
    const drafts = await readDrafts();
    const result = mutate(drafts);
    await mkdir(path.dirname(file), {recursive: true});
    const temporary = `${file}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(drafts, null, 2) + "\n", "utf8");
    await rename(temporary, file);
    return result;
  });
  queue = task.catch(() => undefined);
  return task;
}

export function saveNewProductDraft(product: Product, content: {description: string; details: string; research?: ProductResearch; citations?: SourceCitation[]}) {
  const record: ProductDraft = {id: randomUUID(), product, ...parseProductDescription(content), research: content.research, citations: content.citations, status: "draft", createdAt: new Date().toISOString()};
  return update((drafts) => { drafts.push(record); return record; });
}

export function publishNewProduct(id: string, input: unknown) {
  const content = parseProductDescription(input);
  return update((drafts) => {
    const draft = drafts.find((item) => item.id === id);
    if (!draft) throw new ProductInputError("Không tìm thấy bản nháp. Hãy tạo lại mô tả.");
    // A retry after a lost response returns the same product without duplicating it.
    if (draft.status === "published") return draft.product;
    const validation = validateGeneratedDraftFacts(draft.product, content);
    if (!validation.passed) throw new ProductInputError(validation.warnings.join(" "));
    draft.product = {...draft.product, ...content};
    draft.description = content.description;
    draft.details = content.details;
    draft.status = "published";
    return draft.product;
  });
}

export async function getPublishedProducts() {
  return (await readDrafts()).filter((draft) => draft.status === "published").map((draft) => draft.product);
}
