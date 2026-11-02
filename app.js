const {products, categories, banners} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
let activeCategory = "all";
let stockFilter = "all";

function productVisual(product, large = false) {
  return `<div class="product-art ${product.accent}${large ? " large" : ""}"><span class="art-orb"></span><span class="art-grid"></span><strong>${product.icon}</strong><small>${product.category}</small></div>`;
}

function productCard(product) {
  const low = product.stock <= 4;
  return `<article class="product-card" data-product="${product.id}"><a class="product-card-link" href="product.html?id=${encodeURIComponent(product.id)}"><div class="product-visual">${productVisual(product)}${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}</div><div class="product-card-body"><div class="product-heading"><h3>${product.name}</h3><span class="product-arrow">↗</span></div><p>${product.description}</p><div class="product-meta"><span>${product.duration}</span><span>${product.warranty}</span><span class="stock ${low ? "low" : ""}">${product.availability}</span></div><div class="product-price"><strong>${money(product.price)}</strong><span>Hỏi AI →</span></div></div></a></article>`;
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
}

function renderFeatured() {
  $("#featuredGrid").innerHTML = products.filter((product) => product.badge === "Bán chạy" || product.badge === "Đề xuất").slice(0, 4).map(productCard).join("");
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

function addMessage(text, role = "assistant") { const node = document.createElement("div"); node.className = `chat-message ${role}`; node.textContent = text; $("#chatMessages").appendChild(node); $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight; }

function openChat() { $("#chatWindow").hidden = false; $("#chatDock").classList.add("open"); $("#chatInput").focus(); }
function closeChat() { $("#chatWindow").hidden = true; $("#chatDock").classList.remove("open"); }
async function requestChat(question) {
  const response = await fetch("/api/chat", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({question})});
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "AI service chưa sẵn sàng.");
  return payload.answer;
}

document.addEventListener("click", (event) => {
  const category = event.target.closest("[data-category]");
  if (category) { activeCategory = category.dataset.category; renderCategories(); renderCatalog(); document.querySelector("#catalog").scrollIntoView({behavior: "smooth"}); }
  if (event.target.closest("[data-open-chat]")) openChat();
  if (event.target.closest("[data-close-chat]")) closeChat();
  if (event.target.closest("[data-clear-search]")) { $("#searchInput").value = ""; activeCategory = "all"; stockFilter = "all"; renderCategories(); renderCatalog(); }
  const suggestion = event.target.closest(".chat-suggestions button");
  if (suggestion) { $("#chatInput").value = suggestion.textContent; $("#chatForm").requestSubmit(); }
  const stock = event.target.closest("[data-stock]");
  if (stock) { stockFilter = stock.dataset.stock; document.querySelectorAll("[data-stock]").forEach((item) => item.classList.toggle("active", item === stock)); renderCatalog(); }
});

$("#searchInput").addEventListener("input", renderCatalog);
$("#categorySelect").addEventListener("change", (event) => {activeCategory = event.target.value; renderCategories(); renderCatalog();});
$("#chatForm").addEventListener("submit", async (event) => {event.preventDefault(); const input = $("#chatInput"); const question = input.value.trim(); if (!question) return; addMessage(question, "user"); input.value = ""; try { addMessage(await requestChat(question)); } catch (error) { addMessage(`Chưa thể gọi AI: ${error.message}`); }});
renderCategories(); renderHero(); renderFeatured(); renderCatalog();
