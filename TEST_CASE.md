
# Dưới đây là 20 kịch bản kiểm thử (Test Cases) nhằm đảm bảo logic lọc sản phẩm trong recommendation.js hoạt động chính xác, đáp ứng đủ các điều kiện: không chọn sản phẩm vượt ngân sách, không chọn sản phẩm hết hàng, ưu tiên thời hạn phù hợp và trả về đúng sản phẩm liên quan.

Kịch bản 1: Nhu cầu Dựng video, đủ ngân sách
Input (Nhu cầu khách hàng): { useCase: 'Dựng video', budget: 15, duration: '1 month' }
Expected Output (Sản phẩm mong đợi): Trả về CapCut Pro (giá 10$, còn hàng).
Giải thích: Khớp useCase 'Dựng video', ngân sách 15$ > 10$.

Kịch bản 2: Nhu cầu Dựng video, thiếu ngân sách
Input: { useCase: 'Dựng video', budget: 5, duration: '1 month' }
Expected Output: Mảng rỗng [] (Không tìm thấy sản phẩm phù hợp).
Giải thích: CapCut Pro giá 10$, khách chỉ có 5$ nên bị loại ở bước lọc ngân sách.

Kịch bản 3: Nhu cầu Thiết kế, ngân sách vừa phải
Input: { useCase: 'Thiết kế', budget: 15, duration: '1 month' }
Expected Output: Trả về Canva Pro (13$) và Figma Professional (12$).
Giải thích: Cả 2 đều có useCase 'Thiết kế' và giá dưới 15$. Adobe Creative Cloud (55$) bị loại do quá ngân sách.

Kịch bản 4: Nhu cầu Thiết kế, ngân sách dồi dào
Input: { useCase: 'Thiết kế', budget: 60, duration: '1 month' }
Expected Output: Trả về Adobe Creative Cloud, Canva Pro, Figma Professional (Top 3).
Giải thích: Đủ ngân sách cho tất cả sản phẩm thiết kế, sắp xếp theo điểm liên quan.

Kịch bản 5: Nhu cầu Viết content, ngân sách cao
Input: { useCase: 'Viết content', budget: 25, duration: '1 month' }
Expected Output: Trả về ChatGPT Plus và Gemini Advanced.
Giải thích: Cả 2 đều giá 20$ (dưới 25$), chuyên môn viết content.

Kịch bản 6: Nhu cầu Học tập, ngân sách vừa đủ
Input: { useCase: 'Học tập', budget: 20, duration: '1 month' }
Expected Output: Trả về ChatGPT Plus, Gemini Advanced, YouTube Premium.
Giải thích: Các nền tảng này đều hỗ trợ học tập, giá từ 12$ - 20$, thỏa mãn điều kiện <= 20$.
Kịch bản 7: Nhu cầu Lập trình, ngân sách trung bình

Input: { useCase: 'Lập trình', budget: 15, duration: '1 month' }
Expected Output: Trả về GitHub Copilot (Codex).
Giải thích: Copilot giá 10$ phù hợp. ChatGPT Plus và Claude Pro giá 20$ nên bị loại do quá ngân sách.

Kịch bản 8: Nhu cầu Lập trình, ngân sách dồi dào
Input: { useCase: 'Lập trình', budget: 50, duration: '1 month' }
Expected Output: Trả về GitHub Copilot (Codex), Claude Pro (Anthropic), ChatGPT Plus.
Giải thích: Đủ ngân sách cho tất cả các công cụ lập trình, lấy top 3 có điểm cao nhất.

Kịch bản 9: Nhu cầu Xây chatbot
Input: { useCase: 'Xây chatbot', budget: 25, duration: '1 month' }
Expected Output: Trả về Claude Pro (Anthropic).
Giải thích: Khớp từ khóa "Xây chatbot" của Claude Pro.

Kịch bản 10: Nhu cầu Quản lý công việc
Input: { useCase: 'Quản lý công việc', budget: 10, duration: '1 month' }
Expected Output: Trả về Notion Plus.
Giải thích: Giá Notion 8$ phù hợp ngân sách 10$.

Kịch bản 11: Nhu cầu Văn phòng
Input: { useCase: 'Văn phòng', budget: 10, duration: '1 month' }
Expected Output: Trả về Microsoft 365 Personal.
Giải thích: Phù hợp useCase và giá (7$).

Kịch bản 12: Nhu cầu Xem phim
Input: { useCase: 'Xem phim', budget: 25, duration: '1 month' }
Expected Output: Trả về Netflix Premium.
Giải thích: Netflix giá 20$ phù hợp để xem phim.


Kịch bản 13: Nhu cầu Nghe nhạc, ngân sách thấp
Input: { useCase: 'Nghe nhạc', budget: 10, duration: '1 month' }
Expected Output: Trả về Spotify Premium.
Giải thích: Spotify giá 5$. YouTube Premium giá 12$ nên bị loại.

Kịch bản 14: Nhu cầu Nghe nhạc, ngân sách cao
Input: { useCase: 'Nghe nhạc', budget: 15, duration: '1 month' }
Expected Output: Trả về Spotify Premium và YouTube Premium.
Giải thích: Cả 2 đều hỗ trợ nghe nhạc và nằm trong ngân sách 15$.

Kịch bản 15: Nhu cầu Họp online
Input: { useCase: 'Họp online', budget: 20, duration: '1 month' }
Expected Output: Trả về Zoom Pro.
Giải thích: Zoom Pro (15$) khớp nhu cầu.

Kịch bản 16: Nhu cầu Vẽ tranh AI (Kiểm tra hết hàng)
Input: { useCase: 'Vẽ tranh AI', budget: 15, duration: '1 month' }
Expected Output: Mảng rỗng [] (Không tìm thấy).
Giải thích: Midjourney Basic khớp từ khóa nhưng trạng thái inStock: false nên bị loại.

Kịch bản 17: Nhu cầu Không liên quan (VD: Nấu ăn)
Input: { useCase: 'Nấu ăn', budget: 20, duration: '1 month' }
Expected Output: Mảng rỗng [].
Giải thích: Không có sản phẩm nào khớp useCases hoặc keywords "Nấu ăn" (điểm = 0).

Kịch bản 18: Yêu cầu chung về "Giải trí"
Input: { useCase: 'Giải trí', budget: 30, duration: '1 month' }
Expected Output: Trả về Netflix Premium, YouTube Premium, Spotify Premium (Lấy top 3).
Giải thích: Cả 3 đều khớp từ khóa "Giải trí" và nằm trong ngân sách.

Kịch bản 19: Lọc kết hợp (Edit ảnh + Ngân sách vừa)
Input: { useCase: 'Edit ảnh', budget: 20, duration: '1 month' }
Expected Output: Trả về Canva Pro.
Giải thích: Khớp Canva Pro. Adobe Creative Cloud bị loại vì giá 55$.

Kịch bản 20: Tìm kiếm bằng keyword "dịch thuật"
Input: { useCase: 'Dịch thuật', budget: 25, duration: '1 month' }
Expected Output: Trả về ChatGPT Plus.
Giải thích: Khớp từ khóa "Dịch thuật" trong useCases của ChatGPT.
