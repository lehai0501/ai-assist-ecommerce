import {createChatController} from "./chat-ui.js";
import {
  accountOrders, allBanners, allCategories, allProducts, changePassword, clearCart, copy, createOrder, escapeHtml,
  findOrder, findProduct, getCart, icon, locale, loginAccount, logoutAccount, money, mountChrome, productCard,
  productVisual, registerAccount, saveOrder, sessionAccount, setCart, statusLabel, t, updateOrder, variantsFor
} from "./store.js";

const page = document.body.dataset.page || "home";
const root = document.querySelector("#main-content");
const params = new URLSearchParams(location.search);
const products = allProducts();
const categories = allCategories();
let chatProductId = null;

function toast(message) {
  let node = document.querySelector(".store-toast");
  if (!node) { node = document.createElement("div"); node.className = "store-toast"; node.setAttribute("role", "status"); document.body.appendChild(node); }
  node.textContent = message; node.classList.add("visible"); window.setTimeout(() => node.classList.remove("visible"), 2400);
}

function bindCartActions(scope = document) {
  scope.querySelectorAll("[data-add-cart]").forEach((button) => button.addEventListener("click", () => {
    setCart(button.dataset.addCart, 1); toast(t("addCart"));
  }));
}

function breadcrumbs(items) {
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">${t("home")}</a>${items.map((item, index) => `<span>/</span>${index === items.length - 1 || !item.href ? `<span>${escapeHtml(item.label)}</span>` : `<a href="${item.href}">${escapeHtml(item.label)}</a>`}`).join("")}</nav>`;
}

function emptyRoute(title, detail, href = "search.html", label = t("findProducts")) {
  return `<section class="route-empty">${icon("package", 34)}<h1>${escapeHtml(title)}</h1><p>${escapeHtml(detail)}</p><a class="primary-button" href="${href}">${label}${icon("arrow", 17)}</a></section>`;
}

function renderHome() {
  const featured = products.filter((item) => ["Bán chạy", "Đề xuất", "Ưu đãi"].includes(item.badge)).slice(0, 6);
  const best = [...products].sort((a, b) => (b.stock + (b.badge ? 8 : 0)) - (a.stock + (a.badge ? 8 : 0))).slice(0, 6);
  const banners = allBanners();
  root.innerHTML = `<div class="shell home-shell">
    <section class="store-hero"><aside class="category-panel"><div class="category-panel-head">${icon("menu", 19)}<strong>${t("catalog")}</strong></div><nav>${categories.filter((item) => item.key !== "all").map((item) => `<a href="search.html?category=${encodeURIComponent(item.key)}"><span class="category-dot">${escapeHtml(item.icon)}</span>${escapeHtml(item.label)}${icon("arrow", 15)}</a>`).join("")}</nav><a class="category-all" href="search.html">${t("viewAll")}${icon("arrow", 16)}</a></aside>
    <div class="hero-slider" data-hero><a class="hero-slide" href="search.html"><div class="hero-copy"><span class="mock-label">${t("mockBadge")}</span><h1>${t("intro")}</h1><p>${t("introNote")}</p><span class="hero-cta">${t("viewAll")}${icon("arrow", 17)}</span></div><div class="hero-product-stack"><span>GPT</span><span>CANVA</span><span>365</span></div></a><div class="hero-controls"><button type="button" data-hero-prev aria-label="Previous">‹</button><div data-hero-dots></div><button type="button" data-hero-next aria-label="Next">›</button></div></div>
    <div class="promo-side"><button class="promo-tile promo-card-blue" type="button" data-open-chat>${icon("spark", 25)}<strong>${t("askAi")}</strong><small>Gợi ý theo nhu cầu và ngân sách</small></button><a class="promo-tile promo-card-orange" href="admin.html">${icon("package", 25)}<strong>${t("contentStudio")}</strong><small>Tạo, kiểm tra và duyệt bản nháp</small></a></div></section>
    <section class="quick-benefits" aria-label="${t("benefits")}"><div class="benefit">${icon("clock", 25)}<div><strong>${t("fast")}</strong><small>Mô phỏng trạng thái tức thời</small></div></div><div class="benefit">${icon("shield", 25)}<div><strong>${t("safe")}</strong><small>QR và dữ liệu chỉ dùng trong demo</small></div></div><div class="benefit">${icon("check", 25)}<div><strong>${t("clearWarranty")}</strong><small>Hiển thị trước khi đặt hàng</small></div></div><div class="benefit">${icon("user", 25)}<div><strong>${t("realSupport")}</strong><small>Luôn có lối quay lại và tra cứu</small></div></div></section>
    <section class="store-section" id="featured"><div class="section-heading"><div>${icon("spark", 24)}<span><h2>${t("featured")}</h2><p>${t("chooseProduct")}</p></span></div><a class="section-action" href="search.html?filter=featured">${t("viewAll")}${icon("arrow", 16)}</a></div><div class="product-grid rail-grid">${featured.map((item) => productCard(item, {compact: true})).join("")}</div></section>
    <section class="store-section" id="bestsellers"><div class="section-heading"><div>${icon("heart", 24)}<span><h2>${t("best")}</h2><p>${t("benefits")}</p></span></div><a class="section-action" href="search.html?filter=best">${t("viewAll")}${icon("arrow", 16)}</a></div><div class="product-grid rail-grid">${best.map((item) => productCard(item, {compact: true})).join("")}</div></section>
    <section class="how-it-works"><div class="section-heading"><div>${icon("package", 24)}<span><h2>${t("howWorks")}</h2><p>${t("introNote")}</p></span></div></div><ol><li><span>1</span><strong>${t("choose")}</strong><p>Kiểm tra giá, thời hạn, bảo hành và tồn kho mẫu.</p></li><li><span>2</span><strong>${t("pay")}</strong><p>Tạo đơn và dùng QR mô phỏng, không phát sinh giao dịch thật.</p></li><li><span>3</span><strong>${t("receive")}</strong><p>Chuyển trạng thái và xem nội dung giao hàng mẫu.</p></li></ol></section>
  </div>`;
  bindCartActions(root); setupHero(banners);
}

