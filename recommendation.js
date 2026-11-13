// recommendation.js — Hệ thống gợi ý sản phẩm thông minh cho AI Seller Assistant
// Hỗ trợ: Tiếng Việt có dấu/không dấu, sửa sai chính tả, đa dạng định dạng tiền tệ, so sánh sản phẩm, lọc tồn kho và thời hạn.

import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Nạp danh sách sản phẩm từ data.js an toàn trong mọi môi trường (ESM/CJS)
let products = [];
try {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);
  const code = fs.readFileSync(join(__dirname, 'data.js'), 'utf8');
  const sandbox = { module: { exports: {} }, exports: {}, window: {} };
  vm.runInNewContext(code, sandbox);
  products = sandbox.module?.exports?.products || sandbox.products || sandbox.window?.DEMO_DATA?.products || [];
} catch (e) {
  console.error("Lỗi nạp sản phẩm từ data.js:", e.message);
}

// ============================================================
// 1. TIỆN ÍCH XỬ LÝ TIẾNG VIỆT & CHUẨN HÓA VĂN BẢN
// ============================================================

/**
 * Xóa dấu tiếng Việt: "Thiết kế đồ họa" -> "thiet ke do hoa"
 */
function removeDiacritics(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Danh sách từ điển sửa lỗi chính tả phổ biến (dạng đã bỏ dấu)
 */
const TYPO_CORRECTIONS = {
  'viec lam': 'viec lam',
  'viec': 'viec',
  'viêc': 'viec',
  'lam viec': 'lam viec',
  'can cau': 'can cau', // ngoài danh mục
  'cau ca': 'cau ca',   // ngoài danh mục
  'nau an': 'nau an',   // ngoài danh mục
  'sua xe': 'sua xe',   // ngoài danh mục
  'quan ao': 'quan ao', // ngoài danh mục
  'thiet ke': 'thiet ke',
  'lap trinh': 'lap trinh',
  'viet code': 'viet code',
  'hoc tap': 'hoc tap',
  'xem phim': 'xem phim',
  'nghe nhac': 'nghe nhac',
  'giai tri': 'giai tri',
  'chay bot': 'chatbot',
  'chat bot': 'chatbot',
  'xay chatbot': 'xay chatbot'
};

/**
 * Bản đồ ngữ nghĩa từ đồng nghĩa (synonyms & semantic mapping)
 */
const SYNONYM_MAP = {
  'viet bai': ['viet content', 'content', 'viet lach', 'soan thao'],
  'viet content': ['content', 'viet bai', 'viet lach', 'marketing'],
  'content': ['viet content', 'viet bai', 'viet lach', 'marketing'],
  'code': ['lap trinh', 'viet code', 'developer', 'phat trien phan mem', 'debug'],
  'lap trinh': ['code', 'viet code', 'developer', 'phat trien phan mem', 'ide'],
  'viet code': ['code', 'lap trinh', 'developer', 'ide'],
  'developer': ['code', 'lap trinh', 'viet code', 'ide'],
  'phan mem': ['phat trien phan mem', 'ung dung', 'cong cu', 'software', 'jetbrains', 'adobe'],
  'ide': ['jetbrains', 'lap trinh', 'code', 'ide'],
  'do hoa': ['thiet ke', 'design', 'hinh anh', 'edit anh'],
  'design': ['thiet ke', 'do hoa', 'edit anh', 'figma', 'canva'],
  'thiet ke': ['design', 'do hoa', 'edit anh', 'figma', 'canva', 'ui/ux'],
  'phim': ['xem phim', 'movie', 'giai tri', 'cinema', 'series'],
  'xem phim': ['phim', 'movie', 'giai tri', 'cinema'],
  'movie': ['phim', 'xem phim', 'giai tri'],
  'nhac': ['nghe nhac', 'music', 'am nhac', 'audio', 'podcast'],
  'nghe nhac': ['nhac', 'music', 'am nhac', 'audio', 'podcast'],
  'music': ['nhac', 'nghe nhac', 'am nhac'],
  'hoc': ['hoc tap', 'khoa hoc', 'chung chi', 'ngoai ngu', 'tieng anh'],
  'hoc tap': ['hoc', 'khoa hoc', 'chung chi', 'nghien cuu'],
  'tieng anh': ['hoc tieng anh', 'ngoai ngu', 'ngu phap', 'english'],
  'hoc tieng anh': ['tieng anh', 'ngoai ngu', 'duolingo', 'grammarly'],
  'ngoai ngu': ['tieng anh', 'hoc ngoai ngu', 'ngon ngu'],
  'van phong': ['office', 'word', 'excel', 'powerpoint', 'tai lieu', 'bao cao'],
  'office': ['van phong', 'word', 'excel', 'powerpoint'],
  'hop': ['hop online', 'meeting', 'video call', 'webinar', 'zoom'],
  'hop online': ['hop', 'meeting', 'video call', 'webinar', 'zoom'],
  'meeting': ['hop', 'hop online', 'zoom'],
  'luu tru': ['cloud', 'drive', 'backup', 'storage', 'dung luong'],
  'cloud': ['luu tru', 'drive', 'backup', 'storage'],
  'giai tri': ['xem phim', 'nghe nhac', 'game', 'video'],
  'dau tu': ['chung khoan', 'crypto', 'trading', 'tai chinh', 'thi truong'],
  'chung khoan': ['dau tu', 'trading', 'tai chinh', 'bieu do'],
  'trading': ['dau tu', 'chung khoan', 'crypto', 'tai chinh'],
  'ui': ['ui/ux', 'thiet ke', 'figma', 'prototype', 'wireframe'],
  'ux': ['ui/ux', 'thiet ke', 'figma', 'prototype'],
  'ui/ux': ['thiet ke', 'figma', 'prototype', 'wireframe', 'ui', 'ux'],
  'mindmap': ['so do tu duy', 'brainstorm', 'y tuong'],
  'so do tu duy': ['mindmap', 'brainstorm', 'y tuong'],
  'video': ['dung video', 'edit video', 'short', 'reels', 'clip', 'capcut'],
  'dung video': ['video', 'edit video', 'capcut', 'clip'],
  'edit video': ['dung video', 'video', 'capcut'],
  'edit anh': ['chinh sua anh', 'thiet ke', 'photoshop', 'canva'],
  'anh': ['edit anh', 'hinh anh', 'thiet ke', 've tranh ai'],
  've tranh ai': ['midjourney', 'ai art', 'hinh anh', 've'],
  've tranh': ['ve tranh ai', 'midjourney', 'ai art'],
  'slide': ['trinh bay', 'lam slide', 'powerpoint', 'thuyet trinh'],
  'chatbot': ['xay chatbot', 'ai', 'claude api', 'tro ly ao'],
  'xay chatbot': ['chatbot', 'ai', 'claude api', 'api'],
  'nghien cuu': ['research', 'tai lieu', 'phan tich', 'luan van'],
  'tai lieu': ['van phong', 'luu tru', 'quan ly tai lieu', 'google drive'],
  'email': ['soan email', 'viet email', 'grammarly'],
  'dich thuat': ['dich', 'translate', 'ngoai ngu'],
  'vlog': ['video', 'dung video', 'capcut'],
  'quan ly cong viec': ['notion', 'ghi chu', 'quan ly du an', 'task'],
  'quan ly du an': ['notion', 'xmind', 'quan ly cong viec', 'task'],
  'sinh vien': ['hoc tap', 'sinh vien', 'gia re', 'tiet kiem'],
  'gia dinh': ['gia dinh', 'nhieu thiet bi', 'family']
};

/**
 * Danh sách các chủ đề hoàn toàn nằm ngoài danh mục (out-of-catalog topics)
 */
const OUT_OF_CATALOG_KEYWORDS = [
  'cau ca', 'can cau', 'nau an', 'mon ngon', 'am thuc', 'bep', 'nau nuong',
  'sua xe', 'xe may', 'o to', 'thay nhot', 'quan ao', 'thoi trang', 'vay', 'dam',
  'giay dep', 'my pham', 'son moi', 'bat dong san', 'nha dat', 'nha tro',
  've may bay', 'du lich tour', 'thu cung', 'cho meo'
];

// ============================================================
// 2. PARSER TIỀN TỆ TIẾNG VIỆT ĐA DẠNG
// ============================================================

/**
 * Chuyển đổi định dạng ngân sách tiếng Việt sang số nguyên VND
 * Ví dụ hỗ trợ:
 * - 100k, 100K, 200k, 500k
 * - 100.000đ, 100,000d, 100000 VND
 * - 1,5 triệu, 1.5 triệu, 1 triệu, 2tr, 2 triệu
 * - 500 ngàn, 500 nghìn, 300 ngàn
 * - dưới 200k, tầm 300 ngàn, khoảng 1,5 triệu
 */
function parseBudget(input) {
  if (typeof input === 'number') return input;
  if (!input || typeof input !== 'string') return null;

  let text = input.toLowerCase().trim();

  // Bỏ các từ tiền tố
  text = text.replace(/^(duoi|dưới|tam|tầm|khoang|khoảng|ngan sach|ngân sách|budget|co|có)\s+/i, '');

  // 1. Dạng triệu: "1,5 triệu", "1.5 trieu", "2tr", "1 triệu"
  let match = text.match(/([\d]+[.,]?\d*)\s*(triệu|trieu|tr)\b/i);
  if (match) {
    const val = parseFloat(match[1].replace(',', '.'));
    return Math.round(val * 1_000_000);
  }

  // 2. Dạng ngàn/nghìn: "500 ngàn", "300 nghin", "300 ngàn"
  match = text.match(/([\d]+[.,]?\d*)\s*(ngàn|ngan|nghìn|nghin)\b/i);
  if (match) {
    const val = parseFloat(match[1].replace(',', '.'));
    return Math.round(val * 1_000);
  }

  // 3. Dạng "k" / "K": "100k", "200k", "1000k"
  match = text.match(/([\d]+[.,]?\d*)\s*k\b/i);
  if (match) {
    const val = parseFloat(match[1].replace(',', '.'));
    return Math.round(val * 1_000);
  }

  // 4. Dạng số có đơn vị tiền hoặc dấu phân cách: "100.000đ", "100,000d", "1.500.000₫"
  match = text.match(/([\d.,]+)\s*(?:đ|d|₫|vnd|dong|đồng)?$/i);
  if (match) {
    let numStr = match[1];
    // Phân biệt phân cách hàng nghìn
    if (/^\d{1,3}(\.\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/\./g, '');
    } else if (/^\d{1,3}(,\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/,/g, '');
    }
    const val = parseFloat(numStr);
    if (!isNaN(val) && val > 0) return Math.round(val);
  }

  return null;
}

/**
 * Trích xuất ngân sách trực tiếp từ câu hỏi tự do
 */
function extractBudgetFromText(text) {
  if (!text) return null;
  const str = text.toLowerCase();

  const patterns = [
    /(?:dưới|duoi|tầm|tam|khoảng|khoang|ngân sách|ngan sach|budget|có|co)?\s*([\d]+[.,]?\d*)\s*(triệu|trieu|tr)\b/i,
    /(?:dưới|duoi|tầm|tam|khoảng|khoang|ngân sách|ngan sach|budget|có|co)?\s*([\d]+[.,]?\d*)\s*(ngàn|ngan|nghìn|nghin)\b/i,
    /(?:dưới|duoi|tầm|tam|khoảng|khoang|ngân sách|ngan sach|budget|có|co)?\s*([\d]+[.,]?\d*)\s*k\b/i,
    /(?:dưới|duoi|tầm|tam|khoảng|khoang|ngân sách|ngan sach|budget|có|co)?\s*([\d.,]+)\s*[đd₫]\b/i
  ];

  for (const p of patterns) {
    const m = str.match(p);
    if (m) {
      const parsed = parseBudget(m[0]);
      if (parsed) return parsed;
    }
  }

  return null;
}

// ============================================================
// 3. PARSER THỜI HẠN
// ============================================================

/**
 * Chuẩn hóa thời hạn thành định dạng so khớp với data.js:
 * "30 ngày", "3 tháng", "12 tháng", "Theo hạn mức"
 */
function parseDuration(input) {
  if (!input || typeof input !== 'string') return null;
  const norm = removeDiacritics(input).trim();

  if (/\b(1|mot)\s*thang\b/.test(norm) || /\b30\s*ngay\b/.test(norm)) return '30 ngày';
  if (/\b(3|ba)\s*thang\b/.test(norm) || /\b90\s*ngay\b/.test(norm)) return '3 tháng';
  if (/\b(12|muoi hai)\s*thang\b/.test(norm) || /\b(1|mot)\s*nam\b/.test(norm) || /\bca nam\b/.test(norm)) return '12 tháng';
  if (/ngan\s*han/.test(norm)) return '30 ngày';
  if (/dai\s*han/.test(norm)) return '12 tháng';

  const validDurations = ['30 ngày', '3 tháng', '12 tháng', 'Theo hạn mức'];
  for (const d of validDurations) {
    if (removeDiacritics(d) === norm) return d;
  }
  return null;
}

function extractDurationFromText(text) {
  if (!text) return null;
  const norm = removeDiacritics(text);

  if (/\b(1|mot)\s*thang\b/.test(norm)) return '30 ngày';
  if (/\b(3|ba)\s*thang\b/.test(norm)) return '3 tháng';
  if (/\b(12|muoi hai)\s*thang\b/.test(norm) || /\b(1|mot)\s*nam\b/.test(norm) || /\bca nam\b/.test(norm) || /dai\s*han/.test(norm)) return '12 tháng';
  if (/ngan\s*han/.test(norm)) return '30 ngày';

  return null;
}

// ============================================================
// 4. XỬ LÝ SO SÁNH NHIỀU SẢN PHẨM
// ============================================================

function isComparisonQuery(text) {
  if (!text) return false;
  const norm = removeDiacritics(text);
  return /\b(so sanh|nen chon|hay la|hay\b|versus|vs\b|tot hon)\b/i.test(norm);
}

/**
 * Trích xuất các sản phẩm được nhắc đến trực tiếp để so sánh
 */
function detectComparisonProducts(text) {
  if (!text) return [];
  const norm = removeDiacritics(text);
  const found = [];

  for (const p of products) {
    const idKey = p.id.split('-')[0]; // "chatgpt", "canva", "netflix", etc.
    const nameNorm = removeDiacritics(p.name);
    
    // Tìm các từ khóa đại diện tên sản phẩm
    const tokensToCheck = [
      idKey,
      ...nameNorm.split(/\s+/).slice(0, 2)
    ];

    const matchFound = tokensToCheck.some(t => {
      if (t.length < 3) return false;
      const regex = new RegExp(`\\b${t}\\b`, 'i');
      return regex.test(norm);
    });

    // Xử lý cụ thể cho trường hợp phân biệt phiên bản: "100m", "200m", "team", "pro"
    if (matchFound) {
      if (norm.includes('100m') && p.id.includes('100m')) {
        found.push(p);
      } else if (norm.includes('200m') && p.id.includes('200m')) {
        found.push(p);
      } else if (!p.id.includes('100m') && !p.id.includes('200m')) {
        found.push(p);
      }
    }
  }

  // Loại bỏ duplicate
  const unique = [];
  const seenIds = new Set();
  for (const item of found) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}

// ============================================================
// 5. CHẤM ĐIỂM SẢN PHẨM (RELEVANCE SCORING)
// ============================================================

function scoreProduct(product, queryNorm, tokens) {
  let score = 0;

  const productUseCases = (product.useCases || []).map(removeDiacritics);
  const productKeywords = (product.keywords || []).map(removeDiacritics);
  const productFeatures = (product.features || []).map(removeDiacritics);
  const productAudiences = (product.audiences || []).map(removeDiacritics);
  const productNameNorm = removeDiacritics(product.name);
  const productDescNorm = removeDiacritics(product.description || '');
  const productDetailsNorm = removeDiacritics(product.details || '');

  // Tập hợp các cụm từ cần đối sánh bao gồm synonyms
  const searchPhrases = new Set();
  tokens.forEach(t => searchPhrases.add(t));

  // Bigrams & Trigrams
  for (let i = 0; i < tokens.length; i++) {
    if (i + 1 < tokens.length) searchPhrases.add(`${tokens[i]} ${tokens[i + 1]}`);
    if (i + 2 < tokens.length) searchPhrases.add(`${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`);
  }

  // Mở rộng từ đồng nghĩa
  for (const phrase of Array.from(searchPhrases)) {
    if (SYNONYM_MAP[phrase]) {
      SYNONYM_MAP[phrase].forEach(syn => searchPhrases.add(syn));
    }
    if (TYPO_CORRECTIONS[phrase]) {
      searchPhrases.add(TYPO_CORRECTIONS[phrase]);
    }
  }

  // 1. Khớp UseCases (Trọng số cao nhất: 12 điểm)
  for (const uc of productUseCases) {
    for (const phrase of searchPhrases) {
      if (phrase.length >= 3 && (uc.includes(phrase) || phrase.includes(uc))) {
        score += 12;
        break;
      }
    }
  }

  // 2. Khớp Keywords (Trọng số 9 điểm)
  for (const kw of productKeywords) {
    for (const phrase of searchPhrases) {
      if (phrase.length >= 3 && (kw.includes(phrase) || phrase.includes(kw))) {
        score += 9;
        break;
      }
    }
  }

  // 3. Khớp Tên sản phẩm trực tiếp (8 điểm)
  for (const phrase of searchPhrases) {
    if (phrase.length >= 3 && productNameNorm.includes(phrase)) {
      score += 8;
      break;
    }
  }

  // 4. Khớp Features (5 điểm)
  for (const ft of productFeatures) {
    for (const phrase of searchPhrases) {
      if (phrase.length >= 3 && (ft.includes(phrase) || phrase.includes(ft))) {
        score += 5;
        break;
      }
    }
  }

  // 5. Khớp Audiences / Đối tượng (4 điểm)
  for (const aud of productAudiences) {
    for (const phrase of searchPhrases) {
      if (phrase.length >= 3 && (aud.includes(phrase) || phrase.includes(aud))) {
        score += 4;
        break;
      }
    }
  }

  // 6. Khớp Description & Details (2 điểm)
  for (const phrase of searchPhrases) {
    if (phrase.length >= 4 && (productDescNorm.includes(phrase) || productDetailsNorm.includes(phrase))) {
      score += 2;
      break;
    }
  }

  return score;
}

// ============================================================
// 6. HÀM RECOMMENDATION CHÍNH (RECOMMEND PRODUCTS)
// ============================================================

/**
 * Gợi ý 1-3 sản phẩm phù hợp nhất cho người dùng
 * @param {Object} request - { useCase, budget, duration, query }
 * @returns {Array} - Danh sách 0-3 sản phẩm
 */
function recommendProducts(request = {}) {
  // Chuẩn hóa request input
  let { useCase, budget, duration, query } = request;
  const rawQuery = String(query || useCase || '').trim();

  // Không có thông tin gì -> không gợi ý ngẫu nhiên
  if (!rawQuery && budget == null && duration == null) {
    return [];
  }

  const queryNorm = removeDiacritics(rawQuery);

  // 1. KIỂM TRA OUT-OF-CATALOG:
  // Nếu câu hỏi chứa từ khóa hoàn toàn ngoài danh mục -> trả về rỗng ngay lập tức
  const isOutOfCatalog = OUT_OF_CATALOG_KEYWORDS.some(k => queryNorm.includes(k));
  if (isOutOfCatalog) {
    return [];
  }

  // 2. PARSE NGÂN SÁCH (ưu tiên param budget, sau đó trích xuất từ câu hỏi)
  let budgetLimit = null;
  if (budget != null) {
    budgetLimit = parseBudget(budget);
  }
  if (budgetLimit == null && rawQuery) {
    budgetLimit = extractBudgetFromText(rawQuery);
  }

  // 3. PARSE THỜI HẠN (ưu tiên param duration, sau đó trích xuất từ câu hỏi)
  let durationLimit = null;
  if (duration != null) {
    durationLimit = parseDuration(duration);
  }
  if (durationLimit == null && rawQuery) {
    durationLimit = extractDurationFromText(rawQuery);
  }

  // 4. KIỂM TRA SO SÁNH SẢN PHẨM
  const isComparison = isComparisonQuery(rawQuery);
  if (isComparison) {
    const compared = detectComparisonProducts(rawQuery);
    // Lọc chỉ lấy sản phẩm còn hàng
    const validCompared = compared.filter(p => p.stock > 0 && p.availability !== 'Hết hàng');
    if (validCompared.length >= 2) {
      return validCompared.slice(0, 3);
    }
  }

  // 5. BƯỚC LỌC CƠ BẢN (TỒN KHO, NGÂN SÁCH, THỜI HẠN)
  // CAM KẾT: Tuyệt đối không chọn sản phẩm hết hàng hoặc stock <= 0
  const validProducts = products.filter(product => {
    // Tồn kho: stock phải > 0 và không gắn nhãn "Hết hàng"
    if (product.stock <= 0) return false;
    if (product.availability === 'Hết hàng') return false;

    // Ngân sách: không vượt quá mức cho phép
    if (budgetLimit != null && product.price > budgetLimit) return false;

    // Thời hạn: nếu người dùng có yêu cầu thời hạn cụ thể
    if (durationLimit && product.duration !== durationLimit) return false;

    return true;
  });

  if (validProducts.length === 0) {
    return [];
  }

  // 6. CHẤM ĐIỂM LIÊN QUAN
  const tokens = queryNorm.split(/[\s,;.!?]+/).filter(t => t.length > 0);

  // Nếu người dùng chỉ đưa ngân sách hoặc thời hạn mà không có nhu cầu cụ thể:
  if (tokens.length === 0) {
    // Trả về sản phẩm phổ biến / bán chạy nhất thỏa mãn tiêu chí
    const sorted = [...validProducts].sort((a, b) => {
      const badgeA = a.badge === 'Bán chạy' ? 2 : (a.badge ? 1 : 0);
      const badgeB = b.badge === 'Bán chạy' ? 2 : (b.badge ? 1 : 0);
      if (badgeB !== badgeA) return badgeB - badgeA;
      return a.price - b.price;
    });
    return sorted.slice(0, 3);
  }

  const scoredProducts = validProducts.map(product => {
    const score = scoreProduct(product, queryNorm, tokens);
    return { ...product, _score: score };
  });

  // 7. LOẠI BỎ SẢN PHẨM KHÔNG LIÊN QUAN (_score === 0)
  // CAM KẾT: Không trả về sản phẩm điểm 0 ngẫu nhiên
  const relevantProducts = scoredProducts.filter(p => p._score > 0);

  if (relevantProducts.length === 0) {
    return [];
  }

  // 8. SẮP XẾP VÀ TRẢ VỀ TOP 1-3
  // Ưu tiên điểm cao nhất, nếu bằng điểm ưu tiên giá rẻ hơn hoặc huy hiệu tốt hơn
  relevantProducts.sort((a, b) => {
    if (b._score !== a._score) return b._score - a._score;
    const badgeA = a.badge === 'Bán chạy' ? 2 : (a.badge ? 1 : 0);
    const badgeB = b.badge === 'Bán chạy' ? 2 : (b.badge ? 1 : 0);
    if (badgeB !== badgeA) return badgeB - badgeA;
    return a.price - b.price;
  });

  return relevantProducts.slice(0, 3).map(({ _score, ...p }) => p);
}

// Export cho cả ES Modules và tương thích
export { recommendProducts };
export default recommendProducts;
