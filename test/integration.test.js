import test from "node:test";
import assert from "node:assert/strict";
import {buildChatPayload, buildContentPayload, loadProducts} from "../server.mjs";
import {parseBudget, parseRequestedMonths, recommendProducts, toRecommendation} from "../recommendation.js";
import {generateContentDraft} from "../content-generation.js";

const products = await loadProducts();

test("catalog giữ đủ 15 sản phẩm", () => assert.equal(products.length, 15));
test("mọi sản phẩm có metadata recommendation", () => {
  for (const product of products) {
    assert.ok(product.useCases.length);
    assert.ok(product.audiences.length);
    assert.ok(product.keywords.length);
    assert.ok(product.features.length);
  }
});
test("metadata không làm mất dữ liệu gốc", () => {
  for (const product of products) {
    assert.ok(product.description);
    assert.ok(product.categoryKey);
    assert.ok(product.warranty);
    assert.equal(typeof product.stock, "number");
  }
});
test("parse ngân sách dạng 100k", () => assert.equal(parseBudget("dưới 100k"), 100000));
test("parse ngân sách dạng 1,5 triệu", () => assert.equal(parseBudget("tầm 1,5 triệu"), 1500000));
test("parse ngân sách dạng VND đầy đủ", () => assert.equal(parseBudget("200.000 VND"), 200000));
test("không tự bịa ngân sách", () => assert.equal(parseBudget("giá hợp lý"), null));
test("parse thời hạn một năm", () => assert.equal(parseRequestedMonths("dùng 1 năm"), 12));
test("quy đổi 30 ngày thành một tháng", () => assert.equal(parseRequestedMonths("30 ngày"), 1));
test("gợi ý dựng video dưới 100k trả CapCut", () => {
  const result = recommendProducts(products, "dựng video dưới 100k");
  assert.ok(result.length >= 1);
  assert.match(result[0].product.id, /capcut/);
  assert.ok(result.every(({product}) => product.id.includes("capcut")));
});
test("mọi gợi ý đều nằm trong ngân sách", () => {
  const result = recommendProducts(products, "công cụ dưới 100k");
  assert.ok(result.every(({product}) => product.price <= 100000));
});
test("sản phẩm hết hàng bị loại", () => {
  const catalog = products.map((product, index) => index === 0 ? {...product, stock: 0, availability: "Hết hàng"} : product);
  assert.ok(!recommendProducts(catalog, "ChatGPT").some(({product}) => product.id === products[0].id));
});
test("lọc đúng thời hạn 12 tháng", () => {
  const result = recommendProducts(products, "học tập 12 tháng");
  assert.ok(result.length);
  assert.ok(result.every(({product}) => parseRequestedMonths(product.duration) === 12));
});
test("recommendation chỉ trả tối đa ba sản phẩm", () => assert.ok(recommendProducts(products, {question: "học tập", budgetMax: 2000000}, 20).length <= 3));
test("câu hỏi không liên quan không trả ngẫu nhiên", () => assert.equal(recommendProducts(products, "máy pha cà phê espresso").length, 0));
test("response recommendation dùng ID thật", () => {
  const result = recommendProducts(products, "thiết kế poster").map(toRecommendation);
  assert.ok(result.every((item) => products.some((product) => product.id === item.productId)));
});
test("chat từ chối câu hỏi rỗng", () => assert.equal(buildChatPayload({question: ""}, products).status, 400));
test("chat trả kết quả khác nhau theo nhu cầu", () => {
  const video = buildChatPayload({question: "dựng video dưới 100k"}, products).payload.recommendations[0].productId;
  const music = buildChatPayload({question: "nghe nhạc 3 tháng"}, products).payload.recommendations[0].productId;
  assert.notEqual(video, music);
});
test("chat trang chi tiết trả đúng bảo hành", () => {
  const product = products.find((item) => item.id === "spotify-premium-3m");
  const result = buildChatPayload({question: "Bảo hành bao lâu?", productId: product.id}, products);
  assert.match(result.payload.answer, new RegExp(product.warranty));
  assert.equal(result.payload.recommendations.length, 1);
  assert.equal(result.payload.recommendations[0].productId, product.id);
});
test("chat yêu cầu làm rõ khi không có sản phẩm liên quan", () => assert.equal(buildChatPayload({question: "máy pha cà phê"}, products).payload.needsClarification, true));
test("content API trả 404 cho ID giả", () => assert.equal(buildContentPayload({productId: "sp1"}, products).status, 404));
test("content giữ nguyên toàn bộ dữ kiện khóa", () => {
  const product = products[0];
  const result = generateContentDraft(product, {});
  assert.deepEqual(result.lockedFacts, {name: product.name, price: product.price, duration: product.duration, warranty: product.warranty, availability: product.availability, stock: product.stock});
});
test("content có đối tượng phù hợp", () => assert.ok(generateContentDraft(products[0], {}).draft.targetAudience.length));
test("content có nội dung quảng cáo TikTok", () => assert.match(generateContentDraft(products[0], {channel: "tiktok"}).draft.marketingContent, /TikTok/));
test("giọng trẻ trung ảnh hưởng tiêu đề", () => {
  const youthful = generateContentDraft(products[0], {tone: "tre-trung"}).draft.title;
  const professional = generateContentDraft(products[0], {tone: "chuyen-nghiep"}).draft.title;
  assert.notEqual(youthful, professional);
});
test("độ dài thật sự ảnh hưởng nội dung", () => {
  const short = generateContentDraft(products[0], {length: "ngan"}).draft.marketingContent.length;
  const long = generateContentDraft(products[0], {length: "dai"}).draft.marketingContent.length;
  assert.ok(long > short);
});
test("nội dung sản phẩm số không có hướng dẫn ngoại quan", () => {
  const result = generateContentDraft(products[0], {length: "dai"});
  const content = JSON.stringify(result.draft).toLowerCase();
  assert.doesNotMatch(content, /ngoại quan|vệ sinh định kỳ/);
});
