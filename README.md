# Shop Premium AI Ecommerce Demo

Storefront Shop Premium có chế độ mock để demo offline và adapter backend để chuyển sang Core API/AI thật bằng biến môi trường. Secret chỉ tồn tại ở server.

Ban demo chinh la Next.js (`src/app`, `src/components`, `public/demo-assets/products.json`). Cac file HTML/JS cu o thu muc goc la legacy, khong dung lam entrypoint.

## Tài liệu làm việc nhóm

- [Tổng quan hệ thống](docs/PROJECT_OVERVIEW.md)
- [Phân công bốn thành viên](docs/TEAM_ASSIGNMENTS.md)
- [API contract](docs/API_CONTRACT.md)
- [Kế hoạch bảy ngày](docs/WEEK_PLAN.md)
- [Mẫu AI Usage Log](docs/AI_USAGE_LOG.md)

Giai đoạn đầu, frontend được phép dùng mock JSON theo `docs/API_CONTRACT.md`. AI API chỉ được tích hợp ở backend sau khi dữ liệu, giao diện và contract đã ổn định.

## Phạm vi

- Storefront responsive với catalog, tìm kiếm/danh mục, chi tiết và phân loại sản phẩm, giỏ hàng và checkout.
- Tài khoản cục bộ, hồ sơ, lịch sử đơn/giao dịch, tra cứu đơn, VietQR và trạng thái giao hàng mô phỏng bằng dữ liệu server local.
- Bốn ngôn ngữ VI/EN/HI/RU cho các luồng storefront chính; không gọi kho, thanh toán, webhook hoặc giao hàng thật.
- Chatbot gửi `question`, `productId` và 8 lượt hội thoại gần nhất; backend giữ quyền chọn sản phẩm từ catalog.
- AI Content Studio tại `/admin` dùng Structured Output, giữ nguyên các dữ kiện khóa và chờ admin duyệt.
- Admin có thể chọn chiến lược tư vấn theo mức phù hợp, tồn kho hoặc lợi nhuận. Giá vốn và phí chỉ tồn tại ở backend.

## Chạy local

Từ thư mục này, chạy server demo:

```powershell
npm install
npm run build
npm start
```

Mở `http://127.0.0.1:4173/` và `http://127.0.0.1:4173/admin`. Có thể đi trọn luồng mua hàng bằng thanh toán/giao hàng mô phỏng trên trang đơn.

Không mở bằng `file://` nếu muốn dùng API. Bản demo hiện chạy hoàn toàn bằng dữ liệu cục bộ, không cần API key hoặc kết nối dịch vụ AI bên ngoài.

## API và chuyển sang production

Backend hiện có hai route:

- `POST /api/chat`: phân tích câu hỏi, lọc sản phẩm theo catalog và trả tối đa ba recommendation dùng ID thật.
- `POST /api/generate-content`: tạo bản nháp có cấu trúc theo lựa chọn của Content Studio (yêu cầu phiên admin).
- `POST /api/normalize-content`: alias tương thích cho giao diện cũ.
- `GET/PUT /api/admin/advisor-settings`: cấu hình xếp hạng và nâng gói, chỉ dành cho admin.

Thiết kế tích hợp dùng mô hình hybrid:

- Giá, tồn kho, thời hạn và bảo hành lấy trực tiếp từ dữ liệu có cấu trúc để luôn chính xác.
- Logic recommendation nhận diện ý định cơ bản, tổng hợp mô tả và yêu cầu làm rõ khi dữ liệu không đủ.
- Chatbot luôn loại sản phẩm hết hàng/vượt ngân sách trước khi xếp hạng; khi có đủ chi phí backend mới được ưu tiên lợi nhuận.

Xem [hướng dẫn kết nối API thật](docs/REAL_API_SETUP.md) và sao chép `.env.example` thành `.env.local`. Chế độ mặc định vẫn là mock; bật `AI_BACKEND_MODE=router` để gọi 9router local qua OpenAI-compatible API, hoặc bật `STORE_BACKEND_MODE=core`/`AI_BACKEND_MODE=remote` theo từng phần để chuyển đổi có kiểm soát.

Xem [hướng dẫn chạy 9router cho ngày demo](docs/9ROUTER_SETUP.md) để kiểm tra model, token, fallback và tên miền.

Trên Windows, có thể nhấp đúp `START_DEMO.cmd` ở thư mục gốc. File này kiểm tra 9router, build nếu cần, khởi động production server, mở storefront/admin và chạy smoke test.

### Chạy AI qua 9router

Nếu 9router đang chạy local ở `http://127.0.0.1:20128/v1`, đặt các biến sau trong `.env.local`:

```env
AI_BACKEND_MODE=router
AI_ROUTER_BASE_URL=http://127.0.0.1:20128/v1
AI_ROUTER_API_KEY=token-cua-9router
AI_ROUTER_MODEL=cx/gpt-reserve
AI_CHAT_MODEL=cx/gpt-5.6-luna
AI_CHAT_TIMEOUT_MS=8000
AI_CHAT_STYLE=natural
AI_ROUTER_WIRE_API=responses
AI_ROUTER_FALLBACK_TO_MOCK=true
```

Next.js gọi 9router ở server-side. Backend vẫn tự lọc catalog, kiểm tra tồn kho, xếp hạng upsell và ghi đè dữ kiện khóa; model không được tự quyết định giá hoặc tồn kho. Nếu router lỗi hoặc hết quota, `AI_ROUTER_FALLBACK_TO_MOCK=true` cho phép demo tiếp tục bằng logic local.

Chatbot dùng tối đa một lần gọi model mỗi lượt, với thời gian chờ tối đa 8 giây, trả ngay khi AI hoàn tất. `answerStyle: ai` xác nhận lời AI đã qua kiểm tra; nếu model chậm thì trả tư vấn từ catalog. Xem [nghiệp vụ hội thoại](docs/ADVISOR_PLAYBOOK.md) và chạy `npm run test:advisor:live` để đo thời gian cùng các tình huống hỏi nối tiếp.
