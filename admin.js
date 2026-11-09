const {products} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"})[character]);
let selected = products[0];

function emptyDraft() {
  $("#draftStatus").textContent = "Chưa tạo";
  $("#draftStatus").className = "draft-status";
  $("#draftActions").hidden = true;
  $("#draftContent").innerHTML = `<div class="draft-empty"><span>✎</span><strong>Bản nháp sẽ xuất hiện ở đây</strong><small>Chọn sản phẩm và bấm tạo bản nháp để bắt đầu.</small></div>`;
}

function selectProduct(product) {
  selected = product;
  $("#studioPrice").value = money(product.price);
  $("#studioDuration").value = product.duration;
  $("#studioWarranty").value = product.warranty;
  $("#studioAvailability").value = product.availability;
  $("#studioStock").value = `${product.stock} sản phẩm mẫu`;
  $("#studioKeywords").value = product.keywords.slice(0, 4).join(", ");
  $("#studioRaw").value = `${product.description} ${product.details}`;
  emptyDraft();
}

function renderDraft(payload) {
  const {draft, lockedFacts, settings} = payload;
  $("#draftStatus").textContent = "Chờ người bán duyệt";
  $("#draftStatus").className = "draft-status ready";
  $("#draftContent").innerHTML = `
    <div class="fact-lock"><span>✓</span><strong>Dữ kiện catalog được giữ nguyên</strong><small>${escapeHtml(lockedFacts.name)} · ${money(lockedFacts.price)} · ${escapeHtml(lockedFacts.duration)} · bảo hành ${escapeHtml(lockedFacts.warranty)} · ${escapeHtml(lockedFacts.availability)} · tồn ${escapeHtml(lockedFacts.stock)}</small></div>
    <div class="draft-settings"><span>Giọng: ${escapeHtml(settings.tone)}</span><span>Kênh: ${escapeHtml(settings.channel)}</span><span>Độ dài: ${escapeHtml(settings.length)}</span></div>
    <article class="draft-block"><span>Tiêu đề đề xuất</span><p><strong>${escapeHtml(draft.title)}</strong></p></article>
    <article class="draft-block"><span>Mô tả ngắn</span><p>${escapeHtml(draft.shortDescription)}</p></article>
    <article class="draft-block"><span>Mô tả chi tiết</span><p>${escapeHtml(draft.introduction)}</p></article>
    <article class="draft-block"><span>Đối tượng phù hợp</span><ul>${draft.targetAudience.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></article>
    <article class="draft-block"><span>Hướng dẫn sử dụng</span><ol>${draft.usage.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol></article>
    <article class="draft-block"><span>Lưu ý</span><ul>${draft.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></article>
    <article class="draft-block marketing-block"><span>Nội dung quảng cáo</span><p>${escapeHtml(draft.marketingContent)}</p></article>
    <article class="draft-block"><span>FAQ đề xuất</span>${draft.faq.map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</article>`;
  $("#draftActions").hidden = false;
}

async function generateDraft() {
  const submit = $("#generateDraft");
  submit.disabled = true;
  $("#draftStatus").textContent = "Đang tạo bản nháp";
  $("#draftStatus").className = "draft-status ready";
  $("#draftActions").hidden = true;
  $("#draftContent").innerHTML = `<div class="draft-empty"><span>✦</span><strong>Đang tạo nội dung</strong><small>Mock API đang áp dụng kênh, giọng văn và độ dài đã chọn.</small></div>`;

  try {
    const response = await fetch("/api/generate-content", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        productId: selected.id,
        keywords: $("#studioKeywords").value,
        tone: $("#studioTone").value,
        channel: $("#studioChannel").value,
        length: $("#studioLength").value,
        raw: $("#studioRaw").value.trim()
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Dịch vụ tạo nội dung chưa sẵn sàng.");
    renderDraft(payload);
  } catch (error) {
    $("#draftStatus").textContent = "Không thể tạo";
    $("#draftStatus").className = "draft-status rejected";
    $("#draftContent").innerHTML = `<div class="draft-empty"><span>!</span><strong>Không thể tạo bản nháp</strong><small>${escapeHtml(error.message)}</small></div>`;
  } finally {
    submit.disabled = false;
  }
}

$("#studioProduct").innerHTML = products.map((product) => `<option value="${product.id}">${product.name}</option>`).join("");
$("#studioProduct").addEventListener("change", (event) => selectProduct(products.find((product) => product.id === event.target.value)));
$("#contentForm").addEventListener("submit", (event) => {event.preventDefault(); generateDraft();});
$("#regenerateDraft").addEventListener("click", generateDraft);
$("#approveDraft").addEventListener("click", () => {$("#draftStatus").textContent = "Đã duyệt demo"; $("#draftStatus").className = "draft-status approved"; $("#draftActions").hidden = true;});
$("#rejectDraft").addEventListener("click", () => {$("#draftStatus").textContent = "Đã từ chối"; $("#draftStatus").className = "draft-status rejected"; $("#draftActions").hidden = true;});
selectProduct(selected);