function setupHero(banners) {
  if (!banners.length) return;
  let index = 0; const hero = root.querySelector("[data-hero]"); const slide = hero.querySelector(".hero-slide"); const dots = hero.querySelector("[data-hero-dots]");
  const draw = () => {
    const banner = banners[index]; const target = banner.productId ? `product.html?id=${encodeURIComponent(banner.productId)}` : "search.html";
    slide.href = target; slide.setAttribute("aria-label", `${index + 1} / ${banners.length}`);
    slide.querySelector("h1").textContent = banner.title; slide.querySelector("p").textContent = banner.text;
    dots.innerHTML = banners.map((_, itemIndex) => `<button type="button" class="hero-dot${itemIndex === index ? " active" : ""}" data-hero-index="${itemIndex}" aria-label="Banner ${itemIndex + 1}"></button>`).join("");
    dots.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => { index = Number(button.dataset.heroIndex); draw(); }));
  };
  hero.querySelector("[data-hero-prev]").addEventListener("click", () => { index = (index + banners.length - 1) % banners.length; draw(); });
  hero.querySelector("[data-hero-next]").addEventListener("click", () => { index = (index + 1) % banners.length; draw(); });
  draw(); window.setInterval(() => { index = (index + 1) % banners.length; draw(); }, 5000);
}

function renderSearch() {
  let query = params.get("q") || ""; let category = params.get("category") || "all"; const filter = params.get("filter") || "all";
  root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("searchResults")}])}<section class="search-layout"><aside class="search-sidebar"><h2>${t("category")}</h2><nav>${categories.map((item) => `<button type="button" class="category-chip${category === item.key ? " active" : ""}" data-category="${item.key}">${escapeHtml(item.label)}</button>`).join("")}</nav><a class="studio-callout" href="admin.html">${icon("spark", 20)}<span><strong>${t("contentStudio")}</strong><small>Tạo nội dung từ catalog</small></span></a></aside><div class="search-results"><div class="route-heading"><div><h1>${t("searchResults")}</h1><p data-result-count></p></div><form class="route-search" data-search-form><label class="sr-only" for="routeSearch">${t("search")}</label>${icon("search", 19)}<input id="routeSearch" type="search" value="${escapeHtml(query)}" placeholder="${escapeHtml(t("searchPlaceholder"))}" /></form></div><div class="filter-row"><button class="filter-button${filter === "all" ? " active" : ""}" data-filter="all">${t("all")}</button><button class="filter-button${filter === "featured" ? " active" : ""}" data-filter="featured">${t("featured")}</button><button class="filter-button${filter === "best" ? " active" : ""}" data-filter="best">${t("best")}</button><button class="filter-button${filter === "available" ? " active" : ""}" data-filter="available">${t("stock", {count: "+"})}</button></div><div class="product-grid" data-search-grid></div><div class="empty-state" data-search-empty hidden>${icon("search", 32)}<strong>${t("noProducts")}</strong><button class="secondary-button" type="button" data-clear-search>${t("all")}</button></div></div></section></div>`;
  const input = root.querySelector("#routeSearch"); let activeFilter = filter;
  const draw = () => {
    const needle = query.trim().toLowerCase();
    const visible = products.filter((product) => {
      const matchesQuery = !needle || `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(needle);
      const matchesCategory = category === "all" || product.categoryKey === category;
      const matchesFilter = activeFilter === "all" || (activeFilter === "featured" && product.badge) || (activeFilter === "best" && product.badge === "Bán chạy") || (activeFilter === "available" && product.stock > 0);
      return matchesQuery && matchesCategory && matchesFilter;
    });
    root.querySelector("[data-search-grid]").innerHTML = visible.map((item) => productCard(item)).join("");
    root.querySelector("[data-search-empty]").hidden = visible.length > 0;
    root.querySelector("[data-result-count]").textContent = `${visible.length} ${t("catalog").toLowerCase()}${query ? ` · “${query}”` : ""}`;
    root.querySelectorAll("[data-category]").forEach((button) => button.classList.toggle("active", button.dataset.category === category));
    bindCartActions(root);
  };
  root.querySelector("[data-search-form]").addEventListener("submit", (event) => { event.preventDefault(); query = input.value; draw(); });
  root.querySelectorAll("[data-category]").forEach((button) => button.addEventListener("click", () => { category = button.dataset.category; draw(); }));
  root.querySelectorAll("[data-filter]").forEach((button) => button.addEventListener("click", () => { activeFilter = button.dataset.filter; root.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("active", item === button)); draw(); }));
  root.querySelector("[data-clear-search]").addEventListener("click", () => { query = ""; category = "all"; activeFilter = "all"; input.value = ""; draw(); });
  draw();
}

