# Kết nối API thật

Website có ba adapter AI/store độc lập và mặc định vẫn chạy offline:

- `STORE_BACKEND_MODE=mock|core`: catalog, banner, tài khoản, đơn hàng, thanh toán và giao hàng.
- `AI_BACKEND_MODE=mock|router|remote`: chatbot và Content Studio. `router` gọi 9router qua OpenAI-compatible API; `remote` gọi AI service của Core API.

Không có secret nào được gửi xuống trình duyệt. Next.js gọi backend bằng HMAC trong `src/lib/core-api.ts`.

## 1. Bật Core API

```env
STORE_BACKEND_MODE=core
CORE_API_BASE_URL=https://api.example.com
CORE_API_STORE_PREFIX=/api/store
CORE_API_SECRET=...
CORE_API_CLIENT_ID=shop-premium-storefront
```

Core API cần nhận các route tương ứng:

- `GET /api/store/products?locale=vi`
- `GET /api/store/banners?locale=vi`
- `GET /api/store/products/:id/image`
- `GET /api/store/banners/:id/image`
- `POST /api/store/orders`
- `POST /api/store/orders/lookup`
- `GET /api/store/orders/:code`
- `POST /api/store/orders/:code` với `{ "action": "cancel" }`
- `POST /api/store/auth/register`
- `POST /api/store/auth/login`
- `GET /api/store/auth/me`
- `POST /api/store/auth/logout`
- `POST /api/store/auth/password`

Session và quyền xem đơn được truyền server-to-server qua `X-Store-Session` và `X-Store-Order-Access`. Response giữ cấu trúc trong `src/lib/types.ts`.

## 2. Bật AI qua 9router

9router cần chạy cùng laptop/server với Next.js và cung cấp endpoint OpenAI-compatible, mặc định trong demo là `http://127.0.0.1:20128/v1`.

```env
AI_BACKEND_MODE=router
AI_ROUTER_BASE_URL=http://127.0.0.1:20128/v1
AI_ROUTER_API_KEY=...
AI_ROUTER_MODEL=cx/gpt-reserve
AI_ROUTER_WIRE_API=responses
AI_ROUTER_TIMEOUT_MS=60000
AI_CHAT_MODEL=cx/gpt-5.6-luna
# Applies only to explicit fast mode
AI_CHAT_TIMEOUT_MS=2500
AI_CHAT_STYLE=natural
AI_ROUTER_FALLBACK_TO_MOCK=true
```

Backend gọi `/responses` (khớp `wire_api = "responses"` trong `config.toml`) để trích xuất intent, tạo câu trả lời grounded và sinh draft Content Studio. Nếu bản 9router chỉ có Chat Completions, đặt `AI_ROUTER_WIRE_API=chat_completions`. Token chỉ nằm trong `.env.local` server-side. Không expose port 20128 ra Internet; nếu dùng domain cho buổi demo, chỉ expose Next.js qua HTTPS/tunnel.

Nếu model/router không hỗ trợ JSON schema strict, ứng dụng dùng JSON mode và validate lại trước khi dùng. Dữ kiện catalog, giá, tồn kho, thời hạn, bảo hành và economics vẫn do backend kiểm soát.

## 3. Bật AI service/Core API thật

```env
AI_BACKEND_MODE=remote
CORE_API_AI_PREFIX=/api/ai
```

Backend AI cần nhận:

- `POST /api/ai/chat`: request/response theo `docs/API_CONTRACT.md`.
- `POST /api/ai/generate-content`: Structured Output cho Content Studio.
- `GET /api/ai/advisor-settings`: đọc chính sách xếp hạng hiện tại.
- `PUT /api/ai/advisor-settings`: lưu chính sách xếp hạng từ trang admin.

Backend AI phải lấy catalog ở phía server. Giá, thời hạn, bảo hành, tình trạng và tồn kho không được lấy từ nội dung mô hình tự sinh. Website luôn ghi đè `lockedFacts` bằng catalog backend trước khi trả cho Content Studio.

Core API cần lưu dữ liệu thương mại nội bộ riêng với catalog công khai, tối thiểu gồm `productId`, `cost` và `fees`. Luồng xếp hạng bắt buộc:

1. Lọc đúng nhu cầu, ngân sách, trạng thái còn hàng và ngưỡng tồn kho admin chọn.
2. Giữ một lựa chọn cơ bản để khách so sánh với gói nâng cấp.
3. Chỉ dùng lợi nhuận `price - cost - fees` khi mọi lựa chọn đang so sánh có đủ dữ liệu chi phí.
4. Không trả giá vốn, phí, lợi nhuận hoặc điểm xếp hạng nội bộ xuống frontend khách.
5. Với gói nâng cấp, chỉ trả `priceDifference` và `addedBenefits` là thông tin công khai.

Ở chế độ mock, chính sách admin được lưu tại `mock-data/advisor-settings.json` và dữ liệu chi phí mẫu nằm trong module server-only. Khi bật `AI_BACKEND_MODE=remote`, trang admin tự chuyển sang hai endpoint advisor-settings của Core API.

## 4. Chuyển đổi an toàn

1. Giữ cả hai mode ở `mock`, chạy `npm run check`.
2. Bật `STORE_BACKEND_MODE=core`, kiểm tra `/api/store/status`, catalog, đăng nhập và tạo đơn.
3. Nối webhook thanh toán/giao hàng ở Core API; storefront chỉ đọc trạng thái đơn đã chuẩn hóa.
4. Bật `AI_BACKEND_MODE=remote`, kiểm tra câu hỏi nối tiếp và Structured Output.
5. Nhập giá vốn/phí ở vùng quản trị backend, kiểm tra trường hợp thiếu chi phí, hết hàng và gói vượt ngân sách.
6. Đặt secret trong hệ thống deploy, không commit `.env.local` và không dùng `NEXT_PUBLIC_*` cho secret.

`GET /api/store/status` chỉ trả trạng thái cấu hình, không trả secret.
