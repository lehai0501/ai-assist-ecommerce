// test/recommendation.test.js — 40 Test Cases cho Recommendation Engine
// Chạy: npm test  hoặc  node test/recommendation.test.js

import { recommendProducts } from '../recommendation.js';

// ============================================================
// ĐỊNH NGHĨA 40 TEST CASES
// ============================================================
const testCases = [
  // ──────────────────────────────────────────────
  // NHÓM 1: LỌC NGÂN SÁCH (6 tests)
  // ──────────────────────────────────────────────
  {
    id: 1,
    category: 'Budget',
    query: 'Tôi có 100k, muốn mua gì dùng AI?',
    budget: '100k',
    expectedIds: ['codex-credit-100', 'capcut-pro-team-1m', 'capcut-individual-1m', 'netflix-premium-1m', 'prime-video-1m'],
    expectEmpty: false,
    description: 'Ngân sách 100k → sản phẩm dưới 100.000₫'
  },
  {
    id: 2,
    category: 'Budget',
    query: 'ngân sách 200.000đ dùng AI',
    budget: '200.000đ',
    expectedIds: ['chatgpt-plus-1m', 'codex-credit-100', 'claude-api-100m', 'grok-premium-1m', 'perplexity-pro-1m'],
    expectEmpty: false,
    description: 'Ngân sách 200.000đ format VND → sản phẩm AI dưới 200k'
  },
  {
    id: 3,
    category: 'Budget',
    query: '1,5 triệu thiết kế chuyên nghiệp',
    budget: '1,5 triệu',
    expectedIds: ['canva-pro-team-1y', 'adobe-cc-all-apps-1y', 'figma-pro-1y', 'midjourney-standard-1m'],
    expectEmpty: false,
    description: 'Ngân sách 1,5 triệu → gồm cả Adobe (1.25M)'
  },
  {
    id: 4,
    category: 'Budget',
    query: 'dưới 150k nghe nhạc giải trí',
    budget: '150k',
    expectedIds: ['spotify-premium-3m', 'youtube-premium-3m', 'netflix-premium-1m', 'prime-video-1m'],
    expectEmpty: false,
    description: 'Dưới 150k giải trí → Spotify (109k), YouTube (129k), Netflix (79k), Prime (55k)'
  },
  {
    id: 5,
    category: 'Budget',
    query: 'tầm 300 ngàn học lập trình',
    budget: '300 ngàn',
    expectedIds: ['codex-credit-100', 'github-pro-1y', 'chatgpt-plus-1m', 'jetbrains-copilot-1m', 'claude-api-100m'],
    expectEmpty: false,
    description: '300 ngàn lập trình → GitHub (250k), Codex (99k), JetBrains AI (190k)'
  },
  {
    id: 6,
    category: 'Budget',
    query: '500k cho cả năm làm việc',
    budget: '500k',
    duration: '1 năm',
    expectedIds: ['gemini-advanced-1y', 'm365-premium-1y', 'grammarly-premium-1y', 'figma-pro-1y', 'github-pro-1y', 'google-drive-100gb-1y', 'xmind-pro-1y', 'duolingo-super-1y', 'jetbrains-all-products-1y'],
    expectEmpty: false,
    description: '500k, 12 tháng → sản phẩm năm dưới 500k'
  },

  // ──────────────────────────────────────────────
  // NHÓM 2: GIỚI HẠN THỜI HẠN (4 tests)
  // ──────────────────────────────────────────────
  {
    id: 7,
    category: 'Duration',
    query: 'gói 1 tháng xem phim',
    duration: '1 tháng',
    expectedIds: ['netflix-premium-1m', 'prime-video-1m'],
    expectEmpty: false,
    description: '1 tháng + xem phim → Netflix (30 ngày), Prime Video (30 ngày)'
  },
  {
    id: 8,
    category: 'Duration',
    query: 'dùng 1 năm thiết kế',
    duration: '1 năm',
    expectedIds: ['canva-pro-team-1y', 'adobe-cc-all-apps-1y', 'figma-pro-1y'],
    expectEmpty: false,
    description: '1 năm + thiết kế → Canva, Adobe CC, Figma (12 tháng)'
  },
  {
    id: 9,
    category: 'Duration',
    query: 'gói 3 tháng giải trí',
    duration: '3 tháng',
    expectedIds: ['spotify-premium-3m', 'youtube-premium-3m'],
    expectEmpty: false,
    description: '3 tháng + giải trí → Spotify, YouTube Premium'
  },
  {
    id: 10,
    category: 'Duration',
    query: 'cần gói ngắn hạn để lập trình viết code',
    duration: 'ngắn hạn',
    expectedIds: ['codex-credit-100', 'chatgpt-plus-1m', 'jetbrains-copilot-1m', 'claude-api-100m'],
    expectEmpty: false,
    description: 'Ngắn hạn (30 ngày) + lập trình → Codex, ChatGPT Plus, JetBrains AI'
  },

  // ──────────────────────────────────────────────
  // NHÓM 3: MỤC ĐÍCH SỬ DỤNG (8 tests)
  // ──────────────────────────────────────────────
  {
    id: 11,
    category: 'UseCase',
    query: 'tôi muốn viết content marketing',
    expectedIds: ['chatgpt-plus-1m', 'grammarly-premium-1y', 'perplexity-pro-1m'],
    expectEmpty: false,
    description: 'Viết content → ChatGPT, Grammarly, Perplexity'
  },
  {
    id: 12,
    category: 'UseCase',
    query: 'cần tool họp online cho công ty',
    expectedIds: ['zoom-pro-1m'],
    expectEmpty: false,
    description: 'Họp online → Zoom Pro'
  },
  {
    id: 13,
    category: 'UseCase',
    query: 'muốn quản lý dự án và công việc cho nhóm',
    expectedIds: ['notion-business-3m', 'xmind-pro-1y'],
    expectEmpty: false,
    description: 'Quản lý dự án → Notion, XMind'
  },
  {
    id: 14,
    category: 'UseCase',
    query: 'tìm phần mềm edit ảnh và thiết kế đồ họa',
    expectedIds: ['canva-pro-team-1y', 'adobe-cc-all-apps-1y', 'midjourney-standard-1m', 'figma-pro-1y'],
    expectEmpty: false,
    description: 'Edit ảnh + thiết kế → Canva, Adobe, Midjourney, Figma'
  },
  {
    id: 15,
    category: 'UseCase',
    query: 'muốn xem phim giải trí cuối tuần',
    expectedIds: ['netflix-premium-1m', 'youtube-premium-3m', 'prime-video-1m'],
    expectEmpty: false,
    description: 'Xem phim giải trí → Netflix, YouTube, Prime Video'
  },
  {
    id: 16,
    category: 'UseCase',
    query: 'học tiếng anh hiệu quả',
    expectedIds: ['duolingo-super-1y', 'grammarly-premium-1y'],
    expectEmpty: false,
    description: 'Học tiếng Anh → Duolingo, Grammarly'
  },
  {
    id: 17,
    category: 'UseCase',
    query: 'cần AI hỗ trợ lập trình viết code',
    expectedIds: ['chatgpt-plus-1m', 'codex-credit-100', 'jetbrains-copilot-1m', 'jetbrains-all-products-1y', 'github-pro-1y'],
    expectEmpty: false,
    description: 'AI lập trình → ChatGPT, Codex, JetBrains AI, GitHub'
  },
  {
    id: 18,
    category: 'UseCase',
    query: 'lưu trữ tài liệu trên cloud an toàn',
    expectedIds: ['google-drive-100gb-1y'],
    expectEmpty: false,
    description: 'Lưu trữ cloud → Google One 100GB'
  },

  // ──────────────────────────────────────────────
  // NHÓM 4: SAI CHÍNH TẢ / KHÔNG DẤU (5 tests)
  // ──────────────────────────────────────────────
  {
    id: 19,
    category: 'Misspelling',
    query: 'viêc làm văn phòng soạn thảo',
    expectedIds: ['m365-premium-1y', 'notion-business-3m', 'google-drive-100gb-1y'],
    expectEmpty: false,
    description: '"viêc làm" (sai dấu) → M365, Notion, Google One'
  },
  {
    id: 20,
    category: 'Misspelling',
    query: 'thiet ke do hoa chuyen nghiep',
    expectedIds: ['canva-pro-team-1y', 'adobe-cc-all-apps-1y', 'figma-pro-1y', 'midjourney-standard-1m'],
    expectEmpty: false,
    description: 'Không dấu "thiet ke do hoa" → Canva, Adobe, Figma, Midjourney'
  },
  {
    id: 21,
    category: 'Misspelling',
    query: 'lap trinh viet code phat trien phan mem',
    expectedIds: ['github-pro-1y', 'jetbrains-all-products-1y', 'codex-credit-100', 'chatgpt-plus-1m', 'jetbrains-copilot-1m'],
    expectEmpty: false,
    description: 'Không dấu "lap trinh viet code" → GitHub, JetBrains, Codex'
  },
  {
    id: 22,
    category: 'Misspelling',
    query: 'xay chatbot tu dong hoa',
    expectedIds: ['claude-api-100m', 'claude-api-200m', 'chatgpt-plus-1m'],
    expectEmpty: false,
    description: 'Không dấu "xay chatbot" → Claude API, ChatGPT'
  },
  {
    id: 23,
    category: 'Misspelling',
    query: 'hoc tap truc tuyen cho sinh vien',
    expectedIds: ['chatgpt-plus-1m', 'coursera-plus-1y', 'duolingo-super-1y', 'perplexity-pro-1m', 'zoom-pro-1m'],
    expectEmpty: false,
    description: 'Không dấu "hoc tap truc tuyen" → sản phẩm học tập'
  },

  // ──────────────────────────────────────────────
  // NHÓM 5: ĐỊNH DẠNG TIỀN TỆ (4 tests)
  // ──────────────────────────────────────────────
  {
    id: 24,
    category: 'CurrencyFormat',
    query: 'dưới 100k xem phim',
    budget: '100k',
    expectedIds: ['netflix-premium-1m', 'prime-video-1m'],
    expectEmpty: false,
    description: '"100k" → 100.000₫, xem phim → Netflix (79k), Prime (55k)'
  },
  {
    id: 25,
    category: 'CurrencyFormat',
    query: 'ngân sách 100.000đ nghe nhạc',
    budget: '100.000đ',
    expectedIds: ['prime-video-1m', 'netflix-premium-1m', 'capcut-pro-team-1m'],
    expectEmpty: false,
    description: '"100.000đ" → 100.000₫'
  },
  {
    id: 26,
    category: 'CurrencyFormat',
    query: 'có 1,5 triệu muốn mua trọn bộ thiết kế',
    budget: '1,5 triệu',
    expectedIds: ['adobe-cc-all-apps-1y', 'canva-pro-team-1y', 'figma-pro-1y', 'midjourney-standard-1m'],
    expectEmpty: false,
    description: '"1,5 triệu" → 1.500.000₫ → Adobe CC (1.25M), Canva (799k), Figma (450k)'
  },
  {
    id: 27,
    category: 'CurrencyFormat',
    query: 'budget 2tr mua phần mềm',
    budget: '2tr',
    expectedIds: ['adobe-cc-all-apps-1y', 'jetbrains-all-products-1y', 'canva-pro-team-1y', 'coursera-plus-1y'],
    expectEmpty: false,
    description: '"2tr" → 2.000.000₫ → tất cả sản phẩm phần mềm đều dưới 2M'
  },

  // ──────────────────────────────────────────────
  // NHÓM 6: NGOÀI DANH MỤC (4 tests)
  // ──────────────────────────────────────────────
  {
    id: 28,
    category: 'OutOfCatalog',
    query: 'câu cá cuối tuần',
    expectedIds: [],
    expectEmpty: true,
    description: '"câu cá" → không có sản phẩm liên quan'
  },
  {
    id: 29,
    category: 'OutOfCatalog',
    query: 'nấu ăn món ngon',
    expectedIds: [],
    expectEmpty: true,
    description: '"nấu ăn" → không có sản phẩm liên quan'
  },
  {
    id: 30,
    category: 'OutOfCatalog',
    query: 'sửa xe máy ở đâu',
    expectedIds: [],
    expectEmpty: true,
    description: '"sửa xe máy" → không có sản phẩm liên quan'
  },
  {
    id: 31,
    category: 'OutOfCatalog',
    query: 'mua quần áo thời trang',
    expectedIds: [],
    expectEmpty: true,
    description: '"mua quần áo" → không có sản phẩm liên quan'
  },

  // ──────────────────────────────────────────────
  // NHÓM 7: SO SÁNH SẢN PHẨM (4 tests)
  // ──────────────────────────────────────────────
  {
    id: 32,
    category: 'Comparison',
    query: 'so sánh ChatGPT và Gemini',
    expectedIds: ['chatgpt-plus-1m', 'gemini-advanced-1y'],
    expectEmpty: false,
    expectBoth: true,
    description: 'So sánh ChatGPT vs Gemini → cả 2 cùng xuất hiện'
  },
  {
    id: 33,
    category: 'Comparison',
    query: 'nên chọn Canva hay Figma?',
    expectedIds: ['canva-pro-team-1y', 'figma-pro-1y'],
    expectEmpty: false,
    expectBoth: true,
    description: 'So sánh Canva vs Figma → cả 2 cùng xuất hiện'
  },
  {
    id: 34,
    category: 'Comparison',
    query: 'Netflix hay YouTube Premium tốt hơn?',
    expectedIds: ['netflix-premium-1m', 'youtube-premium-3m'],
    expectEmpty: false,
    expectBoth: true,
    description: 'So sánh Netflix vs YouTube → cả 2 cùng xuất hiện'
  },
  {
    id: 35,
    category: 'Comparison',
    query: 'Claude API 100M hay 200M token?',
    expectedIds: ['claude-api-100m', 'claude-api-200m'],
    expectEmpty: false,
    expectBoth: true,
    description: 'So sánh Claude API 100M vs 200M → cả 2 cùng xuất hiện'
  },

  // ──────────────────────────────────────────────
  // NHÓM 8: CÂU HỎI PHỨC HỢP (5 tests)
  // ──────────────────────────────────────────────
  {
    id: 36,
    category: 'Complex',
    query: 'sinh viên ngân sách 200k cần AI viết bài',
    budget: '200k',
    expectedIds: ['chatgpt-plus-1m', 'perplexity-pro-1m', 'claude-api-100m'],
    expectEmpty: false,
    description: 'Sinh viên + 200k + AI viết bài → ChatGPT Plus (159k), Perplexity (149k)'
  },
  {
    id: 37,
    category: 'Complex',
    query: 'dưới 100k xem phim 1 tháng cho gia đình',
    budget: '100k',
    duration: '1 tháng',
    expectedIds: ['netflix-premium-1m', 'prime-video-1m'],
    expectEmpty: false,
    description: '< 100k + 1 tháng + phim → Netflix (79k), Prime Video (55k)'
  },
  {
    id: 38,
    category: 'Complex',
    query: 'team cần thiết kế dài hạn dưới 1 triệu',
    budget: '1000k',
    duration: '1 năm',
    expectedIds: ['canva-pro-team-1y', 'figma-pro-1y'],
    expectEmpty: false,
    description: 'Team + thiết kế + 1 năm + < 1M → Canva (799k), Figma (450k)'
  },
  {
    id: 39,
    category: 'Complex',
    query: 'developer cần IDE 1 năm dưới 400k',
    budget: '400k',
    duration: '1 năm',
    expectedIds: ['jetbrains-all-products-1y', 'github-pro-1y'],
    expectEmpty: false,
    description: 'Dev + IDE + 1 năm + < 400k → JetBrains (350k), GitHub (250k)'
  },
  {
    id: 40,
    category: 'Complex',
    query: 'giải trí gia đình dưới 100k',
    budget: '100k',
    expectedIds: ['prime-video-1m', 'netflix-premium-1m', 'capcut-pro-team-1m'],
    expectEmpty: false,
    description: 'Giải trí + gia đình + < 100k → Prime Video (55k), Netflix (79k)'
  },
];

