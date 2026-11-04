const { products } = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
const productVisual = (product, large = false) =>
  `<div class="product-art ${product.accent}${large ? " large" : ""}"><span class="art-orb"></span><span class="art-grid"></span><strong>${product.icon}</strong><small>${product.category}</small></div>`;
const productCard = (product) =>
  `<article class="product-card"><a class="product-card-link" href="product.html?id=${encodeURIComponent(product.id)}"><div class="product-visual">${productVisual(product)}${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}</div><div class="product-card-body"><div class="product-heading"><h3>${product.name}</h3><span class="product-arrow">↗</span></div><p>${product.description}</p><div class="product-meta"><span>${product.duration}</span><span>${product.warranty}</span><span class="stock">${product.availability}</span></div><div class="product-price"><strong>${money(product.price)}</strong><span>Xem chi tiết →</span></div></div></a></article>`;

const queryId = new URLSearchParams(window.location.search).get("id");
const product = products.find((item) => item.id === queryId);
const root = $("#productRoot");

// Cơ sở dữ liệu giả lập chứa ID sản phẩm THẬT trong hệ thống
const realProductsDb = [
  {
    id: "canva-pro-team-1y",
    name: "Canva Pro",
    price: 50000,
    duration: "1 Năm",
    warranty: "1 đổi 1",
    reason: "Công cụ mạnh mẽ để thiết kế và dựng video.",
  },
  {
    id: "chatgpt-plus-1m",
    name: "ChatGPT Plus",
    price: 99000,
    duration: "1 Tháng",
    warranty: "Bảo hành full",
    reason: "Trợ lý đắc lực để viết content chuẩn SEO.",
  },
  {
    id: "spotify-premium-3m",
    name: "Spotify Premium",
    price: 109000,
    duration: "3 Tháng",
    warranty: "30 ngày",
    reason: "Sản phẩm giải trí giá tốt dưới 100.000đ.",
  },
];

// Hàm giả lập Backend API
async function mockChatbotAPI(question) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const q = question.toLowerCase();

      // 1. Trường hợp giả lập Backend lỗi (nhập chữ "lỗi" để test)
      if (q.includes("lỗi") || q.includes("error")) {
        return reject(
          new Error("500 Internal Server Error: Backend không phản hồi"),
        );
      }

      // 2. Logic AI phân loại câu hỏi để trả về sản phẩm khác nhau
      let matchedProducts = [];
      if (q.includes("video")) matchedProducts = [realProductsDb[0]];
      else if (q.includes("content")) matchedProducts = [realProductsDb[1]];
      else if (q.includes("100.000") || q.includes("100k"))
        matchedProducts = [realProductsDb[2]];
      else if (q.includes("lập trình")) matchedProducts = [realProductsDb[3]];
      else matchedProducts = realProductsDb.slice(0, 2); // Mặc định trả về 2 SP đầu

      // 3. Trả về cấu trúc API chuẩn (giống định dạng REST API thực tế)
      resolve({
        status: "success",
        statusCode: 200,
        data: {
          replyMessage:
            "Dựa trên yêu cầu của bạn, tôi đề xuất các sản phẩm sau:",
          products: matchedProducts,
        },
      });
    }, 1500);
  });
}

// Hàm tạo HTML cho các thẻ sản phẩm trong chat
function renderChatProducts(products) {
  return products
    .map(
      (p) => `
    <div class="chat-product-card">
      <h4>${p.name}</h4>
      <div class="chat-product-meta">
        <span>Giá: <strong>${money(p.price)}</strong></span>
        <span>Hạn: ${p.duration}</span>
        <span>BH: ${p.warranty}</span>
      </div>
      <p><em>Lý do: ${p.reason}</em></p>
      <a href="product.html?id=${p.id}" class="chat-btn-detail">Xem chi tiết</a>
    </div>
  `,
    )
    .join("");
}

function renderNotFound() {
  document.title = "Không tìm thấy sản phẩm - LeHai Premium Store";
  root.innerHTML = `<div class="breadcrumbs"><a href="index.html">Trang chủ</a><span>/</span><span>Sản phẩm không tồn tại</span></div><section class="route-empty"><span class="section-icon">!</span><h1>Không tìm thấy sản phẩm</h1><p>Liên kết này không còn trỏ tới một sản phẩm trong catalog demo.</p><a class="primary-button" href="index.html#catalog">Quay lại catalog</a></section>`;
}

