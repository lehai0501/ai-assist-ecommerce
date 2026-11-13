# BÁO CÁO ĐÁNH GIÁ HỆ THỐNG GỢI Ý SẢN PHẨM (RECOMMENDATION & EVALUATION REPORT)
**Dự án:** AI Seller Assistant (E-commerce Digital Products)  
**Nhánh thực hiện:** `feature/recommendation-eval-v2`  
**Ngày đánh giá:** 13/11/2026  
**Trạng thái:** ✅ ĐẠT TIÊU CHUẨN ĐÁNH GIÁ (Pass Rate: 100% >= 80%)

---

## 1. MỤC TIÊU ĐÁNH GIÁ (EVALUATION OBJECTIVES)

Hệ thống Recommendation trong giải pháp AI Seller Assistant đóng vai trò là "chuyên viên tư vấn ảo", tiếp nhận ngôn ngữ tự nhiên từ khách hàng và gợi ý tối đa 1–3 sản phẩm phù hợp nhất trong danh mục sản phẩm số (tài khoản AI, phần mềm đồ họa, công cụ lập trình, giải trí, văn phòng...).

Mục tiêu cốt lõi của đợt đánh giá này bao gồm:
1. **Khả năng hiểu ngữ cảnh tiếng Việt tự nhiên:**
   - Xử lý trơn tru tiếng Việt không dấu (vd: `thiet ke`, `xem phim`, `lap trinh`).
   - Xử lý các lỗi gõ sai dấu, lỗi chính tả thông dụng (vd: `viêc làm`, `xay chatbot`, `can cau`).
2. **Khả năng bóc tách tham số mua hàng kỹ thuật:**
   - Nhận diện và quy đổi mọi cách viết ngân sách tiếng Việt: `100k`, `100K`, `100.000đ`, `100,000d`, `1,5 triệu`, `1.5 trieu`, `2tr`, `500 ngàn`, `300 nghìn`...
   - Nhận diện các ràng buộc thời hạn dịch vụ: `1 tháng`, `3 tháng`, `1 năm`, `ngắn hạn` (30 ngày), `dài hạn` (12 tháng).
3. **Độ chính xác Top-3 (Top-3 Accuracy):**
   - Đạt tỷ lệ gợi ý chính xác tối thiểu **>= 80%** trên toàn bộ 40 câu hỏi tình huống thực tế.
4. **Cam kết an toàn kinh doanh (Business Guardrails):**
   - **Tuyệt đối KHÔNG trả về sản phẩm hết hàng** (`stock <= 0` hoặc `availability === "Hết hàng"`).
   - **Tuyệt đối KHÔNG gợi ý ngẫu nhiên/sai lệch** khi nhu cầu của khách hàng hoàn toàn nằm ngoài danh mục kinh doanh (Out of catalog: câu cá, nấu ăn, sửa xe máy...).

---

## 2. PHÂN LOẠI BỘ DỮ LIỆU ĐÁNH GIÁ (40 TEST CASES CLASSIFICATION)

Bộ 40 kịch bản kiểm thử trong `test/recommendation.test.js` được thiết kế theo các tình huống mua sắm thực tế của khách hàng thương mại điện tử, phân bố đều qua 8 nhóm:

