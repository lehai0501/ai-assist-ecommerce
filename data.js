
const products = [
    {
        id: "capcut-pro",
        name: "CapCut Pro",
        price: 100000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Dựng video",
            "Edit video TikTok/Reels/Shorts",
            "Tạo hiệu ứng video"
        ],
        audiences: [
            "Creator",
            "Tiktokers",
            "Editor",
            "Người dựng video ngắn"
        ],
        keywords: [
            "capcut",
            "dựng video",
            "edit video",
            "tiktok",
            "reels",
            "video",
            "capcut pro"
        ],
        features: [
            "Xóa nền video tự động",
            "Mẫu hiệu ứng Pro",
            "Xuất video 4K"
        ]
    },
    {
        id: "canva-pro",
        name: "Canva Pro",
        price: 150000,
        inStock: true,
        duration: "1 năm",
        useCases: [
            "Thiết kế đồ họa",
            "Tạo poster/banner",
            "Làm slide thuyết trình"
        ],
        audiences: [
            "Designer không chuyên",
            "Marketer",
            "Học sinh sinh viên"
        ],
        keywords: [
            "canva",
            "thiết kế",
            "design",
            "poster",
            "banner",
            "slide",
            "đồ họa",
            "canva pro"
        ],
        features: [
            "Kho ảnh/template bản quyền",
            "Xóa phông ảnh 1 click",
            "Đổi kích thước thiết kế"
        ]
    },
    {
        id: "chatgpt-plus",
        name: "ChatGPT Plus",
        price: 490000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Viết content",
            "Học tập & Tra cứu",
            "Tóm tắt văn bản",
            "Phân tích dữ liệu"
        ],
        audiences: [
            "Content writer",
            "Học sinh sinh viên",
            "Nhân viên văn phòng",
            "Nghiên cứu sinh"
        ],
        keywords: [
            "chatgpt",
            "gpt-4",
            "viết content",
            "học tập",
            "sáng tạo nội dung",
            "dịch thuật",
            "gpt"
        ],
        features: [
            "Truy cập GPT-4o",
            "Tạo ảnh DALL-E 3",
            "Phân tích file & dữ liệu"
        ]
    },
    {
        id: "gemini-advanced",
        name: "Gemini Advanced",
        price: 450000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Viết content",
            "Học tập",
            "Tích hợp Google Workspace"
        ],
        audiences: [
            "Học sinh sinh viên",
            "Người dùng hệ sinh thái Google",
            "Marketer"
        ],
        keywords: [
            "gemini",
            "google ai",
            "viết content",
            "học tập",
            "tra cứu",
            "gemini advanced"
        ],
        features: [
            "Mô hình Gemini 1.5 Pro",
            "Đọc file dung lượng lớn",
            "Bộ nhớ Google One 2TB"
        ]
    },
    {
        id: "github-copilot",
        name: "GitHub Copilot / Codex",
        price: 250000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Lập trình",
            "Gợi ý code tự động",
            "Sửa lỗi code (Debug)"
        ],
        audiences: [
            "Lập trình viên",
            "Developer",
            "Sinh viên IT"
        ],
        keywords: [
            "lập trình",
            "code",
            "codex",
            "copilot",
            "developer",
            "it",
            "sửa lỗi code",
            "github copilot"
        ],
        features: [
            "Tự động điền đoạn code",
            "Giải thích code",
            "Hỗ trợ đa ngôn ngữ lập trình"
        ]
    },
    {
        id: "claude-api",
        name: "Claude API Key",
        price: 500000,
        inStock: true,
        duration: "Theo dung lượng dùng",
        useCases: [
            "Xây chatbot",
            "Tích hợp API vào Website/App",
            "Xử lý văn bản dài"
        ],
        audiences: [
            "Lập trình viên AI",
            "Doanh nghiệp tech",
            "Backend Developer"
        ],
        keywords: [
            "claude",
            "api",
            "xây chatbot",
            "tích hợp api",
            "claude 3.5 sonnet",
            "llm",
            "claude api"
        ],
        features: [
            "Context window 200k tokens",
            "Khả năng viết code siêu giỏi",
            "Độ chính xác cao"
        ]
    },
    {
        id: "notion-plus",
        name: "Notion Plus",
        price: 200000,
        inStock: true,
        duration: "1 năm",
        useCases: [
            "Quản lý công việc",
            "Ghi chú tài liệu",
            "Quản lý dự án nhóm"
        ],
        audiences: [
            "Project Manager",
            "Quản lý nhóm",
            "Freelancer",
            "Sinh viên"
        ],
        keywords: [
            "notion",
            "quản lý công việc",
            "ghi chú",
            "quản lý dự án",
            "todo list",
            "notion plus"
        ],
        features: [
            "Không giới hạn block",
            "Tải file dung lượng lớn",
            "Mời 100 khách tham gia"
        ]
    },
    {
        id: "microsoft-365",
        name: "Microsoft 365 Personal",
        price: 120000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Soạn thảo văn phòng",
            "Làm báo cáo Excel",
            "Lưu trữ đám mây"
        ],
        audiences: [
            "Nhân viên văn phòng",
            "Kế toán",
            "Học sinh sinh viên"
        ],
        keywords: [
            "văn phòng",
            "word",
            "excel",
            "powerpoint",
            "microsoft 365",
            "office",
            "word excel"
        ],
        features: [
            "Trọn bộ ứng dụng Office bản quyền",
            "1TB lưu trữ OneDrive",
            "Bảo mật dữ liệu"
        ]
    },
    {
        id: "netflix-premium",
        name: "Netflix Premium 4K",
        price: 90000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Xem phim giải trí",
            "Xem phim chiếu rạp/phim bộ"
        ],
        audiences: [
            "Mọi người dùng",
            "Gia đình",
            "Người thích xem phim"
        ],
        keywords: [
            "netflix",
            "xem phim",
            "phim",
            "giải trí",
            "xem phim 4k",
            "netflix premium"
        ],
        features: [
            "Chất lượng 4K Ultra HD",
            "Xem trên 4 thiết bị cùng lúc",
            "Không quảng cáo"
        ]
    },
    {
        id: "spotify-premium",
        name: "Spotify Premium",
        price: 59000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Nghe nhạc không quảng cáo",
            "Tải nhạc nghe offline"
        ],
        audiences: [
            "Người yêu âm nhạc",
            "Học sinh sinh viên",
            "Người tập thể thao"
        ],
        keywords: [
            "spotify",
            "nghe nhạc",
            "âm nhạc",
            "music",
            "podcast",
            "spotify premium"
        ],
        features: [
            "Nghe nhạc chất lượng cao",
            "Chuyển bài không giới hạn",
            "Tải nhạc offline"
        ]
    },
    {
        id: "midjourney-basic",
        name: "Midjourney Basic",
        price: 300000,
        inStock: false,
        duration: "1 tháng",
        useCases: [
            "Vẽ ảnh AI",
            "Tạo concept nghệ thuật",
            "Thiết kế nhân vật"
        ],
        audiences: [
            "Artist",
            "Designer",
            "Concept Artist"
        ],
        keywords: [
            "midjourney",
            "vẽ ảnh ai",
            "tạo ảnh",
            "art"
        ],
        features: [
            "GPU nhanh",
            "Quyền thương mại ảnh"
        ]
    },
    {
        id: "grammarly-premium",
        name: "Grammarly Premium",
        price: 250000,
        inStock: true,
        duration: "1 năm",
        useCases: [
            "Kiểm tra ngữ pháp Tiếng Anh",
            "Chỉnh sửa văn phong",
            "Check đạo văn"
        ],
        audiences: [
            "Người viết tiếng Anh",
            "Du học sinh",
            "Content Writer tiếng Anh"
        ],
        keywords: [
            "grammarly",
            "tiếng anh",
            "ngữ pháp",
            "check đạo văn",
            "viết tiếng anh"
        ],
        features: [
            "Gợi ý lại câu văn",
            "Phát hiện giọng văn",
            "Kiểm tra trùng lặp nội dung"
        ]
    },
    {
        id: "zoom-pro",
        name: "Zoom Pro",
        price: 350000,
        inStock: true,
        duration: "1 tháng",
        useCases: [
            "Họp trực tuyến",
            "Dạy học online",
            "Tổ chức Workshop"
        ],
        audiences: [
            "Giáo viên",
            "Chủ doanh nghiệp",
            "Trainer"
        ],
        keywords: [
            "zoom",
            "họp trực tuyến",
            "dạy học online",
            "meeting"
        ],
        features: [
            "Họp không giới hạn 30 phút",
            "Lưu trữ cuộc họp Cloud 5GB"
        ]
    },
    {
        id: "coursera-plus",
        name: "Coursera Plus",
        price: 800000,
        inStock: true,
        duration: "1 năm",
        useCases: [
            "Học khóa học quốc tế",
            "Lấy chứng chỉ IT/Business"
        ],
        audiences: [
            "Sinh viên",
            "Người đi làm nâng cao kỹ năng"
        ],
        keywords: [
            "coursera",
            "học online",
            "chứng chỉ",
            "khóa học"
        ],
        features: [
            "Truy cập 7000+ khóa học",
            "Nhận chứng chỉ không giới hạn"
        ]
    },
    {
        id: "duolingo-super",
        name: "Duolingo Super",
        price: 80000,
        inStock: true,
        duration: "1 năm",
        useCases: [
            "Học ngoại ngữ",
            "Luyện từ vựng giao tiếp"
        ],
        audiences: [
            "Người mới học ngoại ngữ",
            "Học sinh"
        ],
        keywords: [
            "duolingo",
            "học tiếng anh",
            "học ngoại ngữ",
            "tiếng trung",
            "tiếng nhật"
        ],
        features: [
            "Trái tim không giới hạn",
            "Không quảng cáo",
            "Luyện tập cá nhân hóa"
        ]
    }
];

const categories = [
    { id: "all", name: "Tất cả" },
    { id: "ai", name: "Công cụ AI & Lập trình" },
    { id: "work", name: "Công việc & Văn phòng" },
    { id: "media", name: "Giải trí & Thiết kế" }
];

const banners = [];

if (typeof window !== "undefined") {
    window.DEMO_DATA = {
        products,
        categories,
        banners
    };
}