function renderProduct() {
  const product = findProduct(params.get("id"));
  if (!product) { root.innerHTML = `<div class="shell route-shell">${emptyRoute("Không tìm thấy sản phẩm", t("noProducts"))}</div>`; return; }
  chatProductId = product.id; document.title = `${product.name} · Shop Premium`;
  const related = products.filter((item) => item.id !== product.id && item.categoryKey === product.categoryKey).slice(0, 4);
  const variants = variantsFor(product);
  root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("catalog"), href: "search.html"}, {label: product.name}])}<section class="product-detail"><div class="detail-visual">${productVisual(product, true)}<span class="mock-ribbon">${t("mockBadge")}</span></div><div class="detail-copy"><div class="detail-title-row"><div><p class="product-category">${escapeHtml(product.category)}</p><h1>${escapeHtml(product.name)}</h1></div>${product.badge ? `<span class="product-badge standalone">${escapeHtml(product.badge)}</span>` : ""}</div><p class="detail-lead">${escapeHtml(product.description)}</p>
    <dl class="detail-summary"><div><dt>${t("stock")}</dt><dd class="in-stock">${t("stock", {count: product.stock})}</dd></div><div><dt>${t("duration")}</dt><dd>${escapeHtml(product.duration)}</dd></div><div><dt>${t("warranty")}</dt><dd>${escapeHtml(product.warranty)}</dd></div><div><dt>${t("category")}</dt><dd>${escapeHtml(product.category)}</dd></div></dl>
    ${variants.length ? `<fieldset class="variant-picker"><legend>${t("selectVariant")}</legend>${variants.map((variant) => `<a href="product.html?id=${encodeURIComponent(variant.id)}" class="variant-option${variant.id === product.id ? " active" : ""}"><span><strong>${escapeHtml(variant.label)}</strong><small>${t("stock", {count: variant.stock})}</small></span><b>${money(variant.price)}</b></a>`).join("")}</fieldset>` : ""}
    <div class="detail-purchase"><div class="detail-price"><small>${t("price")}</small><strong>${money(product.price)}</strong></div><label class="quantity-field"><span>${t("quantity")}</span><input data-product-quantity type="number" min="1" max="${product.stock}" value="1" /></label></div>
    <div class="detail-actions"><a class="primary-button" data-buy-product href="checkout.html?product=${encodeURIComponent(product.id)}&quantity=1">${t("buy")}${icon("arrow", 17)}</a><button class="secondary-button" type="button" data-add-cart="${escapeHtml(product.id)}">${icon("cart", 18)}${t("addCart")}</button><button class="secondary-button" type="button" data-open-chat>${icon("spark", 18)}${t("askAi")}</button></div><p class="secure-note">${icon("shield", 18)}${t("demoCaption")}</p></div></section>
    <section class="detail-content"><article><h2>${t("productDetails")}</h2><p>${escapeHtml(product.details)}</p></article><article><h2>${t("usage")}</h2><ol>${product.usage.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol></article><article><h2>${t("policy")}</h2><p>${escapeHtml(product.policy)}</p></article><article><h2>${t("faq")}</h2><div class="faq-list">${product.faq.map((item) => `<details><summary>${escapeHtml(item.q)}</summary><p>${escapeHtml(item.a)}</p></details>`).join("")}</div></article></section>
    ${related.length ? `<section class="store-section related-section"><div class="section-heading"><div>${icon("heart", 23)}<span><h2>${t("related")}</h2><p>${escapeHtml(product.category)}</p></span></div></div><div class="product-grid">${related.map((item) => productCard(item)).join("")}</div></section>` : ""}</div>`;
  const quantity = root.querySelector("[data-product-quantity]"); const buy = root.querySelector("[data-buy-product]");
  quantity.addEventListener("input", () => { const value = Math.max(1, Math.min(product.stock, Number(quantity.value) || 1)); buy.href = `checkout.html?product=${encodeURIComponent(product.id)}&quantity=${value}`; });
  root.querySelector("[data-add-cart]").addEventListener("click", () => { setCart(product.id, quantity.value); toast(t("addCart")); }); bindCartActions(root.querySelector(".related-section") || document.createElement("div"));
}

function renderCart() {
  const cart = getCart(); const product = findProduct(cart?.productId);
  if (!cart || !product) { root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("cart")}])}${emptyRoute(t("emptyCart"), t("introNote"))}</div>`; return; }
  root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("cart")}])}<div class="route-heading"><div><h1>${t("cart")}</h1><p>${t("orderSummary")}</p></div></div><section class="cart-layout"><div class="cart-item">${productVisual(product)}<div class="cart-item-copy"><h2>${escapeHtml(product.name)}</h2><p>${escapeHtml(product.description)}</p><div class="product-meta"><span>${escapeHtml(product.duration)}</span><span>${escapeHtml(product.warranty)}</span><span class="stock">${t("stock", {count: product.stock})}</span></div><button type="button" class="text-button danger" data-remove-cart>${t("remove")}</button></div><label class="quantity-field"><span>${t("quantity")}</span><input data-cart-quantity type="number" min="1" max="${product.stock}" value="${cart.quantity}" /></label></div><aside class="order-summary"><h2>${t("orderSummary")}</h2><dl><div><dt>${t("price")}</dt><dd>${money(product.price)}</dd></div><div><dt>${t("quantity")}</dt><dd data-summary-quantity>${cart.quantity}</dd></div><div class="summary-total"><dt>${t("subtotal")}</dt><dd data-summary-total>${money(product.price * cart.quantity)}</dd></div></dl><a class="primary-button full-button" data-cart-checkout href="checkout.html?product=${encodeURIComponent(product.id)}&quantity=${cart.quantity}">${t("continueCheckout")}${icon("arrow", 17)}</a><a class="secondary-button full-button" href="product.html?id=${encodeURIComponent(product.id)}">${t("backCatalog")}</a></aside></section></div>`;
  const input = root.querySelector("[data-cart-quantity]"); input.addEventListener("input", () => { const quantity = Math.max(1, Math.min(product.stock, Number(input.value) || 1)); input.value = quantity; setCart(product.id, quantity); root.querySelector("[data-summary-quantity]").textContent = quantity; root.querySelector("[data-summary-total]").textContent = money(product.price * quantity); root.querySelector("[data-cart-checkout]").href = `checkout.html?product=${encodeURIComponent(product.id)}&quantity=${quantity}`; });
  root.querySelector("[data-remove-cart]").addEventListener("click", () => { clearCart(); renderCart(); });
}

function renderCheckout() {
  const product = findProduct(params.get("product") || getCart()?.productId); const requestedQuantity = Number(params.get("quantity") || getCart()?.quantity || 1);
  if (!product) { root.innerHTML = `<div class="shell route-shell">${emptyRoute(t("emptyCart"), t("introNote"))}</div>`; return; }
  const quantity = Math.max(1, Math.min(product.stock, requestedQuantity)); const active = sessionAccount();
  root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("cart"), href: "cart.html"}, {label: t("checkout")}])}<div class="route-heading"><div><h1>${t("checkout")}</h1><p>${t("demoCaption")}</p></div><span class="mock-label">${t("mockBadge")}</span></div><section class="checkout-layout"><form class="checkout-form" data-checkout-form><h2>${t("contactInfo")}</h2><div class="form-grid"><label><span>${t("email")}</span><input name="email" type="email" value="${escapeHtml(active?.email || "")}" placeholder="you@example.com" /></label><label><span>${t("phone")} <small>(${t("optional")})</small></span><input name="phone" inputmode="tel" placeholder="09xxxxxxxx" /></label></div><label><span>${t("orderPassword")} <small>(${t("optional")})</small></span><input name="orderPassword" type="password" minlength="4" placeholder="••••" /><small>Bảo vệ trang tra cứu đơn hàng demo.</small></label><fieldset class="payment-options"><legend>${t("paymentMethod")}</legend><label><input type="radio" name="paymentMethod" value="vnd" checked /><span>${icon("shield", 20)}<strong>${t("bankQr")}</strong><small>QR mô phỏng, không thể thanh toán thật</small></span></label><label><input type="radio" name="paymentMethod" value="usdt" /><span>${icon("globe", 20)}<strong>${t("usdt")}</strong><small>Binance Pay / BEP20 mẫu</small></span></label></fieldset><p class="form-error" data-checkout-error role="alert" hidden></p><button class="primary-button full-button" type="submit">${t("createOrder")}${icon("arrow", 17)}</button></form><aside class="order-summary persistent"><h2>${t("orderSummary")}</h2><div class="summary-product">${productVisual(product)}<div><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.duration)} · ${escapeHtml(product.warranty)}</small></div></div><dl><div><dt>${t("price")}</dt><dd>${money(product.price)}</dd></div><div><dt>${t("quantity")}</dt><dd>${quantity}</dd></div><div class="summary-total"><dt>${t("subtotal")}</dt><dd>${money(product.price * quantity)}</dd></div></dl><p class="secure-note">${icon("shield", 18)}${t("demoCaption")}</p></aside></section></div>`;
  root.querySelector("[data-checkout-form]").addEventListener("submit", (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const email = String(form.get("email") || "").trim(); const phone = String(form.get("phone") || "").trim(); const error = root.querySelector("[data-checkout-error]");
    if ((!email || !/^\S+@\S+\.\S+$/.test(email)) && phone.replace(/\D/g, "").length < 8) { error.hidden = false; error.textContent = t("requiredContact"); return; }
    const order = createOrder({product, quantity, email, phone, paymentMethod: form.get("paymentMethod"), orderPassword: form.get("orderPassword")}); location.href = `order.html?code=${encodeURIComponent(order.publicCode)}`;
  });
}