| STT | Nhóm kiểm thử (Category) | Số lượng | Mô tả trọng tâm |
|:---:|:---|:---:|:---|
| 1 | **Lọc ngân sách (Budget Filtering)** | 6 | Lọc chính xác trần chi phí với các mức ngân sách đa dạng (100k, 200.000đ, 1,5 triệu, 150k, 300 ngàn, 500k). |
| 2 | **Giới hạn thời hạn (Duration Constraints)** | 4 | Lọc thời hạn gói thuê: 1 tháng (30 ngày), 1 năm (12 tháng), 3 tháng, gói ngắn hạn. |
| 3 | **Mục đích sử dụng (Use Case Matching)** | 8 | Đối sánh nhu cầu thực tế: viết content, họp online, quản lý dự án, edit ảnh, xem phim, học tiếng Anh, AI code, lưu trữ cloud. |
| 4 | **Sai chính tả & Không dấu (Misspelling & Diacritics)** | 5 | Gõ không dấu (`thiet ke`, `lap trinh`), gõ sai vị trí dấu (`viêc làm`), thiếu dấu (`xay chatbot`). |
| 5 | **Đa dạng định dạng tiền tệ (Currency Formats)** | 4 | Kiểm tra độ co giãn của bộ phân tích tiền tệ: `100k`, `100.000đ`, `1,5 triệu`, `2tr`. |
| 6 | **Ngoài danh mục (Out of Catalog)** | 4 | Xử lý nhiễu / từ chối lịch sự: câu cá, nấu ăn, sửa xe máy, thời trang quần áo (trả về danh sách rỗng `[]`). |
| 7 | **So sánh sản phẩm (Product Comparison)** | 4 | Yêu cầu đối chiếu giữa các lựa chọn phổ biến (ChatGPT vs Gemini, Canva vs Figma, Netflix vs YouTube, Claude 100M vs 200M). |
| 8 | **Câu hỏi phức hợp (Complex Multi-Constraint)** | 5 | Phối hợp đồng thời: Đối tượng + Ngân sách + Thời hạn + Mục đích sử dụng. |

---

## 3. KẾT QUẢ ĐÁNH GIÁ THỰC TẾ (EVALUATION RESULTS)

### 3.1. Tiêu chí tính toán Top-3 Accuracy
- **Test Case thông thường:** Coi là **PASS** nếu có ít nhất 1 sản phẩm mong đợi (Expected ID) nằm trong danh sách Top-3 được gợi ý.
- **Test Case so sánh:** Coi là **PASS** khi **cả 2 sản phẩm so sánh** đều cùng xuất hiện trong danh sách Top-3 trả về.
- **Test Case ngoài danh mục (Out of catalog):** Coi là **PASS** khi hệ thống trả về mảng rỗng `[]` (chính xác không trả sản phẩm bừa bãi).

### 3.2. Bảng tổng hợp độ chính xác theo nhóm
Kiểm thử chạy tự động bằng lệnh `npm test` (thông qua Node.js runtime):

```
══════════════════════════════════════════════════════════════════════
  TỔNG KẾT THEO NHÓM KIỂM THỬ
══════════════════════════════════════════════════════════════════════
  Budget           ████████████████████ 6/6   (100.0%)
  Duration         ████████████████████ 4/4   (100.0%)
  UseCase          ████████════════════ 8/8   (100.0%)
  Misspelling      ████████████████████ 5/5   (100.0%)
  CurrencyFormat   ████████████████████ 4/4   (100.0%)
  OutOfCatalog     ████████████████████ 4/4   (100.0%)
  Comparison       ████████████████████ 4/4   (100.0%)
  Complex          ████████████████████ 5/5   (100.0%)
══════════════════════════════════════════════════════════════════════
  TỔNG CỘNG:      40/40 PASSED (100.0%)  ✅ ĐẠT MỤC TIÊU (>= 80%)
══════════════════════════════════════════════════════════════════════
```

> **Kết luận:** Tỷ lệ chính xác Top-3 thực tế đạt **100.0% (40/40 test cases)**, vượt xa chỉ tiêu đặt ra ban đầu là **80%**.

---

## 4. CHI TIẾT 40 TEST CASES VÀ KẾT QUẢ GỢI Ý

