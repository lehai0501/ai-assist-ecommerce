import test, {before, after} from "node:test";
import assert from "node:assert/strict";
import {createDemoServer, loadProducts} from "../server.mjs";
import {parseRequestedMonths} from "../recommendation.js";

const catalog = await loadProducts();
const products = catalog.map((product) => product.id === "chatgpt-team-1m" ? {...product, stock: 0} : product);
const byId = new Map(products.map((product) => [product.id, product]));
const server = createDemoServer(products);
let endpoint;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  endpoint = `http://127.0.0.1:${server.address().port}/api/chat`;
});
after(() => new Promise((resolve) => server.close(resolve)));

// Each scenario supplies the catalog IDs that answer the stated need.
const cases = [
  ["Dựng video dưới 100k", ["capcut-pro-team-1m", "capcut-individual-1m"], 100000],
  ["Ngân sách 200.000đ dùng ChatGPT", ["chatgpt-plus-1m"], 200000],
  ["1,5 triệu thiết kế chuyên nghiệp", ["canva-pro-team-1y"], 1500000],
  ["Dưới 150k nghe nhạc giải trí", ["spotify-premium-3m", "youtube-premium-3m"], 150000],
  ["Tầm 100 ngàn học lập trình", ["codex-credit-100"], 100000],
  ["500k cho cả năm làm bảng tính", ["m365-premium-1y"], 500000, 12],
  ["Gói 1 tháng xem phim", ["netflix-premium-1m"], null, 1],
  ["Dùng 1 năm để thiết kế", ["canva-pro-team-1y"], null, 12],
  ["Gói 3 tháng nghe podcast", ["spotify-premium-3m"], null, 3],
  ["Cần gói ngắn hạn để xem series", ["netflix-premium-1m"], null, 1],
  ["Tôi muốn viết content marketing", ["chatgpt-plus-1m", "gemini-advanced-1y"], null],
  ["Tôi cần công cụ tóm tắt tài liệu", ["chatgpt-plus-1m", "gemini-advanced-1y", "grok-premium-1m"], null],
  ["Muốn quản lý dự án và công việc cho nhóm", ["notion-business-3m"], null],
  ["Tìm phần mềm thiết kế đồ họa", ["canva-pro-team-1y"], null],
  ["Muốn xem phim giải trí cuối tuần", ["netflix-premium-1m"], null],
  ["Tìm app nghe podcast khi đi làm", ["spotify-premium-3m"], null],
  ["Cần AI hỗ trợ lập trình viết code", ["codex-credit-100"], null],
  ["Làm bảng tính Excel và báo cáo", ["m365-premium-1y"], null],
  ["thietke poster", ["canva-pro-team-1y"], null],
  ["capcutt dung clip", ["capcut-pro-team-1m", "capcut-individual-1m"], null],
  ["lap trih va viet code", ["codex-credit-100"], null],
  ["xay chat bot tu dong hoa", ["claude-api-100m", "claude-api-200m"], null],
  ["viet contnet cho sinh vien", ["chatgpt-plus-1m", "gemini-advanced-1y"], null],
  ["Dưới 100k xem phim", ["netflix-premium-1m"], 100000],
  ["Ngân sách 120.000₫ nghe nhạc", ["spotify-premium-3m"], 120000],
  ["Ngân sách 100000 để dựng video", ["capcut-pro-team-1m", "capcut-individual-1m"], 100000],
  ["Budget 2tr mua Canva", ["canva-pro-team-1y"], 2000000],
  ["Mua cần câu cá", [], null],
  ["Nấu món gà kho gừng", [], null],
  ["Sửa xe máy ở đâu", [], null],
  ["Mua quần áo thời trang trong 1 năm", [], null, 12],
  ["So sánh ChatGPT và Gemini", ["chatgpt-plus-1m", "gemini-advanced-1y"], null, null, true],
  ["Nên chọn CapCut Pro Team hay CapCut Pro Individual?", ["capcut-pro-team-1m", "capcut-individual-1m"], null, null, true],
  ["Netflix hay YouTube Premium tốt hơn?", ["netflix-premium-1m", "youtube-premium-3m"], null, null, true],
  ["Claude API 100M hay 200M token?", ["claude-api-100m", "claude-api-200m"], null, null, true],
  ["So sánh ChatGPT và Gemini dưới 1k", [], 1000],
  ["So sánh ChatGPT và Gemini dùng 1 năm", ["gemini-advanced-1y"], null, 12, true],
  ["Team cần thiết kế dài hạn dưới 1 triệu", ["canva-pro-team-1y"], 1000000, 12],
  ["Dưới 100k xem phim 1 tháng cho gia đình", ["netflix-premium-1m"], 100000, 1],
  ["ChatGPT Team hay ChatGPT Plus?", ["chatgpt-plus-1m"], null, null, true]
];

for (const [question, expected, budget, duration = null, exact = false] of cases) {
  test(`Top-3 qua API: ${question}`, async () => {
    const response = await fetch(endpoint, {method: "POST", body: JSON.stringify({question})});
    assert.equal(response.status, 200);
    const {intent, recommendations, needsClarification} = await response.json();
    const ids = recommendations.map(({productId}) => productId);
    assert.equal(intent.budgetMax, budget);
    assert.equal(intent.durationMonths, duration);
    assert.ok(ids.length <= 3);
    assert.equal(new Set(ids).size, ids.length);
    if (exact || !expected.length) assert.deepEqual(ids.toSorted(), expected.toSorted());
    else assert.ok(expected.some((id) => ids.includes(id)), `Nhận được: ${ids.join(", ")}`);
    assert.equal(needsClarification, expected.length === 0);
    for (const {productId, price} of recommendations) {
      const product = byId.get(productId);
      assert.ok(product?.stock > 0);
      assert.equal(price, product.price);
      if (budget !== null) assert.ok(price <= budget);
      if (duration !== null) assert.equal(parseRequestedMonths(product.duration), duration);
    }
  });
}
