import {createServer} from "node:http";
import {readFile, stat} from "node:fs/promises";
import {extname, join, normalize, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";
import {extractIntent, recommendProducts, toRecommendation, normalizeText} from "./recommendation.js";
import {generateContentDraft} from "./content-generation.js";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4173);

async function loadProducts() {
  const source = await readFile(join(root, "data.js"), "utf8");
  const context = {window: {}};
  vm.runInNewContext(`${source}\nwindow.DEMO_DATA = {products, categories, banners};`, context);
  return context.window.DEMO_DATA.products;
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

function factualAnswer(question, product) {
  const normalized = normalizeText(question);
  if (/bao hanh/.test(normalized)) return `${product.name} có bảo hành ${product.warranty}. ${product.policy}`;
  if (/gia|bao nhieu tien/.test(normalized)) return `${product.name} có giá demo ${product.price.toLocaleString("vi-VN")}đ.`;
  if (/thoi han|bao lau|may thang|may ngay/.test(normalized)) return `${product.name} có thời hạn ${product.duration}.`;
  if (/con hang|ton kho|tinh trang/.test(normalized)) return `${product.name} hiện ở trạng thái ${product.availability}, số lượng mẫu còn ${product.stock}.`;
  if (/huong dan|su dung|kich hoat/.test(normalized)) return `${product.name}: ${product.usage.join(" ")}`;
  return "";
}

function buildChatPayload(body, products) {
  const question = String(body.question || "").trim();
  if (!question) return {status: 400, payload: {error: "Câu hỏi không được để trống."}};

  const intent = extractIntent(question, body);
  const exactProduct = body.productId ? products.find((product) => product.id === body.productId) : null;
  const recommendationCatalog = exactProduct ? [exactProduct] : products;
  const matches = recommendProducts(recommendationCatalog, {question, productId: body.productId}, 3);
  const exactAnswer = exactProduct ? factualAnswer(question, exactProduct) : "";
  const recommendations = matches.map(toRecommendation);

  if (!recommendations.length) {
    const clarifyingQuestion = "Bạn cần sản phẩm cho mục đích gì, ngân sách bao nhiêu và muốn dùng trong bao lâu?";
    return {
      status: 200,
      payload: {
        answer: clarifyingQuestion,
        intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths: intent.durationMonths},
        recommendations: [],
        needsClarification: true,
        clarifyingQuestion
      }
    };
  }

  const answer = exactAnswer || (recommendations.length === 1
    ? `${recommendations[0].name} là lựa chọn phù hợp nhất theo dữ liệu catalog hiện tại.`
    : `Mình tìm thấy ${recommendations.length} lựa chọn phù hợp. ${recommendations[0].name} đang khớp nhu cầu nhất.`);

  return {
    status: 200,
    payload: {
      answer,
      intent: {purpose: intent.purpose, budgetMax: intent.budgetMax, durationMonths: intent.durationMonths},
      recommendations,
      needsClarification: false,
      clarifyingQuestion: ""
    }
  };
}

function buildContentPayload(body, products) {
  const product = products.find((item) => item.id === body.productId);
  if (!product) return {status: 404, payload: {error: "Không tìm thấy sản phẩm trong catalog."}};
  return {status: 200, payload: generateContentDraft(product, body)};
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
  } catch {
    response.writeHead(404, {"Content-Type": "text/plain; charset=utf-8"}).end("Not found");
  }
}

export function createDemoServer(products) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
      if (request.method === "POST" && url.pathname === "/api/chat") {
        const result = buildChatPayload(await readJson(request), products);
        return json(response, result.status, result.payload);
      }
      if (request.method === "POST" && ["/api/generate-content", "/api/normalize-content"].includes(url.pathname)) {
        const result = buildContentPayload(await readJson(request), products);
        return json(response, result.status, result.payload);
      }
      if (request.method === "GET") return await serveStatic(response, url.pathname);
      return json(response, 405, {error: "Method not allowed"});
    } catch (error) {
      console.error(error);
      return json(response, 503, {error: error instanceof Error ? error.message : "Dịch vụ demo chưa sẵn sàng."});
    }
  });
}

export {buildChatPayload, buildContentPayload, loadProducts};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const products = await loadProducts();
  createDemoServer(products).listen(port, "127.0.0.1", () => {
    console.log(`AI demo server listening on http://127.0.0.1:${port}`);
  });
}