function qrMarkup(value) {
  let seed = [...value].reduce((total, char) => total + char.charCodeAt(0), 0); const cells = [];
  for (let index = 0; index < 225; index += 1) { seed = (seed * 9301 + 49297) % 233280; cells.push(`<i${seed / 233280 > 0.48 ? ' class="on"' : ""}></i>`); }
  return `<div class="mock-qr" aria-label="Mock QR">${cells.join("")}</div>`;
}

function renderOrder() {
  const code = params.get("code") || sessionStorage.getItem("shop-premium-lookup-code"); let order = findOrder(code);
  if (!order) { root.innerHTML = `<div class="shell route-shell">${emptyRoute(t("orderNotFound"), t("lookupHint"), "lookup.html", t("lookup"))}</div>`; return; }
  const draw = () => {
    order = findOrder(code); const product = findProduct(order.productId); const isPending = order.status === "pending_payment"; const isPaid = order.status === "paid"; const isDelivered = order.status === "delivered";
    const paymentAmount = order.paymentMethod === "usdt" ? `${order.payment.amount} USDT` : money(order.payment.amount);
    root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("lookup"), href: "lookup.html"}, {label: order.publicCode}])}<div class="order-status-head"><div><span class="status-badge ${order.status}">${statusLabel(order.status)}</span><h1>${t("orderCreated")}</h1><p>${t("orderCode")}: <strong>${escapeHtml(order.publicCode)}</strong></p></div><button class="secondary-button" type="button" data-refresh-order>${icon("clock", 17)}${t("refresh")}</button></div><section class="order-layout"><div class="payment-card"><div class="payment-card-head"><div>${icon("shield", 24)}<span><h2>${isDelivered ? t("deliveryTitle") : t("paymentTitle")}</h2><p>${t("demoCaption")}</p></span></div><span class="mock-label">${t("mockBadge")}</span></div>${isPending ? `<div class="payment-body"><div class="qr-panel">${qrMarkup(order.publicCode)}<small>QR DEMO · ${escapeHtml(order.publicCode)}</small></div><dl class="payment-facts"><div><dt>${t("amount")}</dt><dd>${paymentAmount}</dd></div>${order.paymentMethod === "usdt" ? `<div><dt>Binance Pay ID</dt><dd data-copy-value>${escapeHtml(order.payment.account)}</dd></div><div><dt>Network</dt><dd>${escapeHtml(order.payment.network)}</dd></div>` : `<div><dt>${t("bank")}</dt><dd>${escapeHtml(order.payment.bank)}</dd></div><div><dt>${t("bankAccount")}</dt><dd data-copy-value>${escapeHtml(order.payment.account)}</dd></div><div><dt>${t("accountName")}</dt><dd>${escapeHtml(order.payment.accountName)}</dd></div>`}<div><dt>${t("transferNote")}</dt><dd data-copy-value>${escapeHtml(order.payment.memo)}</dd></div></dl></div>` : ""}
    ${isDelivered ? `<div class="delivery-box"><div class="delivery-item"><span>${icon("check", 21)}</span><div><strong>Tài khoản demo</strong><code>${escapeHtml(order.deliveredAccounts[0] || `demo-${order.publicCode.toLowerCase()}@example.com|Demo@123`)}</code></div><button type="button" class="secondary-button" data-copy="${escapeHtml(order.deliveredAccounts[0] || `demo-${order.publicCode.toLowerCase()}@example.com|Demo@123`)}">${icon("copy", 17)}${t("copy")}</button></div><div class="usage-guide"><h3>${t("usage")}</h3><pre>${escapeHtml(order.usageGuide)}</pre><button type="button" class="secondary-button" data-download-order>${icon("download", 17)}${t("download")}</button></div></div>` : ""}
    ${order.status === "cancelled" ? `<div class="cancelled-state">${icon("close", 30)}<strong>${t("cancelled")}</strong><p>${t("backCatalog")}</p></div>` : ""}
    </div><aside class="order-summary"><h2>${t("orderSummary")}</h2><div class="summary-product">${productVisual(product)}<div><strong>${escapeHtml(order.productName)}</strong><small>${t("quantity")}: ${order.quantity}</small></div></div><dl><div><dt>${t("amount")}</dt><dd>${order.paymentMethod === "usdt" ? `${order.payment.amount} USDT` : money(order.amount)}</dd></div><div><dt>${t("email")}</dt><dd>${escapeHtml(order.contact.email || order.contact.phone)}</dd></div><div><dt>${t("orderCode")}</dt><dd>${escapeHtml(order.publicCode)}</dd></div></dl><div class="order-actions">${isPending ? `<button class="primary-button full-button" type="button" data-simulate-paid>${t("simulatePaid")}</button><button class="text-button danger" type="button" data-cancel-order>${t("cancelOrder")}</button>` : ""}${isPaid ? `<button class="primary-button full-button" type="button" data-simulate-delivery>${t("simulateDelivery")}</button>` : ""}<a class="secondary-button full-button" href="search.html">${t("backCatalog")}</a></div></aside></section><ol class="order-timeline"><li class="done"><span>${icon("check", 17)}</span><div><strong>${t("orderCreated")}</strong><small>${new Date(order.createdAt).toLocaleString()}</small></div></li><li class="${["paid", "delivered"].includes(order.status) ? "done" : ""}"><span>${icon(["paid", "delivered"].includes(order.status) ? "check" : "clock", 17)}</span><div><strong>${t("preparing")}</strong><small>${order.paidAt ? new Date(order.paidAt).toLocaleString() : t("waitingPayment")}</small></div></li><li class="${isDelivered ? "done" : ""}"><span>${icon(isDelivered ? "check" : "package", 17)}</span><div><strong>${t("delivered")}</strong><small>${order.deliveredAt ? new Date(order.deliveredAt).toLocaleString() : t("receive")}</small></div></li></ol></div>`;
    bindOrderActions(order, draw);
  };
  draw();
}

function bindOrderActions(order, draw) {
  root.querySelector("[data-refresh-order]")?.addEventListener("click", draw);
  root.querySelector("[data-simulate-paid]")?.addEventListener("click", () => { updateOrder(order.publicCode, {status: "paid", paidAt: new Date().toISOString()}); draw(); });
  root.querySelector("[data-simulate-delivery]")?.addEventListener("click", () => { updateOrder(order.publicCode, {status: "delivered", deliveredAt: new Date().toISOString(), deliveredAccounts: [`demo-${order.publicCode.toLowerCase()}@example.com|Demo@123`]}); draw(); });
  root.querySelector("[data-cancel-order]")?.addEventListener("click", () => { updateOrder(order.publicCode, {status: "cancelled"}); draw(); });
  root.querySelectorAll("[data-copy], [data-copy-value]").forEach((button) => button.addEventListener("click", async () => { const value = button.dataset.copy || button.textContent.trim(); await navigator.clipboard?.writeText(value); toast(t("copied")); }));
  root.querySelector("[data-download-order]")?.addEventListener("click", () => { const blob = new Blob([`${order.productName}\n${order.deliveredAccounts.join("\n")}\n\n${order.usageGuide}`], {type: "text/plain;charset=utf-8"}); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${order.publicCode}.txt`; link.click(); URL.revokeObjectURL(link.href); });
}