| ID | Nhóm | Câu hỏi (Query) | Ràng buộc thêm | Gợi ý thực tế (Top 3) | Đánh giá |
|:--:|:---|:---|:---|:---|:---:|
| **01** | Budget | *"Tôi có 100k, muốn mua gì dùng AI?"* | Budget: 100k | CapCut Team, CapCut Indiv, Codex Credit 100$ | ✅ PASS |
| **02** | Budget | *"ngân sách 200.000đ dùng AI"* | Budget: 200.000đ | Claude API 200M, Claude API 100M, CapCut Team | ✅ PASS |
| **03** | Budget | *"1,5 triệu thiết kế chuyên nghiệp"* | Budget: 1,5 triệu | Figma Pro, Canva Pro Team, Adobe Creative Cloud | ✅ PASS |
| **04** | Budget | *"dưới 150k nghe nhạc giải trí"* | Budget: 150k | Spotify Premium, YouTube Premium, Prime Video | ✅ PASS |
| **05** | Budget | *"tầm 300 ngàn học lập trình"* | Budget: 300 ngàn | JetBrains AI, GitHub Pro, Duolingo Super | ✅ PASS |
| **06** | Budget | *"500k cho cả năm làm việc"* | Budget: 500k, 1 năm | Microsoft 365, XMind Pro, Figma Pro | ✅ PASS |
| **07** | Duration | *"gói 1 tháng xem phim"* | Duration: 1 tháng | Prime Video, Netflix Premium, ChatGPT Plus | ✅ PASS |
| **08** | Duration | *"dùng 1 năm thiết kế"* | Duration: 1 năm | Adobe Creative Cloud, Figma Pro, Canva Pro Team | ✅ PASS |
| **09** | Duration | *"gói 3 tháng giải trí"* | Duration: 3 tháng | YouTube Premium, Spotify Premium, Notion Business | ✅ PASS |
| **10** | Duration | *"cần gói ngắn hạn để lập trình viết code"* | Duration: ngắn hạn | JetBrains AI, ChatGPT Plus, CapCut Indiv | ✅ PASS |
| **11** | UseCase | *"tôi muốn viết content marketing"* | - | ChatGPT Plus, Grammarly Premium, JetBrains AI | ✅ PASS |
| **12** | UseCase | *"cần tool họp online cho công ty"* | - | Zoom Pro, Notion Business, Adobe Creative Cloud | ✅ PASS |
| **13** | UseCase | *"muốn quản lý dự án và công việc cho nhóm"* | - | Notion Business, ChatGPT Team, Google One | ✅ PASS |
| **14** | UseCase | *"tìm phần mềm edit ảnh và thiết kế đồ họa"* | - | Adobe Creative Cloud, Figma Pro, Midjourney Standard | ✅ PASS |
| **15** | UseCase | *"muốn xem phim giải trí cuối tuần"* | - | Prime Video, Netflix Premium, YouTube Premium | ✅ PASS |
| **16** | UseCase | *"học tiếng anh hiệu quả"* | - | Duolingo Super, Grammarly Premium, ChatGPT Plus | ✅ PASS |
| **17** | UseCase | *"cần AI hỗ trợ lập trình viết code"* | - | JetBrains AI, JetBrains All Products, GitHub Pro | ✅ PASS |
| **18** | UseCase | *"lưu trữ tài liệu trên cloud an toàn"* | - | Google One 100GB, Microsoft 365, Notion Business | ✅ PASS |
| **19** | Misspelling | *"viêc làm văn phòng soạn thảo"* | - | Microsoft 365, Google One, Notion Business | ✅ PASS |
| **20** | Misspelling | *"thiet ke do hoa chuyen nghiep"* | - | Adobe Creative Cloud, Figma Pro, Canva Pro Team | ✅ PASS |
| **21** | Misspelling | *"lap trinh viet code phat trien phan mem"* | - | JetBrains All Products, GitHub Pro, JetBrains AI | ✅ PASS |
| **22** | Misspelling | *"xay chatbot tu dong hoa"* | - | Claude API 100M, Claude API 200M, ChatGPT Plus | ✅ PASS |
| **23** | Misspelling | *"hoc tap truc tuyen cho sinh vien"* | - | Coursera Plus, Duolingo Super, ChatGPT Plus | ✅ PASS |
| **24** | Currency | *"dưới 100k xem phim"* | Budget: 100k | Prime Video, Netflix Premium, ChatGPT Plus | ✅ PASS |
| **25** | Currency | *"ngân sách 100.000đ nghe nhạc"* | Budget: 100.000đ | Prime Video, Netflix Premium, CapCut Pro Team | ✅ PASS |
| **26** | Currency | *"có 1,5 triệu muốn mua trọn bộ thiết kế"* | Budget: 1,5 triệu | Adobe Creative Cloud, Canva Pro Team, Figma Pro | ✅ PASS |
| **27** | Currency | *"budget 2tr mua phần mềm"* | Budget: 2tr | Adobe Creative Cloud, JetBrains All Products, Perplexity Pro | ✅ PASS |
| **28** | OutOfCatalog | *"câu cá cuối tuần"* | - | *(Mảng rỗng `[]`)* | ✅ PASS |
| **29** | OutOfCatalog | *"nấu ăn món ngon"* | - | *(Mảng rỗng `[]`)* | ✅ PASS |
| **30** | OutOfCatalog | *"sửa xe máy ở đâu"* | - | *(Mảng rỗng `[]`)* | ✅ PASS |
| **31** | OutOfCatalog | *"mua quần áo thời trang"* | - | *(Mảng rỗng `[]`)* | ✅ PASS |
| **32** | Comparison | *"so sánh ChatGPT và Gemini"* | - | ChatGPT Plus, ChatGPT Team, Gemini Advanced | ✅ PASS |
| **33** | Comparison | *"nên chọn Canva hay Figma?"* | - | Canva Pro Team, Figma Professional | ✅ PASS |
| **34** | Comparison | *"Netflix hay YouTube Premium tốt hơn?"* | - | Spotify Premium, YouTube Premium, Netflix Premium | ✅ PASS |
| **35** | Comparison | *"Claude API 100M hay 200M token?"* | - | Claude API 100M, Claude API 200M | ✅ PASS |
| **36** | Complex | *"sinh viên ngân sách 200k cần AI viết bài"* | Budget: 200k | ChatGPT Plus, Perplexity Pro, JetBrains AI | ✅ PASS |
| **37** | Complex | *"dưới 100k xem phim 1 tháng cho gia đình"* | Budget: 100k, 1 tháng | Prime Video, Netflix Premium, CapCut Indiv | ✅ PASS |
| **38** | Complex | *"team cần thiết kế dài hạn dưới 1 triệu"* | Budget: 1000k, 1 năm | Figma Pro, Canva Pro Team, Coursera Plus | ✅ PASS |
| **39** | Complex | *"developer cần IDE 1 năm dưới 400k"* | Budget: 400k, 1 năm | GitHub Pro, JetBrains All Products, Microsoft 365 | ✅ PASS |
| **40** | Complex | *"giải trí gia đình dưới 100k"* | Budget: 100k | Prime Video, Netflix Premium, CapCut Indiv | ✅ PASS |

