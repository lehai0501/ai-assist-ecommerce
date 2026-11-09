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
- Chatbot gọi mock API server-side; backend lọc catalog theo nhu cầu, ngân sách, thời hạn và tồn kho.
- AI Content Studio tại `admin.html` gọi mock API để tạo nội dung theo từ khóa, giọng văn, kênh và độ dài, giữ nguyên các dữ kiện khóa và chờ admin duyệt.

## Chạy local

Từ thư mục này, chạy server demo:

```powershell
npm start
```

Mở `http://127.0.0.1:4173/` và `http://127.0.0.1:4173/admin.html`.

Không mở bằng `file://` nếu muốn dùng API. Bản demo hiện chạy hoàn toàn bằng dữ liệu cục bộ, không cần API key hoặc kết nối dịch vụ AI bên ngoài.

## Tích hợp sau này

Backend hiện có hai route:

- `POST /api/chat`: phân tích câu hỏi, lọc sản phẩm theo catalog và trả tối đa ba recommendation dùng ID thật.
- `POST /api/generate-content`: tạo bản nháp có cấu trúc theo lựa chọn của Content Studio.
- `POST /api/normalize-content`: alias tương thích cho giao diện cũ.

Thiết kế tích hợp dùng mô hình hybrid:

- Giá, tồn kho, thời hạn và bảo hành lấy trực tiếp từ dữ liệu có cấu trúc để luôn chính xác.
- Logic recommendation nhận diện ý định cơ bản, tổng hợp mô tả và yêu cầu làm rõ khi dữ liệu không đủ.

Adapter nối web thật được giữ ở repository private của chủ dự án. Demo này không chứa API key, Core API, Telegram, tài khoản, thanh toán hoặc đơn hàng production.