function renderLookup() {
  root.innerHTML = `<div class="shell narrow-route">${breadcrumbs([{label: t("lookup")}])}<form class="lookup-card" data-lookup-form><div class="lookup-icon">${icon("search", 24)}</div><h1>${t("lookupTitle")}</h1><p>${t("lookupHint")}</p><label><span>${t("orderCode")}</span><input name="code" required placeholder="LH..." /></label><label><span>${t("email")} / ${t("phone")}</span><input name="contact" required placeholder="you@example.com" /></label><label><span>${t("orderPassword")} <small>(${t("optional")})</small></span><input name="orderPassword" type="password" /></label><p class="form-error" data-lookup-error role="alert" hidden></p><button class="primary-button full-button" type="submit">${t("findOrder")}${icon("arrow", 17)}</button></form></div>`;
  root.querySelector("[data-lookup-form]").addEventListener("submit", (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const order = findOrder(form.get("code")); const contact = String(form.get("contact") || "").trim().toLowerCase(); const password = String(form.get("orderPassword") || ""); const validContact = order && [order.contact.email, order.contact.phone].some((value) => String(value || "").toLowerCase() === contact); const validPassword = !order?.orderPassword || order.orderPassword === password; if (!order || !validContact || !validPassword) { const error = root.querySelector("[data-lookup-error]"); error.hidden = false; error.textContent = t("orderNotFound"); return; } sessionStorage.setItem("shop-premium-lookup-code", order.publicCode); location.href = `order.html?code=${encodeURIComponent(order.publicCode)}`; });
}