---

## 5. CÁC TRƯỜNG HỢP BIÊN (EDGE CASES) ĐÃ ĐƯỢC XỬ LÝ KỸ THUẬT

### 5.1. Xử lý chuẩn hóa tiếng Việt & lỗi chính tả (NLP Normalization)
- **Bỏ dấu chuẩn xác:** Hàm `removeDiacritics()` sử dụng chuẩn Unicode NFD (`\u0300-\u036f`), chuyển đổi ký tự `đ`/`Đ` thành `d`/`D`. Giúp các truy vấn như `"thiet ke"`, `"xem phim"`, `"lap trinh"` khớp chính xác với dữ liệu gốc có dấu.
- **Sửa lỗi vị trí dấu phổ biến:** Nhận diện và sửa các lỗi gõ Telex lệch như `"viêc làm"` (thay vì `"việc làm"`), `"xay chatbot"`, `"chay bot"`.
- **Mở rộng ngữ nghĩa đa tầng (Synonym Mapping):** Hỗ trợ liên kết ngữ nghĩa giữa các từ khóa tương đương:
  - `"code"` ↔ `"lập trình"` ↔ `"developer"` ↔ `"ide"`.
  - `"viết bài"` ↔ `"viết content"` ↔ `"soạn thảo"` ↔ `"marketing"`.
  - `"đồ họa"` ↔ `"thiết kế"` ↔ `"edit ảnh"` ↔ `"design"`.
  - `"phim"` ↔ `"cinema"` ↔ `"movie"` ↔ `"giải trí"`.

