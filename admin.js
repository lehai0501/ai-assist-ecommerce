const {products} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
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
$("#contentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const raw = $("#studioRaw").value.trim();
  $("#draftStatus").textContent = "Đã kiểm tra";
  $("#draftStatus").className = "draft-status ready";
  $("#draftContent").innerHTML = `<div class="fact-lock"><span>✓</span><strong>Trường khóa được giữ nguyên</strong><small>Giá ${money(selected.price)} · ${selected.duration} · bảo hành ${selected.warranty}</small></div><article class="draft-block"><span>Giới thiệu</span><p>${selected.name} là lựa chọn phù hợp cho nhu cầu cá nhân. ${raw || selected.description}</p></article><article class="draft-block"><span>Hướng dẫn sử dụng</span><ol>${selected.usage.map((item) => `<li>${item}</li>`).join("")}</ol></article><article class="draft-block"><span>Lưu ý</span><ul><li>Đọc kỹ điều kiện sử dụng trước khi bắt đầu.</li><li>Không thay đổi thông tin tài khoản nếu chưa có hướng dẫn.</li><li>Liên hệ hỗ trợ khi gặp lỗi ngoài nội dung đã công bố.</li></ul></article><article class="draft-block"><span>FAQ đề xuất</span>${selected.faq.map((item) => `<details><summary>${item.q}</summary><p>${item.a}</p></details>`).join("")}</article>`;
  $("#draftActions").hidden = false;
});
$("#approveDraft").addEventListener("click", () => {$("#draftStatus").textContent = "Đã duyệt demo"; $("#draftStatus").className = "draft-status approved"; $("#draftActions").hidden = true;});
$("#rejectDraft").addEventListener("click", () => {$("#draftStatus").textContent = "Đã từ chối"; $("#draftStatus").className = "draft-status rejected"; $("#draftActions").hidden = true;});
selectProduct(selected);
