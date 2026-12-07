import assert from "node:assert/strict";

const base = String(process.env.DEMO_BASE_URL || "http://127.0.0.1:4173").replace(/\/$/, "");
const latencyLimit = Number(process.env.ADVISOR_MAX_LATENCY_MS || 0);
const scenarios = [
  [
    ["Mình cần mua AI", (r) => assert.equal(r.recommendations.length, 0)],
    ["Dùng học tập nhé", (r) => { assert.equal(r.recommendations.length, 0); assert.match(r.clarifyingQuestion, /chi tối đa/); assert.doesNotMatch(r.answer, /Bạn muốn dùng AI chủ yếu/); }],
    ["150k thôi", (r) => { assert.equal(r.intent.budgetMax, 150000); assert.ok(r.recommendations.length > 0); }],
  ],
  [
    ["Mình cần mua AI", (r) => assert.equal(r.recommendations.length, 0)],
    ["150k thôi", (r) => { assert.equal(r.recommendations.length, 0); assert.match(r.clarifyingQuestion, /việc gì/); }],
    ["Mình dùng học tập", (r) => { assert.equal(r.intent.budgetMax, 150000); assert.ok(r.recommendations.length > 0); }],
  ],
  [
    ["chào bạn, mình cần mua AI", (r) => assert.equal(r.needsClarification, true)],
    ["mình dùng học tập, tầm 150k", (r) => assert.ok(r.recommendations.every((p) => p.price <= 150000))],
    ["có bảo hành dài hơn k", (r) => { assert.equal(r.recommendations[0].productId, "gptapbh1d"); assert.match(r.answer, /vượt ngân sách 10.000đ/); assert.match(r.answer, /55.000đ/); }],
    ["cái nào bảo hành dài hơn không", (r) => { assert.equal(r.recommendations[0].productId, "gptapbh1d"); assert.equal(r.intent.budgetMax, 150000); }],
    ["Được", (r) => { assert.equal(r.intent.budgetMax, 160000); assert.equal(r.recommendations[0].productId, "gptapbh30d_ggpay"); }],
  ],
  [
    ["AI học tập tầm 150k", (r) => assert.equal(r.intent.budgetMax, 150000)],
    ["có bảo hành dài hơn không", (r) => assert.match(r.answer, /160.000đ/)],
    ["Thêm 55k được gì?", (r) => { assert.equal(r.intent.budgetMax, 150000); assert.match(r.answer, /không có căn cứ để nói AI mạnh hơn/); }],
    ["có bảo hành dài hơn k", (r) => assert.match(r.answer, /160.000đ/)],
    ["Giữ mức hiện tại", (r) => { assert.equal(r.intent.budgetMax, 150000); assert.doesNotMatch(r.answer, /nâng ngân sách/); }],
  ],
  [
    ["Mình dựng video TikTok, ngân sách 100k", (r) => assert.ok(r.recommendations.some((p) => p.productId === "capcutpro1mcanhan"))],
    ["Dùng một tháng thôi", (r) => assert.deepEqual([r.intent.budgetMax, r.intent.durationMonths], [100000, 1])],
    ["Gói đó dùng được 4 thiết bị không?", (r) => { assert.equal(r.recommendations.length, 0); assert.match(r.answer, /tối đa 2 thiết bị/); }],
  ],
  [
    ["So sánh các gói ChatGPT dưới 200k", (r) => { assert.equal(r.recommendations.length, 2); assert.match(r.answer, /55.000đ/); }],
    ["Ưu tiên bảo hành cả tháng nhé", (r) => assert.equal(r.recommendations[0].productId, "gptapbh30d_ggpay")],
    ["Đắt quá, có gói rẻ hơn không?", (r) => { assert.equal(r.recommendations[0].productId, "gptapbh1d"); assert.match(r.answer, /Bảo hành 1 ngày/); }],
  ],
  [
    ["Canva 1 tháng dưới 100k", (r) => { assert.equal(r.recommendations.length, 0); assert.equal(r.needsClarification, true); }],
    ["Được", (r) => { assert.equal(r.intent.durationMonths, 12); assert.equal(r.recommendations[0].productId, "canvaprobhf"); }],
    ["Có cần đưa mật khẩu không?", (r) => assert.match(r.answer, /Không cần cung cấp mật khẩu/)],
  ],
  [
    ["Gemini bảo hành 18 tháng đúng không?", (r) => assert.match(r.answer, /12 giờ/)],
  ],
  [
    ["LinkedIn tôi từng dùng Premium rồi", (r) => { assert.equal(r.recommendations.length, 0); assert.match(r.answer, /chưa từng/); }],
  ],
  [
    ["Mình dùng CapCut cá nhân 1 tháng rồi, có gói nào lợi hơn không?", (r) => { assert.equal(r.recommendations[0].productId, "capcut_6m_bhf"); assert.match(r.answer, /41.667đ\/tháng/); assert.match(r.answer, /trả trước/); }],
    ["Không nâng nữa, giữ gói cơ bản thôi", (r) => { assert.deepEqual(r.recommendations.map((p) => p.productId), ["capcutpro1mcanhan"]); assert.doesNotMatch(r.answer, /41.667đ/); }],
  ],
  [
    ["ChatGPT tối đa 200k", (r) => assert.equal(r.recommendations[0].productId, "gptapbh1d")],
    ["Mình bù thêm 50k được thôi", (r) => { assert.equal(r.intent.budgetMax, 155000); assert.ok(r.recommendations.every((p) => p.price <= 155000)); }],
  ],
  [
    ["Mình mới dùng ChatGPT, muốn thử trước, có 200k", (r) => assert.deepEqual(r.recommendations.map((p) => p.productId), ["gptapbh1d"])],
  ],
];

let passed = 0;
const timings = [];
let aiWritten = 0;
let deadlineFallbacks = 0;
for (const scenario of scenarios) {
  const history = [];
  for (const [question, verify] of scenario) {
    const started = performance.now();
    const response = await fetch(`${base}/api/chat`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({question, history}), signal: AbortSignal.timeout(10000)});
    assert.equal(response.status, 200, question);
    const result = await response.json();
    const elapsed = Math.round(performance.now() - started);
    timings.push(elapsed);
    if (result.answerStyle === "ai") aiWritten++;
    if (result.fallbackReason === "AI_CHAT_DEADLINE") deadlineFallbacks++;
    if (latencyLimit > 0) assert.ok(elapsed < latencyLimit, `${question}: ${elapsed}ms >= ${latencyLimit}ms`);
    verify(result);
    assert.doesNotMatch(JSON.stringify(result), /"(?:cost|fees|profit|usedProfitData)"/);
    history.push({role: "user", content: question}, {role: "assistant", content: result.answer});
    console.log(`PASS ${elapsed}ms [${result.provider}/${result.answerStyle || "facts"}] ${question}\n${result.answer}\n`);
    passed++;
  }
}
for (const body of ["null", "{", JSON.stringify({question: 123})]) {
  const response = await fetch(`${base}/api/chat`, {method: "POST", headers: {"Content-Type": "application/json"}, body, signal: AbortSignal.timeout(10000)});
  assert.equal(response.status, 400);
  passed++;
}
console.log(`Advisor live smoke: ${passed} checks passed.`);
console.log(JSON.stringify({requests: timings.length, minMs: Math.min(...timings), maxMs: Math.max(...timings), averageMs: Math.round(timings.reduce((a, b) => a + b, 0) / timings.length), aiWritten, deadlineFallbacks}));
