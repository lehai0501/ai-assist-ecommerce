# LeHai AI Ecommerce Demo

Web demo độc lập cho đồ án AI, mô phỏng storefront LeHai Premium Store bằng dữ liệu giả đã chuẩn hóa. Project này không kết nối Core API, Telegram, thanh toán, đơn hàng, kho thật hoặc secret production.

## Tài liệu làm việc nhóm

- [Tổng quan hệ thống](docs/PROJECT_OVERVIEW.md)
- [Phân công bốn thành viên](docs/TEAM_ASSIGNMENTS.md)
- [API contract](docs/API_CONTRACT.md)
- [Kế hoạch bảy ngày](docs/WEEK_PLAN.md)
- [Mẫu AI Usage Log](docs/AI_USAGE_LOG.md)

Giai đoạn đầu, frontend được phép dùng mock JSON theo `docs/API_CONTRACT.md`. AI API chỉ được tích hợp ở backend sau khi dữ liệu, giao diện và contract đã ổn định.

## Phạm vi

- Storefront responsive với header, danh mục, hero, promo, benefits và catalog 15 sản phẩm mẫu.
- Trang chi tiết sản phẩm riêng tại `product.html?id=...`, giống luồng production nhưng không có tài khoản, checkout hoặc thanh toán.
- Chat RAG gọi backend server-side; backend truy hồi dữ liệu catalog trước khi gửi context cho model.
- AI Content Studio tại `admin.html` gọi backend để chuẩn hóa nội dung, giữ nguyên các dữ kiện khóa và chờ admin duyệt.

## Chạy local

Từ thư mục này, chạy server demo:

```powershell
$env:LEHAI_AI_API_KEY="sk-..."
node server.mjs
```

Mở `http://127.0.0.1:4173/` và `http://127.0.0.1:4173/admin.html`.

Không mở bằng `file://` nếu muốn dùng API. Nếu chưa cấu hình `LEHAI_AI_API_KEY`, giao diện sẽ báo rõ `AI service chưa sẵn sàng` thay vì tự trả lời giả. Có thể đổi model bằng `$env:LEHAI_AI_MODEL`.

## Tích hợp sau này

Backend hiện có hai route:

- `POST /api/chat`: truy hồi 4 sản phẩm liên quan từ catalog, sau đó gọi model với context và quy tắc không bịa.
- `POST /api/normalize-content`: lấy mô tả thô, gọi model trả JSON có cấu trúc rồi backend ghi đè lại giá, thời hạn, bảo hành và tình trạng từ dữ liệu gốc.

Thiết kế tích hợp dùng mô hình hybrid:

- Giá, tồn kho, thời hạn và bảo hành lấy trực tiếp từ dữ liệu có cấu trúc để luôn chính xác.
- AI nhận diện ý định, hiểu câu hỏi tự nhiên hoặc sai chính tả, tổng hợp mô tả và hướng dẫn, đồng thời từ chối khi dữ liệu không đủ.

Adapter nối web thật được giữ ở repository private của chủ dự án. Demo này không chứa API key, Core API, Telegram, tài khoản, thanh toán hoặc đơn hàng production.
