# 20 Test Cases cho Logic Gợi ý Sản phẩm (AI Seller Assistant)
Dưới đây là 20 kịch bản kiểm thử (Test Cases) nhằm đảm bảo logic lọc sản phẩm trong recommendation.js hoạt động chính xác, đáp ứng đủ các điều kiện: không chọn sản phẩm vượt ngân sách, không chọn sản phẩm hết hàng, ưu tiên thời hạn phù hợp và trả về đúng sản phẩm liên quan.

Kịch bản 1: Nhu cầu Dựng video, đủ ngân sách
Input (Nhu cầu khách hàng): { useCase: 'Dựng video', budget: 15, duration: '1 month' }
Expected Output (Sản phẩm mong đợi): Trả về CapCut Pro Individual 1 tháng (giá 99.000đ, còn hàng) hoặc CapCut Pro Team 1 tháng (giá 69.000đ, còn hàng).
Giải thích: Khớp useCase 'Dựng video', ngân sách dư dả cho cả bản Team và Individual.

Kịch bản 2: Nhu cầu Dựng video, thiếu ngân sách
Input: { useCase: 'Dựng video', budget: 50000, duration: '30 ngày' }
Expected Output: Mảng rỗng [] (Không tìm thấy sản phẩm phù hợp).
Giải thích: CapCut Pro Team giá 69.000đ, khách chỉ có 50.000đ nên bị loại ở bước lọc ngân sách.

Kịch bản 3: Nhu cầu Thiết kế, ngân sách vừa phải
Input: { useCase: 'Thiết kế', budget: 800000, duration: '12 tháng' }
Expected Output: Trả về Canva Pro Team 1 năm (799.000đ) và Figma Professional 1 năm (450.000đ).
Giải thích: Cả 2 đều có useCase 'Thiết kế' và giá dưới 800.000đ. Adobe Creative Cloud All Apps 1 năm (1.250.000đ) bị loại do quá ngân sách.

Kịch bản 4: Nhu cầu Thiết kế, ngân sách dồi dào
Input: { useCase: 'Thiết kế', budget: 1500000, duration: '12 tháng' }
Expected Output: Trả về Adobe Creative Cloud All Apps 1 năm, Canva Pro Team 1 năm, Figma Professional 1 năm (Top 3).
Giải thích: Đủ ngân sách cho tất cả sản phẩm thiết kế 1 năm, sắp xếp theo điểm liên quan.

Kịch bản 5: Nhu cầu Viết content, ngân sách cao
Input: { useCase: 'Viết content', budget: 500000, duration: '12 tháng' }
Expected Output: Trả về Gemini Advanced 1 năm và Grammarly Premium 1 năm.
Giải thích: Cả 2 đều giá dưới 500.000đ, chuyên môn viết content và có thời hạn 1 năm.

Kịch bản 6: Nhu cầu Học tập, ngân sách vừa đủ
Input: { useCase: 'Học tập', budget: 250000, duration: '12 tháng' }
Expected Output: Trả về Microsoft 365 Premium 1 năm, Duolingo Super (Plus) 1 năm.
Giải thích: Các nền tảng này đều hỗ trợ học tập, giá từ 229.000đ - 250.000đ, thỏa mãn điều kiện <= 250.000đ.

Kịch bản 7: Nhu cầu Lập trình, ngân sách trung bình
Input: { useCase: 'Lập trình', budget: 100000, duration: '30 ngày' }
Expected Output: Trả về Codex Credit 100 USD hoặc GitHub Copilot (Codex) (Nếu có).
Giải thích: Giá dưới 100.000đ phù hợp. JetBrains AI Assistant 1 tháng (190.000đ) bị loại do quá ngân sách.

Kịch bản 8: Nhu cầu Lập trình, ngân sách dồi dào
Input: { useCase: 'Lập trình', budget: 400000, duration: '12 tháng' }
Expected Output: Trả về JetBrains All Products Pack 1 năm và GitHub Pro 1 năm.
Giải thích: Đủ ngân sách cho tất cả các công cụ lập trình gói 1 năm, lấy top 3 có điểm cao nhất.

