import {createChatController} from "./chat-ui.js";

const {products} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
const productVisual = (product, large = false) => `<div class="product-art ${product.accent}${large ? " large" : ""}"><span class="art-orb"></span><span class="art-grid"></span><strong>${product.icon}</strong><small>${product.category}</small></div>`;
const productCard = (product) => `<article class="product-card"><a class="product-card-link" href="product.html?id=${encodeURIComponent(product.id)}"><div class="product-visual">${productVisual(product)}${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}</div><div class="product-card-body"><div class="product-heading"><h3>${product.name}</h3><span class="product-arrow">↗</span></div><p>${product.description}</p><div class="product-meta"><span>${product.duration}</span><span>${product.warranty}</span><span class="stock">${product.availability}</span></div><div class="product-price"><strong>${money(product.price)}</strong><span>Xem chi tiết →</span></div></div></a></article>`;

const queryId = new URLSearchParams(window.location.search).get("id");
const product = products.find((item) => item.id === queryId);
const root = $("#productRoot");

function renderNotFound() {
  document.title = "Không tìm thấy sản phẩm - LeHai Premium Store";
  root.innerHTML = `<div class="breadcrumbs"><a href="index.html">Trang chủ</a><span>/</span><span>Sản phẩm không tồn tại</span></div><section class="route-empty"><span class="section-icon">!</span><h1>Không tìm thấy sản phẩm</h1><p>Liên kết này không còn trỏ tới một sản phẩm trong catalog demo.</p><a class="primary-button" href="index.html#catalog">Quay lại catalog</a></section>`;
}

function renderProduct() {
  document.title = `${product.name} - LeHai Premium Store`;
  const related = products.filter((item) => item.id !== product.id && item.categoryKey === product.categoryKey).slice(0, 4);
  root.innerHTML = `<div class="breadcrumbs"><a href="index.html">Trang chủ</a><span>/</span><a href="index.html#catalog">Tất cả sản phẩm</a><span>/</span><span>${product.name}</span></div><section class="detail-page"><div class="detail-visual">${productVisual(product, true)}</div><div class="detail-copy"><p class="route-kicker">${product.category}</p><h1>${product.name}</h1><p class="detail-lead">${product.description}</p><dl class="detail-summary"><div><dt>Tình trạng</dt><dd class="in-stock">${product.availability}</dd></div><div><dt>Thời hạn</dt><dd>${product.duration}</dd></div><div><dt>Bảo hành</dt><dd>${product.warranty}</dd></div><div><dt>Danh mục</dt><dd>${product.category}</dd></div></dl><div class="detail-price"><small>Giá demo</small><strong>${money(product.price)}</strong></div><div class="detail-actions"><button class="primary-button" type="button" data-open-chat>✦ Hỏi AI về sản phẩm</button><a class="secondary-button" href="index.html#catalog">← Quay lại catalog</a></div></div></section><section class="detail-content"><article class="detail-content-section"><h2>Chi tiết sản phẩm</h2><div class="detail-section-body"><p class="detail-rich-text">${product.details}</p></div></article><article class="detail-content-section"><h2>Hướng dẫn sử dụng</h2><div class="detail-section-body"><ol class="detail-list">${product.usage.map((item) => `<li>${item}</li>`).join("")}</ol></div></article><article class="detail-content-section"><h2>Chính sách bảo hành</h2><div class="detail-section-body"><p class="detail-rich-text">${product.policy}</p></div></article><article class="detail-content-section"><h2>Câu hỏi thường gặp</h2><div class="detail-section-body faq-list">${product.faq.map((item, index) => `<details class="faq-item"><summary>${index + 1}. ${item.q}</summary><p>${item.a}</p></details>`).join("")}</div></article></section>${related.length ? `<section class="store-section related-section"><div class="section-heading"><div><span class="section-icon">↗</span><span><h2>Sản phẩm liên quan</h2><p>Các lựa chọn cùng nhóm trong catalog demo</p></span></div></div><div class="product-grid">${related.map(productCard).join("")}</div></section>` : ""}`;
}

if (product) renderProduct(); else renderNotFound();
createChatController({
  productId: product?.id || null,
  contextText: product ? `RAG theo dữ liệu: ${product.name}` : "RAG từ catalog demo"
});