function renderProduct() {
  document.title = `${product.name} - LeHai Premium Store`;
  const related = products
    .filter(
      (item) =>
        item.id !== product.id && item.categoryKey === product.categoryKey,
    )
    .slice(0, 4);
  root.innerHTML = `<div class="breadcrumbs"><a href="index.html">Trang chủ</a><span>/</span><a href="index.html#catalog">Tất cả sản phẩm</a><span>/</span><span>${product.name}</span></div><section class="detail-page"><div class="detail-visual">${productVisual(product, true)}</div><div class="detail-copy"><p class="route-kicker">${product.category}</p><h1>${product.name}</h1><p class="detail-lead">${product.description}</p><dl class="detail-summary"><div><dt>Tình trạng</dt><dd class="in-stock">${product.availability}</dd></div><div><dt>Thời hạn</dt><dd>${product.duration}</dd></div><div><dt>Bảo hành</dt><dd>${product.warranty}</dd></div><div><dt>Danh mục</dt><dd>${product.category}</dd></div></dl><div class="detail-price"><small>Giá demo</small><strong>${money(product.price)}</strong></div><div class="detail-actions"><button class="primary-button" type="button" data-open-product-chat>✦ Hỏi AI về sản phẩm</button><a class="secondary-button" href="index.html#catalog">← Quay lại catalog</a></div></div></section><section class="detail-content"><article class="detail-content-section"><h2>Chi tiết sản phẩm</h2><div class="detail-section-body"><p class="detail-rich-text">${product.details}</p></div></article><article class="detail-content-section"><h2>Hướng dẫn sử dụng</h2><div class="detail-section-body"><ol class="detail-list">${product.usage.map((item) => `<li>${item}</li>`).join("")}</ol></div></article><article class="detail-content-section"><h2>Chính sách bảo hành</h2><div class="detail-section-body"><p class="detail-rich-text">${product.policy}</p></div></article><article class="detail-content-section"><h2>Câu hỏi thường gặp</h2><div class="detail-section-body faq-list">${product.faq.map((item, index) => `<details class="faq-item"><summary>${index + 1}. ${item.q}</summary><p>${item.a}</p></details>`).join("")}</div></article></section>${related.length ? `<section class="store-section related-section"><div class="section-heading"><div><span class="section-icon">↗</span><span><h2>Sản phẩm liên quan</h2><p>Các lựa chọn cùng nhóm trong catalog demo</p></span></div></div><div class="product-grid">${related.map(productCard).join("")}</div></section>` : ""}`;
  $("[data-open-product-chat]").addEventListener("click", () =>
    openChat(product),
  );
}

function addMessage(text, role = "assistant") {
  const node = document.createElement("div");
  node.className = `chat-message ${role}`;
  node.innerHTML = text;
  $("#chatMessages").appendChild(node);
  $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
}
async function requestChat(question) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, productId: product?.id }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(payload.error || "AI service chưa sẵn sàng.");
  return payload.answer;
}
function openChat(context = product) {
  $("#chatContext").textContent = context
    ? `RAG theo dữ liệu: ${context.name}`
    : "RAG từ catalog demo";
  $("#chatWindow").hidden = false;
  $("#chatDock").classList.add("open");
  $("#chatInput").focus();
}
function closeChat() {
  $("#chatWindow").hidden = true;
  $("#chatDock").classList.remove("open");
}

if (product) renderProduct();
else renderNotFound();
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-open-chat]")) openChat();
  if (event.target.closest("[data-close-chat]")) closeChat();
  const suggestion = event.target.closest(".chat-suggestions button");
  if (suggestion) {
    $("#chatInput").value = suggestion.textContent;
    $("#chatForm").requestSubmit();
  }
});

$("#chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("#chatInput");
  const question = input.value.trim();
  if (!question) return;

  // Hiển thị tin khách hàng
  addMessage(question, "user");
  input.value = "";

  // Hiển thị trạng thái Loading
  const loadingId = "loading-" + Date.now();
  const loadingNode = document.createElement("div");
  loadingNode.className = "chat-message assistant loading-msg";
  loadingNode.id = loadingId;
  loadingNode.textContent = "Đang xử lý...";
  $("#chatMessages").appendChild(loadingNode);
  $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;

  try {
    // Gọi hàm Mock API
    const response = await mockChatbotAPI(question);

    // Xóa loading
    const loadingElement = document.getElementById(loadingId);
    if (loadingElement) loadingElement.remove();

    // Render kết quả từ cấu trúc response.data
    const message = response.data.replyMessage;
    const productsHtml = renderChatProducts(response.data.products);

    const finalHtml = `${message}<br>${productsHtml}`;
    addMessage(finalHtml, "assistant");
  } catch (error) {
    // Xử lý báo lỗi nếu Promise bị reject
    const loadingElement = document.getElementById(loadingId);
    if (loadingElement) loadingElement.remove();

    addMessage(
      `Lỗi hệ thống: Backend chưa sẵn sàng hoặc không phản hồi.`,
      "assistant error",
    );
  }
});
