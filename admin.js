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
  $("#studioDelivery").value = "Giao tự động qua Email/Inbox";
  $("#studioRaw").value = `${product.description} ${product.details}`;
  $("#studioKeywords").value = "";

  $("#draftStatus").textContent = "Chưa tạo";
  $("#draftStatus").className = "draft-status";
  $("#draftActions").hidden = true;
  $("#draftContent").innerHTML = `<div class="draft-empty"><span>✎</span><strong>Bản nháp sẽ xuất hiện ở đây</strong><small>Chọn sản phẩm và bấm chuẩn hóa để bắt đầu.</small></div>`;
}

$("#studioProduct").innerHTML = products.map((product) => `<option value="${product.id}">${product.name}</option>`).join("");
$("#studioProduct").addEventListener("change", (event) => selectProduct(products.find((product) => product.id === event.target.value)));

async function handleGenerate(event) {
  if (event) event.preventDefault();

  const keywords = $("#studioKeywords").value.trim();
  const tone = $("#studioTone").options[$("#studioTone").selectedIndex].text;
  const channel = $("#studioChannel").options[$("#studioChannel").selectedIndex].text;
  const length = $("#studioLength").options[$("#studioLength").selectedIndex].text;

  const submitBtn = $("#contentForm button[type='submit']");
  submitBtn.disabled = true;

  $("#draftStatus").textContent = "AI đang xử lý (Giả lập)";
  $("#draftStatus").className = "draft-status ready";
  $("#draftActions").hidden = true;
  $("#draftContent").innerHTML = `<div class="draft-empty"><span>✦</span><strong>Đang tạo nội dung giả lập...</strong><small>Mô phỏng thời gian chờ mạng...</small></div>`;

  try {
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Logic điều chỉnh độ dài văn bản
    let descriptionText = "";
    if (length === "Ngắn gọn") {
        descriptionText = `Sản phẩm số ${selected.name} chính chủ, cấp quyền truy cập ngay lập tức. Tính năng nổi bật: ${keywords || "Hoạt động ổn định, bảo mật cao"}.`;
    } else if (length === "Chi tiết") {
        descriptionText = `Sản phẩm số ${selected.name} cung cấp giải pháp toàn diện cho nhu cầu của bạn. Khách hàng sẽ nhận được tài khoản/key bản quyền chính chủ ngay sau khi thanh toán. Trải nghiệm mượt mà, đầy đủ tính năng cao cấp. Từ khóa nổi bật: ${keywords || "Bảo mật tuyệt đối, update liên tục, hỗ trợ 24/7"}.`;
    } else {
        descriptionText = `Sản phẩm số ${selected.name} chính hãng. Hệ thống tự động gửi thông tin kích hoạt. Nổi bật với: ${keywords || "Ổn định, an toàn"}.`;
    }

    const draft = {
        lockedFacts: {
            price: selected.price,
            duration: selected.duration,
            warranty: selected.warranty,
            condition: "Hoạt động 100% / Chính chủ"
        },
        title: `[${tone}] ${selected.name}`,
        detailedDescription: descriptionText,
        targetAudience: "Học sinh, sinh viên, người làm việc tự do hoặc dân văn phòng cần công cụ số làm việc từ xa.",
        adContent: `🔥 CỰC CHÁY TRÊN ${channel.toUpperCase()} 🔥\nSở hữu ngay ${selected.name} giá siêu tốt!\n✅ Kích hoạt tức thì\n✅ Bảo hành ${selected.warranty}\nChốt đơn inbox ngay nhé!`,
        usage: [
            "Bước 1: Kiểm tra email hoặc tin nhắn hệ thống để nhận thông tin đăng nhập/key bản quyền.",
            "Bước 2: Đăng nhập vào trang chủ chính thức của ứng dụng/phần mềm.",
            "Bước 3: Đổi mật khẩu ngay lập tức (nếu là tài khoản cấp sẵn) để đảm bảo quyền riêng tư."
        ],
        warnings: [
            "Tuyệt đối không chia sẻ thông tin đăng nhập hoặc key bản quyền cho người thứ 3.",
            "Không vi phạm chính sách của nhà phát hành để tránh tình trạng bị khóa tài khoản."
        ],
        faq: [
            { question: "Sau khi thanh toán bao lâu thì tôi nhận được tài khoản?", answer: "Hệ thống giao hàng tự động. Bạn sẽ nhận được thông tin ngay lập tức (1-3 phút)." },
            { question: "Nếu tài khoản gặp lỗi trong quá trình sử dụng thì sao?", answer: `Bạn hoàn toàn yên tâm, shop cam kết bảo hành ${selected.warranty} 1 đổi 1 trong thời gian ${selected.duration} nếu có lỗi từ nhà sản xuất.` }
        ]
    };

    $("#draftStatus").textContent = "Chờ người bán duyệt";
    $("#draftStatus").className = "draft-status ready";
    $("#draftContent").innerHTML = `
      <div class="fact-lock">
        <span>✓</span><strong>Backend đã khóa dữ kiện gốc</strong>
        <small>Giá ${money(draft.lockedFacts.price)} · ${escapeHtml(draft.lockedFacts.duration)} · bảo hành ${escapeHtml(draft.lockedFacts.warranty)} · Tình trạng: ${draft.lockedFacts.condition}</small>
      </div>
      <article class="draft-block"><span>Tiêu đề đề xuất</span><p><strong>${escapeHtml(draft.title)}</strong></p></article>
      <article class="draft-block"><span>Mô tả chi tiết</span><p>${escapeHtml(draft.detailedDescription)}</p></article>
      <article class="draft-block"><span>Đối tượng phù hợp</span><p>${escapeHtml(draft.targetAudience)}</p></article>
      <article class="draft-block"><span>Nội dung quảng cáo (${channel})</span><p style="white-space: pre-line">${escapeHtml(draft.adContent)}</p></article>
      <article class="draft-block"><span>Hướng dẫn kích hoạt & Sử dụng</span><ol>${draft.usage.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol></article>
      <article class="draft-block"><span>Lưu ý bảo mật (Sản phẩm số)</span><ul>${draft.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></article>
      <article class="draft-block"><span>FAQ đề xuất</span>${draft.faq.map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</article>
    `;
    $("#draftActions").hidden = false;

  } catch (error) {
    $("#draftStatus").textContent = "Lỗi tạo bản nháp";
    $("#draftStatus").className = "draft-status rejected";
    $("#draftContent").innerHTML = `<div class="draft-empty"><span>!</span><strong>Không thể tạo bản nháp</strong><small>${escapeHtml(error.message)}</small></div>`;
  } finally {
    submitBtn.disabled = false;
  }
}

// Bắt sự kiện form submit và nút Tạo lại
$("#contentForm").addEventListener("submit", handleGenerate);
$("#regenerateDraft").addEventListener("click", () => handleGenerate());

// Xử lý các nút Duyệt/Từ chối
$("#approveDraft").addEventListener("click", () => {
    $("#draftStatus").textContent = "Đã duyệt demo";
    $("#draftStatus").className = "draft-status approved";
    $("#draftActions").hidden = true;
});

$("#rejectDraft").addEventListener("click", () => {
    $("#draftStatus").textContent = "Đã từ chối";
    $("#draftStatus").className = "draft-status rejected";
    $("#draftActions").hidden = true;
});

selectProduct(selected);