Kịch bản 9: Nhu cầu Xây chatbot
Input: { useCase: 'Xây chatbot', budget: 200000, duration: '30 ngày' }
Expected Output: Trả về Claude API 100M Token hoặc Claude API 200M Token.
Giải thích: Khớp từ khóa "Xây chatbot" của nhóm API và nằm trong ngân sách 200.000đ.

Kịch bản 10: Nhu cầu Quản lý công việc
Input: { useCase: 'Quản lý công việc', budget: 200000, duration: '3 tháng' }
Expected Output: Trả về Notion Business 3 tháng.
Giải thích: Giá Notion 189.000đ phù hợp ngân sách 200.000đ và thời hạn 3 tháng.

Kịch bản 11: Nhu cầu Văn phòng
Input: { useCase: 'Văn phòng', budget: 250000, duration: '12 tháng' }
Expected Output: Trả về Microsoft 365 Premium 1 năm.
Giải thích: Phù hợp useCase và giá (229.000đ).

Kịch bản 12: Nhu cầu Xem phim
Input: { useCase: 'Xem phim', budget: 100000, duration: '30 ngày' }
Expected Output: Trả về Netflix Premium 1 tháng và Amazon Prime Video 1 tháng.
Giải thích: Cả 2 đều phục vụ xem phim và giá dưới 100.000đ.


Kịch bản 13: Nhu cầu Nghe nhạc, ngân sách thấp
Input: { useCase: 'Nghe nhạc', budget: 110000, duration: '3 tháng' }
Expected Output: Trả về Spotify Premium 3 tháng.
Giải thích: Spotify giá 109.000đ. YouTube Premium 3 tháng giá 129.000đ nên bị loại.

Kịch bản 14: Nhu cầu Nghe nhạc, ngân sách cao
Input: { useCase: 'Nghe nhạc', budget: 150000, duration: '3 tháng' }
Expected Output: Trả về Spotify Premium 3 tháng và YouTube Premium 3 tháng.
Giải thích: Cả 2 đều hỗ trợ nghe nhạc và nằm trong ngân sách 150.000đ.

Kịch bản 15: Nhu cầu Họp online
Input: { useCase: 'Họp online', budget: 200000, duration: '30 ngày' }
Expected Output: Trả về Zoom Pro 1 tháng.
Giải thích: Zoom Pro (149.000đ) khớp nhu cầu.

Kịch bản 16: Nhu cầu Vẽ tranh AI (Kiểm tra hết hàng)
Input: { useCase: 'Vẽ tranh AI', budget: 300000, duration: '30 ngày' }
Expected Output: Trả về Midjourney Standard 1 tháng (Nếu còn hàng, trong file data.js set inStock = true). Nếu test Midjourney Basic hết hàng thì trả mảng rỗng [].
Giải thích: Khớp từ khóa nhưng cần check cờ inStock.

Kịch bản 17: Nhu cầu Không liên quan (VD: Nấu ăn)
Input: { useCase: 'Nấu ăn', budget: 200000, duration: '30 ngày' }
Expected Output: Mảng rỗng [].
Giải thích: Không có sản phẩm nào khớp useCases hoặc keywords "Nấu ăn" (điểm = 0).

Kịch bản 18: Yêu cầu chung về "Giải trí"
Input: { useCase: 'Giải trí', budget: 150000, duration: '3 tháng' }
Expected Output: Trả về YouTube Premium 3 tháng, Spotify Premium 3 tháng.
Giải thích: Khớp từ khóa "Giải trí" và nằm trong ngân sách 150.000đ thời hạn 3 tháng.

Kịch bản 19: Lọc kết hợp (Edit ảnh + Ngân sách vừa)
Input: { useCase: 'Edit ảnh', budget: 800000, duration: '12 tháng' }
Expected Output: Trả về Canva Pro Team 1 năm.
Giải thích: Khớp Canva Pro. Adobe Creative Cloud bị loại vì giá 1.250.000đ.

Kịch bản 20: Tìm kiếm bằng keyword "dịch thuật"
Input: { useCase: 'Dịch thuật', budget: 400000, duration: '12 tháng' }
Expected Output: Trả về Grammarly Premium 1 năm (Hoặc ChatGPT Plus nếu có gói 1 năm, tùy ngân sách).
Giải thích: Khớp từ khóa "Dịch thuật" trong useCases của các công cụ ngôn ngữ.
