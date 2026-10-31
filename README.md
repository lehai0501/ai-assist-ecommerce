# LeHai AI Ecommerce Demo

Web demo độc lập cho đồ án AI, mô phỏng storefront LeHai Premium Store bằng dữ liệu giả đã chuẩn hóa. Project này không kết nối Core API, Telegram, thanh toán, đơn hàng, kho thật hoặc secret production.

## Phạm vi

- Storefront responsive với header, danh mục, hero, promo, benefits và catalog 15 sản phẩm mẫu.
- Trang chi tiết sản phẩm trong modal với giá, thời hạn, bảo hành, hướng dẫn, chính sách và FAQ.
- Chat widget mô phỏng luồng hỏi theo sản phẩm.
- AI Content Studio tại `admin.html` với dữ kiện khóa và bản nháp cần admin duyệt.

## Chạy local

Từ thư mục này, chạy một static server:

```powershell
python -m http.server 4173
```

Mở `http://127.0.0.1:4173/` và `http://127.0.0.1:4173/admin.html`.

Không mở bằng `file://` nếu muốn dùng đầy đủ hành vi trình duyệt. Dữ liệu demo nằm trong `data.js`; có thể thay bằng API mock sau khi nhóm chốt contract.

## Tích hợp sau này

Chat widget hiện trả lời mô phỏng ở frontend và được gắn nhãn `MOCK UI`. Đây không phải mô hình AI. Khi AI Service hoàn thiện, thay hàm trả lời trong `app.js` bằng request server-side tới route riêng, không đặt API key trong browser.

Thiết kế tích hợp nên dùng mô hình hybrid:

- Giá, tồn kho, thời hạn và bảo hành lấy trực tiếp từ dữ liệu có cấu trúc để luôn chính xác.
- AI nhận diện ý định, hiểu câu hỏi tự nhiên hoặc sai chính tả, tổng hợp mô tả và hướng dẫn, đồng thời từ chối khi dữ liệu không đủ.

Adapter nối web thật được giữ ở repository private của chủ dự án.