// ============================================================
// CHẠY TEST VÀ TÍNH KẾT QUẢ
// ============================================================

console.log('');
console.log('═'.repeat(70));
console.log('  RECOMMENDATION ENGINE — 40 TEST CASES');
console.log('═'.repeat(70));
console.log('');

let passed = 0;
let failed = 0;
const results = [];
const categoryStats = {};

testCases.forEach(tc => {
  const result = recommendProducts({
    useCase: tc.query,
    budget: tc.budget,
    duration: tc.duration,
  });
  const resultIds = result.map(r => r.id);

  let pass;
  if (tc.expectEmpty) {
    // Ngoài danh mục → kết quả phải rỗng
    pass = result.length === 0;
  } else if (tc.expectBoth) {
    // So sánh → tất cả expectedIds phải xuất hiện trong kết quả
    pass = tc.expectedIds.every(id => resultIds.includes(id));
  } else {
    // Bình thường → ít nhất 1 expectedId xuất hiện trong top-3
    pass = tc.expectedIds.some(id => resultIds.includes(id));
  }

  if (pass) passed++;
  else failed++;

  // Thống kê theo category
  if (!categoryStats[tc.category]) categoryStats[tc.category] = { total: 0, passed: 0 };
  categoryStats[tc.category].total++;
  if (pass) categoryStats[tc.category].passed++;

  const status = pass ? '✅ PASS' : '❌ FAIL';
  const resultNames = result.length > 0
    ? result.map(r => `${r.name} (${r.price.toLocaleString('vi-VN')}₫)`).join(' | ')
    : '(trống)';

  console.log(`${status}  [${String(tc.id).padStart(2, '0')}] ${tc.category}: ${tc.description}`);
  console.log(`       Query: "${tc.query}"${tc.budget ? ` | Budget: ${tc.budget}` : ''}${tc.duration ? ` | Duration: ${tc.duration}` : ''}`);
  console.log(`       Kết quả: ${resultNames}`);
  if (!pass) {
    console.log(`       ⚠ Mong đợi: [${tc.expectedIds.join(', ')}]`);
    console.log(`       ⚠ Nhận được: [${resultIds.join(', ')}]`);
  }
  console.log('');

  results.push({ ...tc, resultIds, pass });
});

// ============================================================
// IN BẢNG TỔNG KẾT
// ============================================================

console.log('═'.repeat(70));
console.log('  TỔNG KẾT THEO NHÓM');
console.log('═'.repeat(70));

for (const [cat, stats] of Object.entries(categoryStats)) {
  const pct = ((stats.passed / stats.total) * 100).toFixed(0);
  const bar = '█'.repeat(Math.round(stats.passed / stats.total * 20)) + '░'.repeat(20 - Math.round(stats.passed / stats.total * 20));
  console.log(`  ${cat.padEnd(16)} ${bar} ${stats.passed}/${stats.total} (${pct}%)`);
}

console.log('');
console.log('═'.repeat(70));
const totalPct = ((passed / testCases.length) * 100).toFixed(1);
const target = passed / testCases.length >= 0.8 ? '✅ ĐẠT MỤC TIÊU (>= 80%)' : '❌ CHƯA ĐẠT MỤC TIÊU (< 80%)';
console.log(`  TỔNG: ${passed}/${testCases.length} PASSED (${totalPct}%)  ${target}`);
console.log('═'.repeat(70));
console.log('');

// Exit code: 0 nếu >= 80%, 1 nếu < 80%
if (passed / testCases.length < 0.8) {
  process.exit(1);
}

