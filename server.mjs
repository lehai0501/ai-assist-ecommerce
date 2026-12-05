import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {extname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";
import {extractIntent, recommendProducts, toRecommendation, normalizeText} from "./recommendation.js";
import {generateContentDraft, validateContentOptions} from "./content-generation.js";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const PUBLIC_FILES = new Set([
  "index.html", "product.html", "search.html", "cart.html", "checkout.html", "lookup.html", "order.html",
  "account.html", "profile.html", "admin.html", "styles.css", "data.js", "store.js", "storefront-app.js",
  "chat-ui.js", "admin.js", "content-generation.js"
]);
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8"
};

async function loadProducts() {
  const source = await readFile(join(root, "data.js"), "utf8");
  const context = {window: {}};
  vm.runInNewContext(source, context);
  return context.window.DEMO_DATA.products;
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new SyntaxError("Expected a JSON object");
  return body;
}

function json(response, status, payload) {
  response.writeHead(status, {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"});
  response.end(JSON.stringify(payload));
}

function factualAnswer(question, product) {
  const normalized = normalizeText(question);
  if (/bao hanh/.test(normalized)) return `${product.name} có bảo hành ${product.warranty}. ${product.policy}`;
  if (/\b(?:gia|bao nhieu tien)\b/.test(normalized)) return `${product.name} có giá demo ${product.price.toLocaleString("vi-VN")}đ.`;
  if (/thoi han|bao lau|may thang|may ngay/.test(normalized)) return `${product.name} có thời hạn ${product.duration}.`;
  if (/con hang|ton kho|tinh trang/.test(normalized)) return `${product.name} hiện ở trạng thái ${product.availability}, số lượng mẫu còn ${product.stock}.`;
  if (/huong dan|su dung|kich hoat/.test(normalized)) return `${product.name}: ${product.usage.join(" ")}`;
  return "";
}

const CONSTRAINT_ONLY = /^(?:(?:minh|toi) (?:chi )?co |(?:vay )?con |the )?(?:ngan sach |budget |duoi |toi da |tam |khoang |dung |goi |trong |thoi han )?(?:\d+(?: \d+)*|mot|ba)(?: ?(?:k|d|dong|vnd|nghin|ngan|tr|trieu|ngay|thang|nam))?(?: thoi| nha| a| thi sao| duoc khong)*$/;
const CONTEXT_REFERENCE = /^(?:cai nao|goi nao|loai nao) (?:re|tot|phu hop|con hang)|^(?:ca nam|dai han|ngan han)(?: thoi| thi sao)?$/;

function conversationIntent(question, history) {
  const previous = Array.isArray(history) ? history.slice(-8)
    .filter((entry) => entry?.role === "user" && typeof entry.content === "string" && entry.content.length <= 300)
    .map(({content}) => content) : [];
  let intent = extractIntent("");
  for (const message of [...previous, question]) {
    const current = extractIntent(message);
    const normalized = normalizeText(message);
    const clauses = message.split(/,\s+(?=\p{L})|\s+và\s+/iu).map(normalizeText);
    if (clauses.every((clause) => CONSTRAINT_ONLY.test(clause) || CONTEXT_REFERENCE.test(clause))) {
      intent = {
        purpose: intent.purpose,
        budgetMax: current.budgetMax ?? intent.budgetMax,
        durationMonths: current.durationMonths ?? intent.durationMonths
      };
    } else if (normalized) {
      intent = current;
    }
  }
  return intent;
}

function buildChatPayload(body, products) {
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return {status: 400, payload: {error: "Câu hỏi không được để trống."}};
  if (question.length > 300) return {status: 400, payload: {error: "Câu hỏi tối đa 300 ký tự."}};

  const intent = conversationIntent(question, body.history);
  const exactProduct = body.productId ? products.find((product) => product.id === body.productId) : null;
  if (body.productId && !exactProduct) return {status: 404, payload: {error: "Không tìm thấy sản phẩm trong catalog."}};
  const recommendationCatalog = exactProduct ? [exactProduct] : products;
  const matches = intent.purpose || exactProduct
    ? recommendProducts(recommendationCatalog, {...intent, question: intent.purpose, productId: body.productId})
    : [];
  const exactAnswer = exactProduct ? factualAnswer(question, exactProduct) : "";
  const recommendations = matches.map(toRecommendation);
  if (/^(?:cai nao|goi nao|loai nao) re/.test(normalizeText(question))) {
    recommendations.sort((left, right) => left.price - right.price);
  }

  if (!recommendations.length && !exactAnswer) {
    const clarifyingQuestion = intent.purpose && (intent.budgetMax !== null || intent.durationMonths !== null)
      ? "Mình chưa tìm được gói phù hợp với các điều kiện trên. Bạn muốn điều chỉnh ngân sách hay thời hạn?"
      : "Bạn cần sản phẩm cho mục đích gì, ngân sách bao nhiêu và muốn dùng trong bao lâu?";
    return {
      status: 200,
      payload: {
        answer: clarifyingQuestion,
        intent,
        recommendations: [],
        needsClarification: true,
        clarifyingQuestion
      }
    };
  }

  const comparison = /\b(so sanh|nen chon|hay|vs|versus|tot hon)\b/.test(normalizeText(intent.purpose));
  let answer = exactAnswer;
  if (!answer && comparison) {
    const facts = recommendations.map(({name, price, duration}) => `${name} giá ${price.toLocaleString("vi-VN")}đ, thời hạn ${duration}`);
    answer = recommendations.length === 1 ? `Có một gói phù hợp trong các lựa chọn bạn nêu. ${facts[0]}.` : `${facts.join(". ")}.`;
  }
  if (!answer) answer = `Mình tìm thấy ${recommendations.length} lựa chọn phù hợp. ${recommendations[0].name} đang khớp nhu cầu nhất.`;

  return {
    status: 200,
    payload: {
      answer,
      intent,
      recommendations,
      needsClarification: false,
      clarifyingQuestion: ""
    }
  };
}

function buildContentPayload(body, products) {
  const product = products.find((item) => item.id === body.productId);
  if (!product) return {status: 404, payload: {error: "Không tìm thấy sản phẩm trong catalog."}};
  const error = validateContentOptions(body);
  if (error) return {status: 400, payload: {error}};
  return {status: 200, payload: generateContentDraft(product, body)};
}

async function serveStatic(response, pathname) {
  const requested = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!PUBLIC_FILES.has(requested)) return response.writeHead(404).end("Not found");
  const contents = await readFile(join(root, requested));
  response.writeHead(200, {"Content-Type": CONTENT_TYPES[extname(requested)], "Cache-Control": "no-store"});
  response.end(contents);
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
      if (error instanceof SyntaxError) return json(response, 400, {error: "Nội dung yêu cầu phải là đối tượng JSON hợp lệ."});
      console.error(error);
      return json(response, 503, {error: "Dịch vụ demo chưa sẵn sàng."});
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
