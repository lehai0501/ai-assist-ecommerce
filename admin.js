const {products} = window.DEMO_DATA;
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("vi-VN", {style: "currency", currency: "VND", maximumFractionDigits: 0}).format(value);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"})[character]);
let selected = products[0];

function selectProduct(product) {
    if (!product) return;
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

    // 1. Validate Input (Từ khóa)
    const keywords = $("#studioKeywords").value.trim();
    if (!keywords) {
        alert("Cảnh báo: Vui lòng nhập từ khóa SEO mong muốn trước khi chạy chuẩn hóa!");
        $("#studioKeywords").focus();
        return;
    }

    const tone = $("#studioTone").options[$("#studioTone").selectedIndex].text;
    const channel = $("#studioChannel").options[$("#studioChannel").selectedIndex].text;
    const length = $("#studioLength").options[$("#studioLength").selectedIndex].text;

    const submitBtn = $("#contentForm button[type='submit']");
    submitBtn.disabled = true;

    $("#draftStatus").textContent = "Đang kiểm tra & chuẩn hóa (Giả lập)...";
    $("#draftStatus").className = "draft-status ready";
    $("#draftActions").hidden = true;
    $("#draftContent").innerHTML = `<div class="draft-empty"><span>✦</span><strong>Đang phân tích dữ liệu...</strong></div>`;

    try {
        await new Promise(resolve => setTimeout(resolve, 800));

        // Logic điều chỉnh độ dài văn bản
        let descriptionText = "";
        if (length === "Ngắn gọn") {
            descriptionText = `Sản phẩm số ${selected.name} chính chủ, cấp quyền truy cập ngay lập tức. Tính năng nổi bật: ${keywords}.`;
        } else if (length === "Chi tiết") {
            descriptionText = `Sản phẩm số ${selected.name} cung cấp giải pháp toàn diện cho nhu cầu của bạn. Khách hàng sẽ nhận được tài khoản/key bản quyền chính chủ ngay sau khi thanh toán. Trải nghiệm mượt mà, đầy đủ tính năng cao cấp. Từ khóa nổi bật: ${keywords}.`;
        } else {
            descriptionText = `Sản phẩm số ${selected.name} chính hãng. Hệ thống tự động gửi thông tin kích hoạt. Nổi bật với: ${keywords}.`;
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
                "Bước 2: Đăng nhập vào trang chủ chính thức của ứng dụng/phần mềm."
            ],
            warnings: [
                "Tuyệt đối không chia sẻ thông tin đăng nhập hoặc key bản quyền cho người thứ 3."
            ],
            faq: [
                { question: "Sau khi thanh toán bao lâu thì tôi nhận được tài khoản?", answer: "Hệ thống giao hàng tự động. Bạn sẽ nhận được thông tin ngay lập tức (1-3 phút)." }
            ]
        };

        // 2. Guardrails Logic: So sánh dữ kiện trước và sau khi AI sinh
        const changedKeys = [];
        if (draft.lockedFacts.price !== selected.price) changedKeys.push("Giá");
        if (draft.lockedFacts.duration !== selected.duration) changedKeys.push("Thời hạn");
        if (draft.lockedFacts.warranty !== selected.warranty) changedKeys.push("Bảo hành");

        const isPassed = changedKeys.length === 0;

        // 3. Hiển thị UI Validation
        const validationBanner = isPassed
            ? `<div class="fact-lock"><span>✓</span><strong>Validation Passed</strong><small>Dữ kiện gốc khớp hoàn toàn. Không phát hiện thay đổi sai lệch.</small></div>`
            : `<div class="fact-lock" style="color: var(--danger); background: oklch(95% .04 25);"><span>!</span><strong>Validation Failed - Changed Keys: ${changedKeys.join(", ")}</strong><small>Hệ thống tự động chặn phê duyệt do AI làm sai lệch dữ kiện cốt lõi.</small></div>`;

        $("#draftStatus").textContent = isPassed ? "Chờ duyệt" : "Lỗi dữ liệu";
        $("#draftStatus").className = isPassed ? "draft-status ready" : "draft-status rejected";

        $("#draftContent").innerHTML = `
            ${validationBanner}
            <article class="draft-block"><span>Tiêu đề đề xuất</span><p><strong>${escapeHtml(draft.title)}</strong></p></article>
            <article class="draft-block"><span>Mô tả chi tiết</span><p>${escapeHtml(draft.detailedDescription)}</p></article>
            <article class="draft-block">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <span>Nội dung quảng cáo (${channel})</span>
                    <button type="button" id="copyAdBtn" style="padding: 4px 10px; font-size: 11px; border: 1px solid var(--line); border-radius: 6px; background: #fff; cursor: pointer;">Sao chép</button>
                </div>
                <p style="white-space: pre-line">${escapeHtml(draft.adContent || "")}</p>
            </article>
            <article class="draft-block"><span>Hướng dẫn kích hoạt & Sử dụng</span><ol>${draft.usage.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol></article>
            <article class="draft-block"><span>FAQ đề xuất</span>${draft.faq.map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</article>
        `;

        $("#draftActions").hidden = false;

        // 4. Khóa/Mở nút Duyệt dựa trên Validation
        const approveBtn = $("#approveDraft");
        approveBtn.disabled = !isPassed;
        approveBtn.style.opacity = isPassed ? "1" : "0.5";
        approveBtn.style.cursor = isPassed ? "pointer" : "not-allowed";

        // Logic copy nhanh
        $("#copyAdBtn").addEventListener("click", () => {
            navigator.clipboard.writeText(draft.adContent || "");
            $("#copyAdBtn").textContent = "Đã sao chép!";
            $("#copyAdBtn").style.borderColor = "var(--success)";
            setTimeout(() => {
                $("#copyAdBtn").textContent = "Sao chép";
                $("#copyAdBtn").style.borderColor = "var(--line)";
            }, 2000);
        });

    } catch (error) {
        $("#draftStatus").textContent = "Lỗi hệ thống";
        $("#draftStatus").className = "draft-status rejected";
        $("#draftContent").innerHTML = `<div class="draft-empty"><span>!</span><strong>Không thể chuẩn hóa nội dung</strong><small>${escapeHtml(error.message)}</small></div>`;
    } finally {
        submitBtn.disabled = false;
    }
}

// Gắn sự kiện submit
$("#contentForm").addEventListener("submit", handleGenerate);

// Đảm bảo nút tồn tại trước khi gắn sự kiện
document.addEventListener("click", (e) => {
    if (e.target && e.target.id === 'regenerateDraft') {
        handleGenerate();
    }
    if (e.target && e.target.id === 'approveDraft') {
        if (e.target.disabled) return;
        $("#draftStatus").textContent = "Đã duyệt";
        $("#draftStatus").className = "draft-status approved";
        $("#draftActions").hidden = true;
    }
    if (e.target && e.target.id === 'rejectDraft') {
        $("#draftStatus").textContent = "Đã từ chối";
        $("#draftStatus").className = "draft-status rejected";
        $("#draftActions").hidden = true;
    }
});

selectProduct(selected);