function renderAccount() {
  const active = sessionAccount();
  if (active) { root.innerHTML = `<div class="shell narrow-route">${breadcrumbs([{label: t("profile")}])}<section class="account-welcome">${icon("check", 30)}<h1>${t("welcome")}, ${escapeHtml(active.name)}</h1><p>${t("accountIntro")}</p><div><a class="primary-button" href="profile.html">${t("profile")}${icon("arrow", 17)}</a><button class="secondary-button" type="button" data-sign-out>${t("signOut")}</button></div></section></div>`; root.querySelector("[data-sign-out]").addEventListener("click", () => { logoutAccount(); location.reload(); }); return; }
  root.innerHTML = `<div class="shell narrow-route account-route">${breadcrumbs([{label: t("account")}])}<div class="account-tabs" role="tablist"><button class="active" type="button" role="tab" data-account-tab="login">${t("signIn")}</button><button type="button" role="tab" data-account-tab="register">${t("register")}</button></div><section class="account-card"><div class="account-copy"><div class="lookup-icon">${icon("user", 24)}</div><h1 data-account-title>${t("signIn")}</h1><p>${t("accountIntro")}</p></div><form data-login-form><label><span>${t("email")}</span><input name="email" type="email" required /></label><label><span>${t("password")}</span><input name="password" type="password" minlength="8" required /></label><p class="form-error" data-account-error role="alert" hidden></p><button class="primary-button full-button" type="submit">${t("signIn")}</button></form><form data-register-form hidden><label><span>${t("fullName")}</span><input name="name" minlength="2" required /></label><label><span>${t("email")}</span><input name="email" type="email" required /></label><label><span>${t("password")}</span><input name="password" type="password" minlength="8" required /></label><label><span>${t("confirmPassword")}</span><input name="confirmPassword" type="password" minlength="8" required /></label><p class="form-error" data-register-error role="alert" hidden></p><button class="primary-button full-button" type="submit">${t("createAccount")}</button></form></section></div>`;
  root.querySelectorAll("[data-account-tab]").forEach((button) => button.addEventListener("click", () => { const register = button.dataset.accountTab === "register"; root.querySelectorAll("[data-account-tab]").forEach((item) => item.classList.toggle("active", item === button)); root.querySelector("[data-login-form]").hidden = register; root.querySelector("[data-register-form]").hidden = !register; root.querySelector("[data-account-title]").textContent = register ? t("register") : t("signIn"); }));
  root.querySelector("[data-login-form]").addEventListener("submit", (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { loginAccount(form.get("email"), form.get("password")); location.href = "profile.html"; } catch { const error = root.querySelector("[data-account-error]"); error.hidden = false; error.textContent = t("invalidCredentials"); } });
  root.querySelector("[data-register-form]").addEventListener("submit", (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const error = root.querySelector("[data-register-error]"); if (form.get("password") !== form.get("confirmPassword")) { error.hidden = false; error.textContent = t("passwordMismatch"); return; } try { registerAccount({name: form.get("name"), email: form.get("email"), password: form.get("password")}); location.href = "profile.html"; } catch { error.hidden = false; error.textContent = t("accountExists"); } });
}