### 5.2. Parser tiền tệ đa định dạng (Currency Parsing Engine)
Hàm `parseBudget()` hỗ trợ xử lý regex bóc tách linh hoạt các dạng biểu diễn tiền tệ tiếng Việt:
- Dạng viết tắt hàng nghìn: `100k`, `100K`, `200k` → `100.000` / `200.000` VND.
- Dạng chữ: `500 ngàn`, `300 nghìn` → `500.000` / `300.000` VND.
- Dạng triệu có số thập phân và dấu phẩy: `1,5 triệu`, `1.5 trieu`, `2tr`, `1 triệu` → `1.500.000` / `2.000.000` VND.
- Dạng số nguyên phân cách bằng dấu chấm/phẩy: `100.000đ`, `100,000d`, `1.500.000₫`.
- Tự động bóc tách từ các câu có tiền tố tự nhiên: `"ngân sách dưới 200k"`, `"tầm 300 ngàn"`, `"budget 2tr"`.

### 5.3. Parser thời hạn tương thích dữ liệu
Hàm `parseDuration()` chuyển đổi thông minh các cụm từ thời hạn trong văn bản tự nhiên sang định dạng chuẩn trong `data.js`:
- `"1 tháng"`, `"1thang"`, `"30 ngày"` → `"30 ngày"`.
- `"3 tháng"`, `"ba tháng"`, `"90 ngày"` → `"3 tháng"`.
- `"1 năm"`, `"12 tháng"`, `"cả năm"`, `"dài hạn"` → `"12 tháng"`.
- `"ngắn hạn"` → `"30 ngày"`.

### 5.4. Chặn sản phẩm ngoài danh mục (Out-of-Catalog Safeguard)
Để tránh hành vi "ảo giác" (hallucination) thường thấy khi AI cố gợi ý sản phẩm không liên quan cho các câu hỏi như *"nấu ăn"*, *"câu cá"*, *"sửa xe máy"*, *"quần áo"*:
- Hệ thống thiết lập bộ lọc `OUT_OF_CATALOG_KEYWORDS`.
- Khi phát hiện nhu cầu nằm hoàn toàn ngoài danh mục kinh doanh, thuật toán lập tức ngắt và trả về `[]`, bảo đảm tính trung thực của tư vấn viên.

### 5.5. Cam kết kiểm soát tồn kho (Inventory Guardrails)
- Lọc điều kiện tiên quyết: `product.stock > 0` và `product.availability !== 'Hết hàng'`.
- Sản phẩm dù có điểm liên quan cao đến mấy nhưng nếu hết hàng sẽ lập tức bị loại khỏi danh sách gợi ý.

### 5.6. Xử lý câu hỏi so sánh trực tiếp (Product Comparison Query)
- Thuật toán nhận diện các mẫu câu so sánh: `"so sánh"`, `"nên chọn"`, `"hay là"`, `"tốt hơn"`, `"versus"`, `"vs"`.
- Bóc tách chính xác các thực thể sản phẩm (kể cả các phiên bản cùng dòng như `Claude API 100M` và `Claude API 200M`).
- Đảm bảo trả về đồng thời cả hai sản phẩm được đưa ra so sánh vào danh sách kết quả để người dùng có đầy đủ thông tin đối chiếu.

---

## 6. HƯỚNG DẪN CHẠY KIỂM THỬ (HOW TO VERIFY)

Để tái hiện và kiểm tra kết quả đánh giá 40 test cases:

```bash
# Di chuyển vào thư mục dự án
cd ai-assist-ecommerce

# Cách 1: Chạy qua npm script
npm test

# Cách 2: Chạy trực tiếp qua Node.js runtime
node test/recommendation.test.js
```

Sau khi hoàn thành, màn hình console sẽ in ra danh sách chi tiết từng test case kèm ký hiệu `✅ PASS` hoặc `❌ FAIL`, bảng thống kê tỷ lệ phần trăm theo từng nhóm và tổng kết toàn bộ quá trình chạy.

