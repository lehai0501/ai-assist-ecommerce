const {products, categories, banners} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
let activeCategory = "all";
let stockFilter = "all";
let activeProduct = null;

function productVisual(product, large = false) {
  return `<div class="product-art ${product.accent}${large ? " large" : ""}"><span class="art-orb"></span><span class="art-grid"></span><strong>${product.icon}</strong><small>${product.category}</small></div>`;
}

function productCard(product) {
  const low = product.stock <= 4;
  return `<article class="product-card" data-product="${product.id}"><button class="product-card-link" type="button" data-open-product="${product.id}"><div class="product-visual">${productVisual(product)}${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}</div><div class="product-card-body"><div class="product-heading"><h3>${product.name}</h3><span class="product-arrow">↗</span></div><p>${product.description}</p><div class="product-meta"><span>${product.duration}</span><span>${product.warranty}</span><span class="stock ${low ? "low" : ""}">${product.availability}</span></div><div class="product-price"><strong>${money(product.price)}</strong><span>Hỏi AI →</span></div></div></button></article>`;
}

function renderCategories() {
  $("#categoryList").innerHTML = categories.filter((c) => c.key !== "all").map((category) => `<button type="button" class="category-link ${activeCategory === category.key ? "active" : ""}" data-category="${category.key}"><span class="category-dot">${category.icon}</span><span>${category.label}</span><span>›</span></button>`).join("");
  $("#categorySelect").innerHTML = categories.map((category) => `<option value="${category.key}" ${activeCategory === category.key ? "selected" : ""}>${category.label}</option>`).join("");
}

function filteredProducts() {
  const query = $("#searchInput").value.trim().toLowerCase();
  return products.filter((product) => {
    const matchesCategory = activeCategory === "all" || product.categoryKey === activeCategory;
    const matchesStock = stockFilter === "all" || product.stock > 0;
    const haystack = `${product.name} ${product.category} ${product.description}`.toLowerCase();
    return matchesCategory && matchesStock && (!query || haystack.includes(query));
  });
}

function renderCatalog() {
  const items = filteredProducts();
  $("#catalogGrid").innerHTML = items.map(productCard).join("");
  $("#emptyState").hidden = items.length > 0;
  $("#catalogHint").textContent = `${items.length} sản phẩm mẫu · Nội dung đã chuẩn hóa cho demo AI`;
  document.querySelectorAll("[data-open-product]").forEach((button) => button.addEventListener("click", () => openProduct(button.dataset.openProduct)));
}

function renderFeatured() {
  $("#featuredGrid").innerHTML = products.filter((product) => product.badge === "Bán chạy" || product.badge === "Đề xuất").slice(0, 4).map(productCard).join("");
  document.querySelectorAll("#featuredGrid [data-open-product]").forEach((button) => button.addEventListener("click", () => openProduct(button.dataset.openProduct)));
}

function renderHero() {
  let index = 0;
  const draw = () => {
    const banner = banners[index];
    $("#heroSlider").innerHTML = `<button class="hero-slide ${banner.accent}" type="button" data-open-chat><span class="hero-orb one"></span><span class="hero-orb two"></span><span class="hero-ring"></span><div class="hero-copy"><span class="hero-kicker">✦ AI demo cho storefront</span><h1>${banner.title}</h1><p>${banner.text}</p><span class="hero-cta">Hỏi AI ngay <b>→</b></span></div></button><div class="hero-controls"><button type="button" data-hero="prev" aria-label="Banner trước">‹</button><div>${banners.map((_, i) => `<button type="button" class="hero-dot ${i === index ? "active" : ""}" data-hero-index="${i}" aria-label="Banner ${i + 1}"></button>`).join("")}</div><button type="button" data-hero="next" aria-label="Banner sau">›</button></div>`;
    $("#heroSlider [data-open-chat]").addEventListener("click", openChat);
    $("#heroSlider [data-hero='prev']").addEventListener("click", (event) => {event.stopPropagation(); index = (index + banners.length - 1) % banners.length; draw();});
    $("#heroSlider [data-hero='next']").addEventListener("click", (event) => {event.stopPropagation(); index = (index + 1) % banners.length; draw();});
    document.querySelectorAll("#heroSlider [data-hero-index]").forEach((button) => button.addEventListener("click", (event) => {event.stopPropagation(); index = Number(button.dataset.heroIndex); draw();}));
  };
  draw();
}

