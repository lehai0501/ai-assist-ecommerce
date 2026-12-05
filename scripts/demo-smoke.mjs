const baseUrl = String(process.env.DEMO_BASE_URL || "http://127.0.0.1:4173").replace(/\/$/, "");

async function request(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {...init, signal: AbortSignal.timeout(120_000)});
  const text = await response.text();
  let payload = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`${path} returned non-JSON response (${response.status})`);
  }
  if (!response.ok) throw new Error(`${path} failed with ${response.status}: ${payload.errorCode || payload.error || "unknown error"}`);
  return {response, payload};
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const status = await request("/api/store/status");
assert(status.payload.aiMode === "router", `Expected router mode, got ${status.payload.aiMode}`);
assert(status.payload.aiRouterConfigured === true, "9router base URL is not configured");
console.log(`status: router/${status.payload.aiRouterModel}`);

const chat = await request("/api/chat", {
  method: "POST",
  headers: {"Content-Type": "application/json"},
  body: JSON.stringify({question: "Can cong cu dung video TikTok duoi 100k trong 1 thang"}),
});
assert(chat.payload.provider === "router", `Chat provider is ${chat.payload.provider}`);
assert(chat.payload.intent?.budgetMax === 100000, "Chat budget extraction failed");
assert(chat.payload.intent?.durationMonths === 1, "Chat duration extraction failed");
assert(Array.isArray(chat.payload.recommendations) && chat.payload.recommendations.length > 0, "Chat returned no recommendations");
console.log(`chat: ${chat.payload.provider}, ${chat.payload.recommendations[0].productId}`);

const login = await request("/api/admin/login", {
  method: "POST",
  headers: {"Content-Type": "application/json"},
  body: JSON.stringify({email: "admin@shop-premium.demo", password: "AdminDemo2026!"}),
});
const setCookie = login.response.headers.get("set-cookie");
assert(setCookie, "Admin login did not return a session cookie");

const content = await request("/api/generate-content", {
  method: "POST",
  headers: {"Content-Type": "application/json", Cookie: setCookie.split(";")[0]},
  body: JSON.stringify({
    productId: chat.payload.recommendations[0].productId,
    keywords: "TikTok, creator, video ngan",
    tone: "tre-trung",
    channel: "facebook",
    length: "ngan",
  }),
});
assert(content.payload.provider === "router", `Content provider is ${content.payload.provider}`);
assert(content.payload.validation?.passed === true, "Content validation did not pass");
assert(content.payload.lockedFacts?.price, "Content response is missing locked facts");
console.log(`content: ${content.payload.provider}/${content.payload.model || "router"}, validation passed`);

console.log("demo smoke: PASS");
