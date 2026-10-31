const {products} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"})[character]);
let selected = products[0];

function selectProduct(product) {
  selected = product;
  $("#studioPrice").value = money(product.price);
  $("#studioDuration").value = product.duration;
  $("#studioWarranty").value = product.warranty;
  $("#studioDelivery").value = "Giao theo hướng dẫn";
  $("#studioRaw").value = `${product.description} ${product.details}`;
  $("#draftStatus").textContent = "Chưa tạo";
  $("#draftStatus").className = "draft-status";
  $("#draftActions").hidden = true;
  $("#draftContent").innerHTML = `<div class="draft-empty"><span>✎</span><strong>Bản nháp sẽ xuất hiện ở đây</strong><small>Chọn sản phẩm và bấm chuẩn hóa để bắt đầu.</small></div>`;
}

$("#studioProduct").innerHTML = products.map((product) => `<option value="${product.id}">${product.name}</option>`).join("");
$("#studioProduct").addEventListener("change", (event) => selectProduct(products.find((product) => product.id === event.target.value)));
$("#contentForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const raw = $("#studioRaw").value.trim();
  const submit = event.submitter;
  submit.disabled = true;
  $("#draftStatus").textContent = "AI đang xử lý";
  $("#draftStatus").className = "draft-status ready";
  $("#draftActions").hidden = true;
  $("#draftContent").innerHTML = `<div class="draft-empty"><span>✦</span><strong>Đang chuẩn hóa nội dung</strong><small>AI đang biên tập nhưng không được thay đổi các trường khóa.</small></div>`;
  try {
    const response = await fetch("/api/normalize-content", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({productId: selected.id, raw, delivery: $("#studioDelivery").value})});
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "AI service chưa sẵn sàng.");
    const draft = payload.draft;
    $("#draftStatus").textContent = "Chờ người bán duyệt";
    $("#draftStatus").className = "draft-status ready";
    $("#draftContent").innerHTML = `<div class="fact-lock"><span>✓</span><strong>Backend đã khóa dữ kiện gốc</strong><small>Giá ${money(draft.lockedFacts.price)} · ${escapeHtml(draft.lockedFacts.duration)} · bảo hành ${escapeHtml(draft.lockedFacts.warranty)}</small></div><article class="draft-block"><span>Tiêu đề đề xuất</span><p><strong>${escapeHtml(draft.title)}</strong></p></article><article class="draft-block"><span>Mô tả ngắn</span><p>${escapeHtml(draft.shortDescription)}</p></article><article class="draft-block"><span>Giới thiệu</span><p>${escapeHtml(draft.introduction)}</p></article><article class="draft-block"><span>Hướng dẫn sử dụng</span><ol>${draft.usage.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol></article><article class="draft-block"><span>Lưu ý</span><ul>${draft.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></article><article class="draft-block"><span>FAQ đề xuất</span>${draft.faq.map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</article>`;
    $("#draftActions").hidden = false;
  } catch (error) {
    $("#draftStatus").textContent = "Chưa kết nối AI";
    $("#draftStatus").className = "draft-status rejected";
    $("#draftContent").innerHTML = `<div class="draft-empty"><span>!</span><strong>Không thể tạo bản nháp</strong><small>${escapeHtml(error.message)}</small></div>`;
  } finally {
    submit.disabled = false;
  }
});
$("#approveDraft").addEventListener("click", () => {$("#draftStatus").textContent = "Đã duyệt demo"; $("#draftStatus").className = "draft-status approved"; $("#draftActions").hidden = true;});
$("#rejectDraft").addEventListener("click", () => {$("#draftStatus").textContent = "Đã từ chối"; $("#draftStatus").className = "draft-status rejected"; $("#draftActions").hidden = true;});
selectProduct(selected);