function openProduct(id) {
  activeProduct = products.find((product) => product.id === id);
  if (!activeProduct) return;
  $("#modalContent").innerHTML = `<div class="modal-product-grid"><div>${productVisual(activeProduct, true)}</div><div class="modal-product-copy"><p class="route-kicker">${activeProduct.category}</p><h2 id="modalTitle">${activeProduct.name}</h2><p class="modal-description">${activeProduct.description}</p><div class="modal-facts"><span><small>Giá demo</small><strong>${money(activeProduct.price)}</strong></span><span><small>Thời hạn</small><strong>${activeProduct.duration}</strong></span><span><small>Bảo hành</small><strong>${activeProduct.warranty}</strong></span></div><div class="modal-actions"><button class="primary-button" type="button" data-modal-chat>Hỏi AI về sản phẩm</button><button class="secondary-button" type="button" data-close-modal>Đóng</button></div></div></div><div class="modal-sections"><section><h3>Chi tiết sản phẩm</h3><p>${activeProduct.details}</p></section><section><h3>Hướng dẫn sử dụng</h3><ol>${activeProduct.usage.map((item) => `<li>${item}</li>`).join("")}</ol></section><section><h3>Chính sách bảo hành</h3><p>${activeProduct.policy}</p></section><section><h3>Câu hỏi thường gặp</h3>${activeProduct.faq.map((item) => `<details><summary>${item.q}</summary><p>${item.a}</p></details>`).join("")}</section></div>`;
  $("#productModal").showModal();
  document.body.classList.add("no-scroll");
  $("#modalContent [data-modal-chat]").addEventListener("click", () => {closeModal(); openChat(activeProduct);});
  $("#modalContent [data-close-modal]").addEventListener("click", closeModal);
}

function closeModal() { if ($("#productModal").open) $("#productModal").close(); document.body.classList.remove("no-scroll"); }

function addMessage(text, role = "assistant") { const node = document.createElement("div"); node.className = `chat-message ${role}`; node.textContent = text; $("#chatMessages").appendChild(node); $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight; }

function answerQuestion(question) {
  const text = question.toLowerCase();
  const product = activeProduct || products.find((item) => text.includes(item.name.toLowerCase().split(" ")[0])) || products[0];
  if (text.includes("giá") || text.includes("bao nhiêu")) return `${product.name} đang có giá demo ${money(product.price)}. Giá thật sẽ luôn lấy từ nguồn dữ liệu của shop khi tích hợp.`;
  if (text.includes("bảo hành") || text.includes("bh")) return `${product.name} được ghi nhận bảo hành ${product.warranty}. Mình chỉ trả lời theo chính sách đang có trong dữ liệu sản phẩm.`;
  if (text.includes("hướng dẫn") || text.includes("dùng") || text.includes("sử dụng")) return `${product.name}: ${product.usage.join(" ")}`;
  if (text.includes("thời hạn") || text.includes("bao lâu")) return `${product.name} có thời hạn ${product.duration}.`;
  if (text.includes("giá") === false && text.includes("sản phẩm nào") === false && text.length > 6) return `Mình đang tư vấn theo ${product.name}. Bạn có thể hỏi về giá, thời hạn, bảo hành hoặc hướng dẫn sử dụng.`;
  return `Bạn muốn biết điều gì về ${product.name}: giá, thời hạn, bảo hành hay hướng dẫn sử dụng?`;
}

function openChat(product = null) { if (product) { activeProduct = product; $("#chatContext").textContent = `Mock theo dữ liệu: ${product.name}`; } $("#chatWindow").hidden = false; $("#chatDock").classList.add("open"); $("#chatInput").focus(); }
function closeChat() { $("#chatWindow").hidden = true; $("#chatDock").classList.remove("open"); }

document.addEventListener("click", (event) => {
  const category = event.target.closest("[data-category]");
  if (category) { activeCategory = category.dataset.category; renderCategories(); renderCatalog(); document.querySelector("#catalog").scrollIntoView({behavior: "smooth"}); }
  if (event.target.closest("[data-open-chat]")) openChat(activeProduct);
  if (event.target.closest("[data-close-chat]")) closeChat();
  if (event.target.closest("[data-close-modal]")) closeModal();
  if (event.target.closest("[data-clear-search]")) { $("#searchInput").value = ""; activeCategory = "all"; stockFilter = "all"; renderCategories(); renderCatalog(); }
  const suggestion = event.target.closest(".chat-suggestions button");
  if (suggestion) { $("#chatInput").value = suggestion.textContent; $("#chatForm").requestSubmit(); }
  const stock = event.target.closest("[data-stock]");
  if (stock) { stockFilter = stock.dataset.stock; document.querySelectorAll("[data-stock]").forEach((item) => item.classList.toggle("active", item === stock)); renderCatalog(); }
});

$("#searchInput").addEventListener("input", renderCatalog);
$("#categorySelect").addEventListener("change", (event) => {activeCategory = event.target.value; renderCategories(); renderCatalog();});
$("#chatForm").addEventListener("submit", (event) => {event.preventDefault(); const input = $("#chatInput"); const question = input.value.trim(); if (!question) return; addMessage(question, "user"); input.value = ""; window.setTimeout(() => addMessage(answerQuestion(question)), 260);});
$("#productModal").addEventListener("click", (event) => {if (event.target.id === "productModal") closeModal();});
$("#productModal").addEventListener("close", () => document.body.classList.remove("no-scroll"));

renderCategories(); renderHero(); renderFeatured(); renderCatalog();