function orderTable(items) {
  if (!items.length) return `<div class="profile-empty">${icon("package", 30)}<strong>${t("noOrders")}</strong><p>${t("accountOrdersHint")}</p></div>`;
  return `<div class="order-table">${items.map((order) => `<a href="order.html?code=${encodeURIComponent(order.publicCode)}"><span><strong>${escapeHtml(order.productName)}</strong><small>${escapeHtml(order.publicCode)} · ${new Date(order.createdAt).toLocaleDateString()}</small></span><span><b>${money(order.amount)}</b><small class="status-text ${order.status}">${statusLabel(order.status)}</small></span>${icon("arrow", 17)}</a>`).join("")}</div>`;
}

function renderProfile() {
  const active = sessionAccount(); if (!active) { root.innerHTML = `<div class="shell route-shell">${emptyRoute(t("accountRequired"), t("accountIntro"), "account.html", t("signIn"))}</div>`; return; }
  let tab = params.get("tab") || "overview"; const items = accountOrders();
  const draw = () => {
    const content = tab === "overview" ? `<div class="profile-overview"><div><span>${t("fullName")}</span><strong>${escapeHtml(active.name)}</strong></div><div><span>${t("email")}</span><strong>${escapeHtml(active.email)}</strong></div><div><span>${t("customerGroup")}</span><strong>${t("member")}</strong></div><div><span>${t("joined")}</span><strong>${new Date(active.createdAt).toLocaleDateString()}</strong></div></div>`
      : tab === "orders" ? orderTable(items)
      : tab === "transactions" ? orderTable(items.filter((order) => order.status === "delivered"))
      : `<form class="security-form" data-password-form><h2>${t("savePassword")}</h2><label><span>${t("currentPassword")}</span><input type="password" name="currentPassword" required /></label><label><span>${t("newPassword")}</span><input type="password" name="newPassword" minlength="8" required /></label><p class="form-error" data-password-error hidden></p><button class="primary-button" type="submit">${t("savePassword")}</button></form>`;
    root.innerHTML = `<div class="shell route-shell">${breadcrumbs([{label: t("profile")}])}<section class="profile-layout"><aside class="profile-sidebar"><div class="profile-person">${icon("user", 27)}<span><strong>${escapeHtml(active.name)}</strong><small>${escapeHtml(active.email)}</small></span></div><nav><button class="${tab === "overview" ? "active" : ""}" data-profile-tab="overview">${icon("home", 18)}${t("overview")}</button><button class="${tab === "orders" ? "active" : ""}" data-profile-tab="orders">${icon("package", 18)}${t("orders")}</button><button class="${tab === "transactions" ? "active" : ""}" data-profile-tab="transactions">${icon("check", 18)}${t("transactions")}</button><button class="${tab === "security" ? "active" : ""}" data-profile-tab="security">${icon("shield", 18)}${t("security")}</button></nav><button class="text-button danger" type="button" data-sign-out>${t("signOut")}</button></aside><div class="profile-content"><div class="route-heading"><div><h1>${t(tab)}</h1><p>${tab === "orders" ? t("accountOrdersHint") : t("accountIntro")}</p></div></div>${content}</div></section></div>`;
    root.querySelectorAll("[data-profile-tab]").forEach((button) => button.addEventListener("click", () => { tab = button.dataset.profileTab; history.replaceState(null, "", `profile.html?tab=${tab}`); draw(); }));
    root.querySelector("[data-sign-out]").addEventListener("click", () => { logoutAccount(); location.href = "index.html"; });
    root.querySelector("[data-password-form]")?.addEventListener("submit", (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { changePassword(form.get("currentPassword"), form.get("newPassword")); toast(t("savePassword")); event.currentTarget.reset(); } catch { const error = root.querySelector("[data-password-error]"); error.hidden = false; error.textContent = t("invalidCredentials"); } });
  };
  draw();
}

mountChrome();
({home: renderHome, search: renderSearch, product: renderProduct, cart: renderCart, checkout: renderCheckout, order: renderOrder, lookup: renderLookup, account: renderAccount, profile: renderProfile}[page] || renderHome)();
createChatController({productId: chatProductId, contextText: chatProductId ? `RAG: ${findProduct(chatProductId)?.name}` : "RAG từ catalog demo"});
