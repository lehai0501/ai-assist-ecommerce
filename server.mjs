import {createServer} from "node:http";
import {readFile, stat} from "node:fs/promises";
import {extname, join, normalize, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const model = process.env.LEHAI_AI_MODEL || "gpt-4o-mini";
const apiBaseUrl = (process.env.LEHAI_AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");

async function loadProducts() {
  const source = await readFile(join(root, "data.js"), "utf8");
  const context = {window: {}};
  vm.runInNewContext(`${source}\nwindow.DEMO_DATA = {products, categories, banners};`, context);
  return context.window.DEMO_DATA.products;
}

function plain(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function tokens(value) {
  return new Set(plain(value).split(/[^a-z0-9]+/).filter((token) => token.length > 1));
}

function productText(product) {
  return [product.name, product.category, product.description, product.details, product.duration, product.warranty, product.policy, ...product.usage, ...product.faq.flatMap((item) => [item.q, item.a])].join(" ");
}

function retrieve(products, question, productId) {
  const queryTokens = tokens(question);
  return products.map((product) => {
    let score = product.id === productId ? 100 : 0;
    for (const token of queryTokens) if (tokens(productText(product)).has(token)) score += 1;
    return {product, score};
  }).sort((a, b) => b.score - a.score).slice(0, 4).map(({product}) => product);
}

function contextFor(products) {
  return products.map((product) => [
    `SẢN PHẨM: ${product.name}`,
    `Danh mục: ${product.category}`,
    `Giá: ${product.price} VND`,
    `Thời hạn: ${product.duration}`,
    `Bảo hành: ${product.warranty}`,
    `Tình trạng: ${product.availability}`,
    `Mô tả: ${product.description}`,
    `Chi tiết: ${product.details}`,
    `Hướng dẫn: ${product.usage.join(" | ")}`,
    `Chính sách: ${product.policy}`,
    `FAQ: ${product.faq.map((item) => `${item.q} => ${item.a}`).join(" | ")}`
  ].join("\n")).join("\n\n---\n\n");
}

async function callOpenAI(input, schema = null) {
  if (!process.env.LEHAI_AI_API_KEY) throw new Error("LEHAI_AI_API_KEY chưa được cấu hình trên server.");
  const body = {model, input};
  if (schema) body.text = {format: {type: "json_schema", name: "normalized_product_content", strict: true, schema}};
  const response = await fetch(`${apiBaseUrl}/responses`, {method: "POST", headers: {"Content-Type": "application/json", Authorization: `Bearer ${process.env.LEHAI_AI_API_KEY}`}, body: JSON.stringify(body)});
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message || "OpenAI API request failed.");
  return (payload.output || []).flatMap((item) => item.content || []).filter((item) => item.type === "output_text").map((item) => item.text).join("\n").trim();
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

function json(response, status, payload) {
  response.writeHead(status, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"});
  response.end(JSON.stringify(payload));
}

async function handleChat(response, body, products) {
  const question = String(body.question || "").trim();
  if (!question) return json(response, 400, {error: "Câu hỏi không được để trống."});
  const selected = retrieve(products, question, body.productId);
  const answer = await callOpenAI([
    {role: "system", content: "Bạn là trợ lý chăm sóc khách hàng bằng tiếng Việt. Chỉ được dùng thông tin trong CONTEXT. Không được đoán hoặc bịa giá, thời hạn, bảo hành, tồn kho, chính sách hay hướng dẫn. Nếu CONTEXT không đủ, nói rõ chưa có thông tin và đề nghị khách liên hệ shop. Trả lời ngắn gọn, nêu đúng sản phẩm và không tự thêm cam kết."},
    {role: "user", content: `CONTEXT:\n${contextFor(selected)}\n\nCÂU HỎI:\n${question}`}
  ]);
  return json(response, 200, {answer, retrievedProducts: selected.map((product) => product.id)});
}

async function handleNormalize(response, body, products) {
  const selected = products.find((product) => product.id === body.productId) || products[0];
  const raw = String(body.raw || "").trim() || selected.description;
  const context = contextFor([selected]);
  const schema = {type: "object", properties: {title: {type: "string"}, shortDescription: {type: "string"}, introduction: {type: "string"}, usage: {type: "array", items: {type: "string"}}, warnings: {type: "array", items: {type: "string"}}, faq: {type: "array", items: {type: "object", properties: {question: {type: "string"}, answer: {type: "string"}}, required: ["question", "answer"], additionalProperties: false}}}, required: ["title", "shortDescription", "introduction", "usage", "warnings", "faq"], additionalProperties: false};
  const content = await callOpenAI([
    {role: "system", content: "Bạn là biên tập viên nội dung sản phẩm. Viết bằng tiếng Việt, rõ ràng, đồng nhất, không phóng đại. Chỉ dùng dữ kiện trong CONTEXT và nội dung thô. Không được thay đổi hoặc tự suy đoán giá, thời hạn, bảo hành, tình trạng hay cách giao hàng. Trả về JSON hợp lệ với đúng các key: title, shortDescription, introduction, usage (mảng chuỗi), warnings (mảng chuỗi), faq (mảng object có question và answer). Nếu dữ liệu không có, dùng câu yêu cầu người bán bổ sung thay vì bịa."},
    {role: "user", content: `CONTEXT SẢN PHẨM:\n${context}\n\nNỘI DUNG THÔ CỦA NGƯỜI BÁN:\n${raw}`}
  ], schema);
  let draft;
  try { draft = JSON.parse(content); } catch { throw new Error("AI trả về JSON không hợp lệ."); }
  if (!draft || typeof draft !== "object") throw new Error("AI không tạo được bản nháp.");
  return json(response, 200, {draft: {title: String(draft.title || selected.name), shortDescription: String(draft.shortDescription || selected.description), introduction: String(draft.introduction || selected.details), usage: Array.isArray(draft.usage) ? draft.usage.map(String) : selected.usage, warnings: Array.isArray(draft.warnings) ? draft.warnings.map(String) : [], faq: Array.isArray(draft.faq) ? draft.faq.map((item) => ({question: String(item.question || ""), answer: String(item.answer || "")})) : [], lockedFacts: {price: selected.price, duration: selected.duration, warranty: selected.warranty, availability: selected.availability}}});
}

async function serveStatic(response, pathname) {
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = resolve(join(root, normalize(requested)));
  if (relative(root, filePath).startsWith("..")) return response.writeHead(403).end();
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("not file");
    const contentType = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8"}[extname(filePath)] || "application/octet-stream";
    response.writeHead(200, {"Content-Type": contentType, "Cache-Control": "no-store"});
    response.end(await readFile(filePath));
  } catch { response.writeHead(404, {"Content-Type": "text/plain; charset=utf-8"}).end("Not found"); }
}

const products = await loadProducts();
createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    if (request.method === "POST" && url.pathname === "/api/chat") return await handleChat(response, await readJson(request), products);
    if (request.method === "POST" && url.pathname === "/api/normalize-content") return await handleNormalize(response, await readJson(request), products);
    if (request.method === "GET") return await serveStatic(response, url.pathname);
    return json(response, 405, {error: "Method not allowed"});
  } catch (error) {
    console.error(error);
    return json(response, 503, {error: error instanceof Error ? error.message : "AI service chưa sẵn sàng."});
  }
}).listen(port, "127.0.0.1", () => console.log(`AI demo server listening on http://127.0.0.1:${port}`));
