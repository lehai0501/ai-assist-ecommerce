import {durationRange, fitsDuration, fold, normalize, parseBudget, parseDurationMonths} from "./advisor-language";
import {recommendFromCatalog} from "./ai-recommendation";
import {DEFAULT_ADVISOR_SETTINGS, type AdvisorSettings, type ProductEconomics} from "./advisor-types";
import type {Product} from "./types";
import {buyingProfile, buyingReason, nextBuyingQuestion, productCaution, renderAdvicePlan, sameProductFamily, upgradeValue, warrantyMonths, warrantyTerms, type AdvicePlan, type BuyingPriority, type BuyingProfile} from "./advisor-selling";
import {asksUpgradeValue, budgetOfferReply, choosesWarranty, isPriceReference, monthlyBudget, purchaseSupport, selectionFromReply, warrantyRequest} from "./advisor-followup";
import {compareProductPlans} from "./advisor-comparison";

export type ChatHistoryEntry = {role: "user" | "assistant"; content: string};
export type ChatRequest = {question: string; productId?: string | null; history?: ChatHistoryEntry[]};
export const ADVISOR_CATEGORIES = ["chatgpt", "gemini", "capcut", "canva", "youtube", "netflix", "m365", "notion", "linkedin", "tools"] as const;
type Category = string;
export type AdvisorHint = {categories?: Category[]; budgetMax?: number | null; durationMonths?: number | null; priority?: BuyingPriority; objection?: BuyingProfile["objection"]};

const brands: Array<[Category, RegExp]> = [
  ["chatgpt", /\b(chat\s*gpt|gpt|chatgpt plus)\b/], ["gemini", /\b(gemini|google ai|jio)\b/],
  ["capcut", /\b(cap\s*cut|capcutt)\b/], ["canva", /\b(canva)\b/], ["youtube", /\b(you\s*tube|ytb|youtube music)\b/],
  ["netflix", /\b(netflix|net flix)\b/], ["m365", /\b(m365|microsoft|office|word|excel|powerpoint|onedrive)\b/],
  ["notion", /\b(notion)\b/], ["linkedin", /\b(linkedin)\b/], ["tools", /\b(telegram|source bot|bot ban hang)\b/],
];
const purposes: Array<[Category[], RegExp, string]> = [
  [["netflix"], /\b(xem phim|series|movie|phim 4k)\b/, "xem phim"],
  [["youtube"], /\b(nghe nhac|podcast|xem video|khong quang cao|chan quang cao|music|ad free)\b/, "xem video hoặc nghe nhạc"],
  [["capcut"], /\b(dung video|edit video|chinh sua video|cat ghep|dung clip|edit clip|lam clip|cat clip|tiktok|reels|video editing)\b/, "dựng video"],
  [["canva"], /\b(thiet ke|thietke|poster|banner|logo|do hoa|design|anh quang cao|hinh bia|anh bia|thumbnail)\b/, "thiết kế"],
  [["m365"], /\b(van phong|bang tinh|soan thao|bao cao excel|office tool)\b/, "làm việc văn phòng"],
  [["notion"], /\b(quan ly (?:du an|cong viec)|ghi chu|workspace|project management)\b/, "quản lý công việc"],
  [["linkedin"], /\b(tim viec|ung tuyen|tim job|career)\b/, "tìm việc"],
  [["tools"], /\b(ban hang tu dong|shop telegram|bot telegram)\b/, "bán hàng qua Telegram"],
  [["chatgpt", "gemini"], /\b(viet (?:content|noi dung|bai)|content|tom tat|tai lieu|tro ly ai|ai|tri tue nhan tao|lap trinh|coding|viet code|debug|giai bai|hoc tap|hoc bai|on thi|hoc online)\b/, "dùng trợ lý AI"],
];
const unknownBrands = /\b(adobe|photoshop|illustrator|spotify|claude|codex|copilot|grok|cursor|midjourney)\b/;
const detailPattern = /\b(bao hanh|kich hoat|mat khau|email|gmail|tai khoan|thiet bi|may|hoan tien|doi tra|loi|dieu kien|the thanh toan|gia|bao nhieu|ton kho|con hang|het hang|giao hang|nhan hang|su dung|cach dung|huong dan|quyen loi|tinh nang|co gi|co nhung gi|lam duoc gi|dung lam gi|giup duoc gi|thoi han|bao lau|2fa|9router|codex)\b/;
const comparisonPattern = /\b(so sanh|khac nhau|khac gi|hay la|nen chon|voi nhau|dang tien|hop ly hon|tot hon)\b|\bhay\b/;
const money = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;
const categoryOf = (product: Product) => normalize(product.category);
const available = (product: Product, settings: AdvisorSettings) => product.availability !== "out_of_stock"
  && Number.isFinite(product.price) && product.price >= 0
  && (!settings.requireKnownStock || (product.stockKnown !== false && Number.isFinite(product.stock)))
  && (!Number.isFinite(product.stock) || Number(product.stock) >= Math.max(1, settings.minimumStock));

export function validateHistory(value: unknown): ChatHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-20).flatMap((entry) => {
    if (!entry || typeof entry !== "object" || !["user", "assistant"].includes(entry.role) || typeof entry.content !== "string") return [];
    const content = entry.content.trim().slice(0, entry.role === "user" ? 300 : 2400);
    return content ? [{role: entry.role as ChatHistoryEntry["role"], content}] : [];
  });
}

function signals(value: string, products: Product[]) {
  const text = normalize(value);
  const catalogBrands: Array<[Category, RegExp]> = [...brands];
  // A product can live in a broad category (for example Cursor under tools).
  // Recognize its named brand as well as the category label.
  const namedBrand = text.match(unknownBrands)?.[0];
  const namedProducts = namedBrand ? products.filter((product) => normalize(product.name).split(" ").includes(namedBrand)) : [];
  for (const product of namedProducts) catalogBrands.push([categoryOf(product), new RegExp(`\\b${namedBrand}\\b`)]);
  for (const category of new Set(products.map(categoryOf).filter((category) => category && category !== "demo"))) {
    if (!catalogBrands.some(([known]) => known === category)) catalogBrands.push([category, new RegExp(`\\b${category}\\b`)]);
  }
  const excluded = catalogBrands.filter(([, pattern]) => {
    const mention = text.match(pattern);
    return mention?.index !== undefined && /(?:khong (?:muon|thich|can|chon|dung|lay)|bo|tru)\s*$/.test(text.slice(0, mention.index));
  }).map(([category]) => category);
  const explicit = catalogBrands.filter(([category, pattern]) => pattern.test(text) && !excluded.includes(category)).map(([category]) => category);
  let matches = purposes.filter(([, pattern]) => pattern.test(text));
  if (matches.length > 1) matches = matches.filter(([categories]) => !categories.includes("chatgpt"));
  const categories = explicit.length ? explicit : [...new Set(matches.flatMap(([categories]) => categories))];
  if (!categories.length && /\bgoogle\b/.test(text)) categories.push("gemini", "youtube");
  return {categories: [...new Set(categories.filter((category) => !excluded.includes(category)))], explicit, excluded, namedProductIds: namedProducts.map((product) => product.id), purpose: matches.map(([, , label]) => label).join(" và ")};
}

function requestedDuration(question: string) {
  // Warranty and account-age questions must not become subscription filters.
  const text = fold(question).replace(/\bbh\b/g, "bao hanh").replace(/(?:da |dang )?dung\s+[^,.?]*?\d+\s*(?:thang|nam|ngay)\s*(?:roi|truoc day)/g, "")
    .replace(/bao hanh\s*(?:trong\s*|it nhat\s*|toi thieu\s*|tu\s*)?(?:\d+|mot|hai|ba)\s*(?:ngay|thang|nam|gio)/g, "")
    .replace(/(?:tao|lap|dang ky)\s*(?:duoc|tu)?\s*\d+\s*(?:ngay|thang|nam)/g, "");
  return parseDurationMonths(text);
}

function mentionedProducts(text: string, products: Product[]) {
  const normalized = normalize(text);
  return products.filter((p) => normalized.includes(normalize(p.id)) || normalized.includes(normalize(p.name)))
    .sort((a, b) => normalized.indexOf(normalize(a.name)) - normalized.indexOf(normalize(b.name)));
}

function specificPurpose(text: string) {
  const value = normalize(text);
  if (/\b(hoc tap|hoc bai|hoc online|sinh vien|on thi|lam bai|giai bai|tom tat tai lieu|nghien cuu)\b/.test(value)) return "học tập";
  if (/\b(viet content|viet noi dung|bai dang|marketing|lam viec hang ngay|cong viec)\b/.test(value)) return "viết nội dung hoặc công việc";
  if (/\b(lap trinh|coding|viet code|debug)\b/.test(value)) return "lập trình";
  if (/\b(thiet ke|poster|banner|logo|thumbnail|hinh bia|anh bia)\b/.test(value)) return "thiết kế";
  if (/\b(dung video|edit video|lam clip|tiktok|reels)\b/.test(value)) return "dựng video";
  return "";
}

export function conversationContext(input: ChatRequest, products: Product[], hint: AdvisorHint = {}) {
  const history = validateHistory(input.history);
  let categories: Category[] = [];
  let purpose = "";
  let budgetMax: number | null = null;
  let flexibleBudget = false;
  let durationMonths: number | null = null;
  let minimumWarranty: number | null = null;
  let constraints = "";
  let excludedCategories: Category[] = [];
  let activeTurns: string[] = [];
  let namedProductIds: string[] = [];
  let lastAssistant = "";
  const turns = [...history, {role: "user", content: input.question}];
  for (const entry of turns) {
    if (entry.role === "assistant") { lastAssistant = entry.content; continue; }
    let turn = entry.content;
    if (choosesWarranty(turn, lastAssistant)) turn = "Ưu tiên bảo hành dài";
    const offerReply = budgetOfferReply(turn, lastAssistant, products);
    if (offerReply) turn = offerReply.accepted ? `Ngân sách ${offerReply.amount}đ, ưu tiên bảo hành dài` : "Giữ ngân sách hiện tại, không nâng gói, ưu tiên bảo hành dài";
    if (/^(duoc|dong y|ok|oke|vay cung duoc|lay thoi han do|co)( nhe| nha)?$/.test(normalize(turn))) {
      const offeredDuration = lastAssistant.match(/xem thời hạn khác \(([^)]+)\)/)?.[1];
      if (offeredDuration && !offeredDuration.includes(", ")) turn = `Dùng ${offeredDuration}`;
      const offeredBudget = lastAssistant.match(/thấp nhất trong nhóm này là ([\d.]+đ)/)?.[1];
      if (offeredBudget) turn = `Ngân sách ${offeredBudget}`;
    }
    const text = normalize(turn);
    const next = signals(turn, products);
    const changesTopic = next.categories.length > 0 && categories.length > 0 && !next.categories.some((category) => categories.includes(category));
    if (changesTopic || /\b(doi nhu cau|hoi cai khac|bat dau lai)\b/.test(text)) {
      budgetMax = null;
      flexibleBudget = false;
      durationMonths = null;
      minimumWarranty = null;
      constraints = "";
      excludedCategories = [];
      purpose = "";
      activeTurns = [];
      namedProductIds = [];
    }
    if (next.categories.length) categories = next.categories;
    if (next.explicit.length) namedProductIds = next.namedProductIds;
    if (next.purpose) purpose = next.purpose;
    excludedCategories = [...new Set([...excludedCategories.filter((category) => !next.explicit.includes(category)), ...next.excluded])];
    categories = categories.filter((category) => !excludedCategories.includes(category));
    const incremental = /\b(them|bu them|nang them)\s+[\d.,]+\s*(?:k|nghin|ngan|trieu|tr|d|dong)\b/.test(text);
    const budget = incremental || isPriceReference(turn) || monthlyBudget(turn) ? null : parseBudget(turn);
    if (incremental && !asksUpgradeValue(turn)) {
      const extra = parseBudget(turn);
      const previousChoice = mentionedProducts(lastAssistant, products)[0];
      if (extra !== null && previousChoice && !/\b(khong|chua) (?:muon |the |du )?(?:bu |nang )?them\b/.test(text)) budgetMax = previousChoice.price + extra;
    }
    const duration = requestedDuration(turn);
    if (budget !== null) { budgetMax = budget; flexibleBudget = false; }
    if (duration !== null && !monthlyBudget(turn)) durationMonths = duration;
    const warranty = warrantyRequest(turn);
    if (warranty.minimumMonths !== null) minimumWarranty = warranty.minimumMonths;
    if (/\b(khong can|bo yeu cau) bao hanh/.test(text)) minimumWarranty = null;
    if (/\b(khong gioi han ngan sach|bo gioi han (?:gia|ngan sach)|gia nao cung duoc)\b/.test(text)) { budgetMax = null; flexibleBudget = true; }
    if (/\b(bao lau cung duoc|thoi han nao cung duoc|bo gioi han thoi han|chuyen sang goi dai|muon dung lau dai|goi dai hon)\b/.test(text)) durationMonths = null;
    if (/\b(co the (?:roi|thanh toan roi))\b/.test(text)) constraints = constraints.replace(/không (?:có|muốn dùng|muốn thêm) thẻ/giu, "");
    if (/\b(\d+)\s*(?:thiet bi|may)\b/.test(text)) constraints = constraints.replace(/\d+\s*(?:thiết bị|thiet bi|máy|may)/giu, "");
    constraints += ` ${turn}`;
    activeTurns.push(turn);
  }
  const current = signals(input.question, products);
  const productContext = products.find((p) => p.id === input.productId);
  if (!categories.length && productContext) categories = [categoryOf(productContext)];
  if (!categories.length && hint.categories?.length) categories = hint.categories.filter((category) => products.some((product) => categoryOf(product) === category));
  if (budgetMax === null && hint.budgetMax !== undefined && hint.budgetMax !== null && Number.isFinite(hint.budgetMax) && hint.budgetMax >= 0) budgetMax = hint.budgetMax;
  if (durationMonths === null && hint.durationMonths && Number.isFinite(hint.durationMonths) && hint.durationMonths > 0) durationMonths = hint.durationMonths;
  const recent = [...history].reverse().find((entry) => entry.role === "assistant" && mentionedProducts(entry.content, products).length);
  const referenced = recent ? mentionedProducts(recent.content, products) : [];
  const profile = buyingProfile(activeTurns);
  const currentProfile = buyingProfile([input.question]);
  if (hint.priority && currentProfile.priority === "balanced" && !profile.declinedUpgrade) profile.priority = hint.priority;
  if (hint.objection && !currentProfile.objection) profile.objection = hint.objection;
  return {categories, excludedCategories, purpose: purpose || categories.join(", "), budgetMax, flexibleBudget, durationMonths, minimumWarranty, history, current, productContext, referenced, constraints, profile, activeTurns, namedProductIds};
}

function productLines(product: Product) {
  return [...new Set([product.description, ...(product.details || "").split(/\n/), product.policy || "", warrantyTerms(product), ...(product.faq || []).flatMap((faq) => [faq.answer])]
    .map((line) => line.replace(/^[-\s]+/, "").trim()).filter((line) => line.length > 18 && !/^(quy trinh kich hoat|thong tin san pham|huong dan kich hoat|huong dan su dung|thong tin goi|tinh nang chinh|dieu kien ap dung)$/.test(normalize(line))))];
}

function evidence(product: Product, question: string) {
  const text = normalize(question);
  if (/quyen loi|tinh nang|co gi|co nhung gi|lam duoc|dung lam gi|giup duoc gi/.test(text)) {
    const section = (product.details || "").match(/(?:^|\n)Tính năng nổi bật\s*\n((?:[ \t]*-[^\n]+\n?)+)/i)?.[1];
    if (section) return section.trim().split("\n").slice(0, 5);
  }
  const patterns: RegExp[] = [];
  if (/\b(bao hanh|hoan tien|doi tra|loi|hong)\b/.test(text)) patterns.push(/bao hanh|hoan tien|doi tai khoan|khong bao hanh/);
  if (/kich hoat|nhan hang|giao hang|mat khau|email|gmail|2fa|cach dung|huong dan|mua|thanh toan/.test(text)) patterns.push(/email|gmail|mat khau|2fa|kich hoat|giao hang|loi moi|dang nhap|ma don hang|hoan tat|thanh toan/);
  if (/thiet bi|dien thoai|tv|may tinh|cung luc/.test(text)) patterns.push(/thiet bi|dien thoai|tv|may tinh|luong xem/);
  if (/\b(dieu kien|da tung|the thanh toan|co the|tai khoan cu|gia dinh|family|team|rieng|chung)\b/.test(text)) patterns.push(/dieu kien|chua tung|da tung|it nhat|the thanh toan|nhom|team|workspace|cookie|khong chia se/);
  if (/codex|9router|api|vps|server|ky thuat/.test(text)) patterns.push(/codex|9router|api|vps|ky thuat|may chu|cau hinh/);
  if (/quyen loi|tinh nang|co gi|lam duoc|dung duoc|ho tro/.test(text)) patterns.push(/quyen loi|ho tro|bao gom|su dung|tinh nang|khong quang cao|ngoai tuyen|trong nen/);
  if (/mat khau/.test(text)) patterns.push(/mat khau/);
  if (/nhan link|mat bao lau|bao lau.*nhan|giao.*bao lau/.test(text)) patterns.push(/thoi gian xu ly|du kien|sau khi nhan/);
  if (!patterns.length) return [];
  if (/\bmat khau\b/.test(text)) return productLines(product).filter((line) => /\bmat khau\b/.test(normalize(line))).slice(0, 2);
  return productLines(product).map((line, index) => ({line, index, score: patterns.reduce((score, pattern) => score + (pattern.test(normalize(line)) ? 1 : 0), 0)}))
    .filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 4).map((item) => item.line);
}

function caveat(product: Product) {
  return productCaution(product);
}

function publicRecommendation(product: Product, reason: string, index = 0) {
  return {productId: product.id, name: product.name, price: product.price, duration: product.duration, warranty: product.warranty,
    availability: product.availability === "out_of_stock" || product.stock === 0 ? "Hết hàng" : product.availability === "low_stock" ? "Sắp hết" : "Còn hàng",
    score: Number((0.95 - index * 0.08).toFixed(2)), reason, recommendationType: "primary" as "primary" | "base" | "upgrade",
    comparison: {priceDifference: 0, addedBenefits: [] as string[]}};
}

function eligibilityProblem(product: Product, question: string) {
  const text = normalize(question);
  const facts = normalize(`${product.description} ${product.details} ${product.policy}`);
  if (categoryOf(product) === "linkedin" && /chua tung/.test(facts) && /(?<!chua )\b(da tung|tung dung|da dung)\b.*premium/.test(text)) return "Gói này yêu cầu tài khoản chưa từng dùng LinkedIn Premium, nên không phù hợp với tài khoản bạn vừa mô tả.";
  const age = text.match(/(?:tao|lap|dang ky)\s*(?:duoc|tu)?\s*(\d+)\s*(ngay|tuan)/);
  if (categoryOf(product) === "linkedin" && /it nhat 1 thang/.test(facts) && age && Number(age[1]) * (age[2] === "tuan" ? 7 : 1) < 30) return "Gói LinkedIn này yêu cầu tài khoản đã tạo ít nhất 1 tháng. Tài khoản của bạn còn quá mới nên chưa phù hợp.";
  if (categoryOf(product) === "youtube" && /khong nhan tai khoan/.test(facts) && /(?:da|tung|dang).*fix 12|loi xac minh ho gia dinh/.test(text)) return "Gói này không nhận tài khoản từng dùng gói fix 12 tháng hoặc đang gặp lỗi xác minh hộ gia đình như bạn mô tả.";
  if (/khong (?:co|muon dung|muon them) the/.test(text) && /them the thanh toan/.test(facts)) return "Gói này yêu cầu thêm thẻ thanh toán khi kích hoạt, nên chưa phù hợp nếu bạn không muốn dùng thẻ.";
  const devices = text.match(/\b(\d+)\s*(?:thiet bi|may)\b/);
  const limit = facts.match(/toi da (\d+) thiet bi/);
  if (devices && limit && Number(devices[1]) > Number(limit[1])) return `Bạn cần ${devices[1]} thiết bị, còn gói này chỉ ghi hỗ trợ tối đa ${limit[1]} thiết bị. Mình chưa thể đề xuất gói này cho nhu cầu đó.`;
  if (/\b(khong biet (?:code|ky thuat)|khong co vps|khong biet trien khai)\b/.test(text) && /nguoi mua tu cau hinh|can kien thuc ky thuat/.test(facts)) return "Đây là mã nguồn cần tự cấu hình và triển khai máy chủ. Với điều kiện bạn vừa nói, mình chưa khuyên mua trước khi có người hỗ trợ kỹ thuật.";
  if (/\b(tai khoan rieng|khong dung chung|khong (?:muon )?(?:vao|tham gia) (?:team|nhom))\b/.test(text) && /cookie|them email vao|tham gia nhom|hinh thuc team|hinh thuc family/.test(facts)) return "Gói hiện tại dùng hình thức nhóm/workspace hoặc link đăng nhập được mô tả trong catalog; chưa đáp ứng yêu cầu tài khoản riêng của bạn.";
  return null;
}

export function advise(input: ChatRequest, products: Product[], settings: AdvisorSettings = DEFAULT_ADVISOR_SETTINGS,
  economics: Record<string, ProductEconomics | undefined> = {}, hint: AdvisorHint = {}) {
  if (input.productId && !products.some((p) => p.id === input.productId)) throw Object.assign(new Error("PRODUCT_NOT_FOUND"), {status: 404});
  const catalog = products.filter((p) => categoryOf(p) !== "demo");
  const context = conversationContext(input, catalog, hint);
  const text = normalize(input.question);
  const previousAnswer = context.history.at(-1)?.role === "assistant" ? context.history.at(-1)!.content : "";
  const offerReply = budgetOfferReply(input.question, previousAnswer, catalog);
  const warrantyChoice = choosesWarranty(input.question, previousAnswer);
  const intent = {purpose: context.purpose, budgetMax: context.budgetMax, durationMonths: context.durationMonths};
  const reply = (answer: string, recommendations: ReturnType<typeof publicRecommendation>[] = [], question = "", advicePlan?: AdvicePlan) => ({success: true, answer, intent, recommendations, needsClarification: Boolean(question), clarifyingQuestion: question, ...(advicePlan ? {advicePlan} : {})});
  if (/\b(?:ggpay|gg pay)\b/.test(text)) {
    const matches = catalog.filter((p) => /ggpay/i.test(p.id));
    const related = matches.length === 1 ? ` Trong shop, chữ này nằm trong mã của ${matches[0].name}.` : "";
    return reply(`Bạn đang hỏi chữ GGPay nhé.${related} Dữ liệu shop chưa giải thích chữ viết tắt này, nên mình chưa thể khẳng định nó có nghĩa gì hay suy ra quyền lợi từ tên đó. Nếu đây là điểm quyết định mua, cần shop xác nhận trước.`);
  }
  if (/\b(ban (?:co )?ngu|tra loi (?:nhu may|lap lai|qua tho)|khong hieu y|tu van chan)\b/.test(text)) {
    return reply("Xin lỗi bạn, mình đã trả lời chưa đúng ý và lặp quá nhiều thông tin. Mình sẽ tập trung vào đúng điểm bạn cần làm rõ, không gửi lại cả danh sách gói.");
  }
  if (/\b(ban la ai|ban (?:la|co phai) ai hay|tra loi san|bot hay|nguoi hay)\b/.test(text)) {
    return reply("Mình là trợ lý tự động của shop, dùng AI để tư vấn dựa trên dữ liệu sản phẩm và cuộc trò chuyện. Giá, bảo hành và điều kiện lấy từ thông tin shop; điều nào chưa xác nhận thì mình sẽ nói rõ. Mình không phải nhân viên đang chat trực tiếp.");
  }
  if (monthlyBudget(input.question)) return reply(`Mình hiểu mức chi của bạn là ${money(parseBudget(input.question)!)} mỗi tháng. Giá trên shop là tổng tiền cho cả gói, chưa có thông tin trả góp theo tháng. Bạn muốn giới hạn số tiền trả ngay hay chấp nhận trả trước cho gói dài hạn?`, [], "Bạn muốn giới hạn tiền trả ngay hay chấp nhận trả trước cho gói dài hạn?");
  if (purchaseSupport(input.question) || (/hỗ trợ đơn đã mua/.test(previousAnswer) && /\b(van loi|van khong|chua duoc|ma don|gui o dau|lien he|ho tro)\b/.test(text))) {
    const matches = catalog.filter((p) => context.current.categories.includes(categoryOf(p) as Category));
    const product = mentionedProducts(input.question, catalog)[0] || context.productContext || (context.referenced.length === 1 ? context.referenced[0] : undefined) || (matches.length === 1 ? matches[0] : undefined);
    const policy = product ? ` Với ${product.name}: ${warrantyTerms(product) || product.warranty || "shop chưa ghi rõ chính sách bảo hành"}.` : "";
    return reply(`Mình chuyển sang hỗ trợ đơn đã mua nhé.${policy} Bạn mở trang tra cứu đơn hoặc liên hệ kênh hỗ trợ trên trang sản phẩm, cung cấp mã đơn và mô tả lỗi. Mình chưa truy cập được đơn của bạn để xác nhận thanh toán hay tự đổi tài khoản; đừng gửi mật khẩu hoặc mã 2FA vào chat.`);
  }
  if (asksUpgradeValue(input.question) && context.referenced.length > 1) {
    const choices = context.referenced.filter((p) => context.categories.includes(categoryOf(p) as Category)
      && !context.excludedCategories.includes(categoryOf(p) as Category) && available(p, settings)
      && fitsDuration(p.duration, context.durationMonths) && !eligibilityProblem(p, context.constraints)).toSorted((a, b) => a.price - b.price);
    const base = choices[0];
    const upgrade = base && choices.find((p) => upgradeValue(base, p));
    if (base && upgrade) {
      const value = upgradeValue(base, upgrade)!;
      let answer = `${base.name}: ${money(base.price)}. ${upgrade.name}: ${money(upgrade.price)}. ${value.explanation} ${value.tradeoff}\n${upgrade.policy || "Shop chưa ghi rõ điều kiện bảo hành chi tiết."}`;
      if (context.budgetMax !== null && upgrade.price > context.budgetMax) answer += `\nGói nâng cấp vẫn vượt ngân sách ${money(upgrade.price - context.budgetMax)}; hỏi về lợi ích chưa có nghĩa bạn đồng ý tăng mức chi.`;
      return reply(answer, choices.filter((p) => (context.budgetMax === null || p.price <= context.budgetMax)
        && (context.minimumWarranty === null || warrantyMonths(p) >= context.minimumWarranty)).slice(0, settings.maxRecommendations).map((p, i) => publicRecommendation(p, p.warranty || p.description, i)));
    }
  }
  if (/\b(de (?:minh|toi) (?:suy nghi|can nhac)|chua quyet|chua mua|hoi sau|xem them da)\b/.test(text)) return reply("Bạn cứ cân nhắc nhé. Khi muốn xem tiếp, mình có thể so lại giá và điều kiện theo nhu cầu bạn đã nói.");
  if (/^(xin chao|chao|hello|hi|alo|hey)( ban| shop| ad)?$/.test(text)) return reply("Chào bạn! Bạn đang muốn tìm công cụ để làm việc gì, hay đã có gói nào muốn hỏi rồi?", [], "Bạn đang muốn tìm công cụ để làm việc gì?");
  if (/^(cam on|thanks|thank you|ok|oke|okay|duoc roi|cam on ban)( nhe| nha| shop)?$/.test(text) && !offerReply && !/xem thời hạn khác|thấp nhất trong nhóm này/.test(previousAnswer)) return reply("Không có gì nhé. Khi cần xem thêm giá, cách kích hoạt hay điều kiện của gói, bạn cứ hỏi mình.");
  if (/\b(ban la ai|ten ban la gi|ban ten gi)\b/.test(text)) return reply("Mình là trợ lý tư vấn của Shop Premium. Mình giúp bạn chọn gói theo việc cần làm và giải thích giá, cách dùng, bảo hành từ thông tin shop đang niêm yết.");

  const mentionedBrand = text.match(unknownBrands)?.[0];
  const unknown = mentionedBrand && !catalog.some((product) => normalize(`${product.name} ${product.category}`).split(" ").includes(mentionedBrand)) ? mentionedBrand : undefined;
  if (/\b(may pha ca phe|laptop|dien thoai iphone|quan ao|nau an|thoi tiet|bong da|ke chuyen|lam tho)\b/.test(text)) return reply("Câu này nằm ngoài các sản phẩm số shop đang bán. Mình có thể giúp bạn chọn gói phần mềm, giải trí hoặc giải thích điều kiện của sản phẩm trên web.");
  // An absent brand is not an invitation to silently substitute another one.
  if (unknown && !context.current.explicit.length && !(context.categories.length && /\b(dung voi|co dung|ho tro|bao hanh)\b/.test(text))) {
    return reply(`Mình chưa thấy ${unknown} trong danh sách sản phẩm của shop. Bạn cần đúng sản phẩm này hay muốn tìm lựa chọn khác cho cùng công việc?`, [], "Bạn cần đúng sản phẩm này hay muốn tìm lựa chọn khác cho cùng công việc?");
  }
  if (!context.current.categories.length && !hint.categories?.length && !hint.priority && context.categories.length && !context.productContext
    && !context.profile.objection && !selectionFromReply(input.question, context.referenced) && !offerReply && !warrantyRequest(input.question).searching
    && !(/^(?:con )?(?:goi nao )?(?:dai hon|lau hon)(?: nua)?(?: khong| k)?$/.test(text) && /bảo hành/i.test(previousAnswer))
    && parseBudget(input.question) === null && requestedDuration(input.question) === null
    && !detailPattern.test(text) && !comparisonPattern.test(text)
    && !/\b(goi (?:do|nay|dau|thu)|cai (?:do|nay)|no|tai sao|vi sao|re hon|re nhat|dat qua|mac qua|tiet kiem|chot|lay goi|uu tien|dung thu|ngan han|lau dai|dai han|khong muon|khong thich|ngan sach|thoi han|nang goi|nang cap|dang tien|loi hon|dung hang ngay|dung moi ngay|on dinh|an tam|yen tam|khong can nang|giu goi|so loi|co on khong|uy tin|ngai kich hoat)\b/.test(text)
    && !/^(duoc|dong y|ok|oke|co|vay cung duoc)( nhe| nha)?$/.test(text)) {
    return reply("Mình chưa rõ bạn muốn hỏi tiếp về gói vừa xem hay chuyển sang nhu cầu khác. Bạn nói thêm việc muốn làm hoặc điểm cần giải thích nhé?", [], "Bạn muốn hỏi tiếp về gói vừa xem hay chuyển sang nhu cầu khác?");
  }
  const comparing = comparisonPattern.test(text) && (context.categories.length > 0 || context.referenced.length > 0);
  if (comparing && /\b(?:hai|2) goi (?:do|nay)\b/.test(text) && context.referenced.length > 2 && !context.current.explicit.length) {
    const question = "Bạn muốn so sánh hai gói nào trong các gói vừa xem?";
    return reply(`${question}\n${context.referenced.map((product) => `- ${product.name}: ${money(product.price)}.`).join("\n")}`, [], question);
  }
  const profile = context.profile;
  const knownPurpose = specificPurpose(context.constraints);
  const exact = mentionedProducts(input.question, catalog);
  let focus = exact.length === 1 ? exact[0] : undefined;
  const selectedReply = selectionFromReply(input.question, context.referenced);
  if (selectedReply) focus = selectedReply;
  if (!focus && context.productContext && (!context.current.categories.length || context.current.categories.includes(categoryOf(context.productContext) as Category))) focus = context.productContext;
  if (!focus && !context.current.explicit.length && /\b(goi (?:do|nay|dau|thu)|cai (?:do|nay)|no|tai sao|vi sao|re hon|dat qua|chot|lay goi|bao hanh|kich hoat)\b/.test(text)) {
    const index = /\b(thu hai|thu 2)\b/.test(text) ? 1 : /\b(thu ba|thu 3)\b/.test(text) ? 2 : 0;
    focus = context.referenced[index];
  }
  if (/\b(goi re(?! hon)|goi co ban)\b/.test(text) && context.referenced.length) focus = context.referenced.toSorted((a, b) => a.price - b.price)[0];
  let categoryCatalog = catalog.filter((p) => context.categories.includes(categoryOf(p)) && !context.excludedCategories.includes(categoryOf(p)));
  if (context.namedProductIds.length) categoryCatalog = categoryCatalog.filter((product) => context.namedProductIds.includes(product.id));
  // Keep an explicitly requested plan across follow-ups, including when new
  // products from the same brand have since been published.
  if (context.categories.length === 1 && context.categories[0] === "chatgpt") {
    const planTurn = context.activeTurns.findLast((turn) => /\bchat\s*gpt\b.*\b(?:plus|business)\b/.test(normalize(turn)));
    const variant = planTurn && normalize(planTurn).match(/\b(plus|business)\b/g);
    if (variant && new Set(variant).size === 1) categoryCatalog = categoryCatalog.filter((product) => normalize(product.name).includes(variant[0]));
  }
  if (focus && !categoryCatalog.some((product) => product.id === focus!.id)) focus = undefined;
  const budgetMention = parseBudget(input.question);
  const packagePrice = /\b(goi|ban|loai)\s*\d/.test(text) && budgetMention !== null ? categoryCatalog.filter((p) => p.price === budgetMention) : [];
  if (!focus && packagePrice.length === 1) focus = packagePrice[0];
  const warranty = text.match(/bao hanh (\d+) ngay/);
  if (!focus && warranty) focus = categoryCatalog.find((p) => normalize(p.warranty || "").includes(`bao hanh ${warranty[1]} ngay`));
  if (!focus && categoryCatalog.length === 1) focus = categoryCatalog[0];
  const currentDuration = requestedDuration(input.question);
  if (!focus && context.current.explicit.length && currentDuration !== null) {
    const periodMatches = categoryCatalog.filter((p) => fitsDuration(p.duration, currentDuration));
    if (periodMatches.length === 1) focus = periodMatches[0];
  }

  if (!context.categories.length && !focus) {
    if (/\b(giai tri|entertainment)\b/.test(text)) return reply("Bạn chủ yếu muốn xem phim, xem YouTube hay nghe nhạc? Mỗi nhu cầu sẽ hợp với một nhóm gói khác nhau.", [], "Bạn chủ yếu muốn xem phim, xem YouTube hay nghe nhạc?");
    if (budgetMention !== null || /^(tu van|can tu van|minh can tu van|shop co gi|co gi|giup minh|minh la sinh vien|mua goi nao)/.test(text)) return reply(`${budgetMention !== null ? `Mình ghi nhận mức ${money(budgetMention)}. ` : ""}Bạn muốn dùng để làm việc gì: viết nội dung, thiết kế, dựng video hay giải trí?`, [], "Bạn muốn dùng để làm việc gì?");
    return reply("Mình chưa xác định được sản phẩm phù hợp từ câu này. Bạn nói thêm việc muốn làm hoặc tên ứng dụng đang quan tâm nhé?", [], "Bạn muốn làm việc gì hoặc đang quan tâm ứng dụng nào?");
  }
  if (unknown && context.current.explicit.length && comparing) return reply(`Shop chưa có ${unknown}, nên mình chưa thể so sánh giá và quyền lợi của hai bên từ catalog. Bạn muốn mình giải thích các gói ${context.current.explicit.join(", ")} đang có không?`, [], "Bạn muốn xem các gói đang có của shop không?");
  if (/\b(lap trinh|coding|viet code|debug)\b/.test(text) && !context.current.explicit.length) {
    return reply("Bạn muốn trợ lý để trao đổi về code, hay cần tích hợp IDE/API và chạy công cụ như Codex? Shop có các gói AI, nhưng thông tin từng gói chưa bảo đảm các cách dùng này; một số gói ChatGPT còn loại trừ bảo hành Codex/9Router. Mình cần rõ cách dùng trước khi khuyên mua.", [], "Bạn muốn trao đổi về code hay cần tích hợp IDE/API?");
  }

  const cheaper = /\b(re hon|re nhat|tiet kiem|dat qua|mac qua|bot tien)\b/.test(text);
  if (cheaper && context.referenced.length && !context.current.explicit.length) focus = context.referenced.toSorted((a, b) => b.price - a.price)[0];
  const longerWarranty = warrantyChoice || warrantyRequest(input.question).searching || Boolean(offerReply)
    || (/^(?:con )?(?:goi nao )?(?:dai hon|lau hon)(?: nua)?(?: khong| k)?$/.test(text) && /bảo hành/i.test(previousAnswer));
  const preferenceReply = longerWarranty || /\bbao hanh (?:ca thang|tron goi|full)\b/.test(text) || /^(bao hanh|bao hanh tot|an tam|tiet kiem|dung thu|dung lau dai)( nhe| thoi)?$/.test(text);
  const factQuestion = (detailPattern.test(text) || (focus && /\bco\b.*\bkhong\b/.test(text))) && !preferenceReply && !comparing && !cheaper && !profile.objection && !/\b(tu van|tim goi|can cong cu|de xuat|uu tien|can bao hanh|muon bao hanh|nang goi|nang cap|dang tien|loi hon|co (?:app|goi|cong cu) nao)\b/.test(text);
  const sharedProblems = categoryCatalog.map((p) => eligibilityProblem(p, context.constraints));
  if (sharedProblems.length && sharedProblems.every(Boolean)) return reply(sharedProblems[0]!);
  if (factQuestion && !focus && categoryCatalog.length > 1 && !/\b(gia|bao nhieu|ton kho|con hang|het hang)\b/.test(text)) {
    const options = categoryCatalog.slice().sort((a, b) => a.price - b.price).slice(0, 3);
    const question = `Bạn đang hỏi ${options.map((p) => `${p.name} (${money(p.price)})`).join(" hay ")}?`;
    return reply(`Các gói này có thời hạn hoặc điều kiện khác nhau. ${question}`, [], question);
  }
  if (focus && !comparing && (factQuestion || /\b(tai sao|vi sao|chot|lay goi|mua the nao)\b/.test(text))) {
    const problem = eligibilityProblem(focus, context.constraints);
    const lines = evidence(focus, input.question);
    let answer: string;
    if (problem) answer = `${problem} ${focus.policy || caveat(focus)}`;
    else if (/\b(tai sao|vi sao)\b/.test(text)) answer = `${focus.name} thuộc nhóm ${focus.category}, phù hợp với hướng ${context.purpose || "bạn đang tìm"}. ${focus.description} Giá ${money(focus.price)}, thời hạn ${focus.duration || "chưa niêm yết"}; ${focus.warranty || "catalog chưa ghi rõ bảo hành"}. ${caveat(focus)}`;
    else if (/\b(chot|lay goi|mua the nao)\b/.test(text)) answer = `${focus.name} có giá ${money(focus.price)}, thời hạn ${focus.duration || "chưa niêm yết"}; ${focus.warranty || "chưa có thông tin bảo hành"}. ${caveat(focus)} Bạn có thể mở thẻ sản phẩm để kiểm tra và đặt hàng; mình chưa tạo đơn hay thanh toán cho bạn.`;
    else if (/\b(gia(?! dinh)|bao nhieu tien)\b/.test(text)) answer = `${focus.name} đang niêm yết ${money(focus.price)} cho ${focus.duration || "gói hiện tại"}. ${focus.warranty || "Catalog chưa ghi rõ bảo hành."}`;
    else if (/\b(ton kho|con hang|het hang)\b/.test(text)) answer = `${focus.name}: ${focus.stockKnown !== false && Number.isFinite(focus.stock) ? `hiện còn ${focus.stock} trong kho` : "shop chưa xác nhận số lượng tồn kho"}.`;
    else if (/\b(thoi han|dung bao lau)\b/.test(text) && !/bao hanh/.test(text)) answer = `${focus.name} có thời hạn ${focus.duration || "chưa được niêm yết"}. Thông tin bảo hành riêng: ${focus.warranty || "chưa được niêm yết"}.`;
    else if (/\bbao hanh\b/.test(text)) answer = `${focus.name}: bảo hành ${focus.warranty?.replace(/^bảo hành\s*/i, "") || "chưa được shop ghi rõ"}. ${warrantyTerms(focus) || "Shop chưa công bố chi tiết phạm vi bảo hành; bạn nên xác nhận trước khi mua."} Thời hạn sử dụng riêng là ${focus.duration || "chưa niêm yết"}.`;
    else if ((/\bapi\b/.test(text) && !productLines(focus).some((line) => /\bapi\b/.test(normalize(line)))) || (/\d+ nguoi|bao nhieu nguoi/.test(text) && !productLines(focus).some((line) => /\d+ (nguoi|thanh vien)/.test(normalize(line))))) answer = `Catalog của ${focus.name} chưa xác nhận chi tiết bạn hỏi. Mình chưa thể cam kết API hoặc số người dùng đồng thời nếu gói không ghi rõ. ${focus.description}`;
    else if (lines.length) answer = `${focus.name}: ${lines.join("\n")}`;
    else answer = `Thông tin hiện có về ${focus.name} chưa xác nhận chi tiết bạn hỏi. ${focus.description} Mình chưa thể cam kết thêm; bạn nên kiểm tra với shop trước khi mua.`;
    const sellable = available(focus, settings) && fitsDuration(focus.duration, context.durationMonths) && (context.budgetMax === null || focus.price <= context.budgetMax)
      && (context.minimumWarranty === null || warrantyMonths(focus) >= context.minimumWarranty);
    if (!available(focus, settings)) answer += " Gói này hiện chưa đủ điều kiện tồn kho để mình đề xuất đặt mua.";
    return reply(answer, !problem && sellable ? [publicRecommendation(focus, focus.description)] : []);
  }

  let candidates = categoryCatalog;
  if (comparing && !context.current.explicit.length && context.referenced.length >= 2) candidates = candidates.filter((p) => context.referenced.some((previous) => previous.id === p.id));
  if (focus && (exact.length === 1 || selectedReply) && !comparing && !cheaper && !longerWarranty) candidates = [focus];
  const problems = candidates.map((p) => eligibilityProblem(p, context.constraints)).filter(Boolean);
  candidates = candidates.filter((p) => !eligibilityProblem(p, context.constraints));
  if (!candidates.length && problems.length) return reply(problems[0]!);
  const stocked = candidates.filter((p) => available(p, settings));
  const durationMatches = stocked.filter((p) => fitsDuration(p.duration, context.durationMonths));
  const warrantyMatches = durationMatches.filter((p) => context.minimumWarranty === null || warrantyMonths(p) >= context.minimumWarranty);
  if (durationMatches.length && !warrantyMatches.length) return reply("Shop hiện chưa có gói còn hàng đáp ứng thời gian bảo hành tối thiểu bạn yêu cầu. Mình chưa đề xuất gói bảo hành ngắn hơn; bạn có muốn xem và so sánh phạm vi bảo hành đang có không?", [], "Bạn có muốn xem phạm vi bảo hành đang có không?");
  let eligible = warrantyMatches.filter((p) => context.budgetMax === null || p.price <= context.budgetMax);
  if (/\b(re hon|dat qua|mac qua)\b/.test(text) && focus) eligible = eligible.filter((p) => p.price < focus.price);
  if (!eligible.length) {
    if (!stocked.length) return reply("Các gói đúng nhu cầu này hiện hết hàng hoặc chưa xác nhận đủ tồn kho. Mình chưa có gói để đề xuất mua và chưa có lịch bổ sung hàng.");
    if (!durationMatches.length) {
      const durations = [...new Set(stocked.map((p) => p.duration).filter(Boolean))].join(", ");
      const question = `Bạn có muốn xem thời hạn khác (${durations}) không?`;
      return reply(`Shop chưa có gói đúng thời hạn ${context.durationMonths} tháng bạn cần; hiện có ${durations}. ${question}`, [], question);
    }
    if (cheaper && focus) return reply(`Mình chưa thấy gói rẻ hơn ${money(focus.price)} mà vẫn giữ đúng nhu cầu và thời hạn của bạn. Bạn muốn cân nhắc thời hạn khác không?`, [], "Bạn muốn cân nhắc thời hạn khác không?");
    const minimum = Math.min(...warrantyMatches.map((p) => p.price));
    const question = "Bạn muốn giữ ngân sách và đổi điều kiện, hay cân nhắc mức giá này?";
    return reply(`Với mức ${money(context.budgetMax || 0)}, hiện chưa có gói đúng nhu cầu và thời hạn. Gói còn hàng thấp nhất trong nhóm này là ${money(minimum)}${context.budgetMax !== null ? `, chênh ${money(minimum - context.budgetMax)}` : ""}. ${question}`, [], question);
  }
  if (longerWarranty) {
    const rankedByWarranty = eligible.toSorted((a, b) => warrantyMonths(b) - warrantyMonths(a) || a.price - b.price);
    const best = rankedByWarranty[0];
    const previous = context.referenced[0];
    const improved = previous ? warrantyMonths(best) > warrantyMonths(previous) : false;
    let answer = `${improved ? "Có" : "Trong ngân sách hiện tại"}, ${best.name} có ${best.warranty?.toLocaleLowerCase("vi") || "thông tin bảo hành chưa rõ"}, giá ${money(best.price)}${context.budgetMax !== null ? `, vẫn nằm trong mức ${money(context.budgetMax)}` : ""}.`;
    if (previous && previous.id !== best.id) answer += ` Gói vừa xem là ${previous.warranty?.toLocaleLowerCase("vi") || "chưa ghi rõ bảo hành"}; đây là hai phạm vi hỗ trợ khác nhau.`;
    if (caveat(best)) answer += `\n${caveat(best)}`;
    const next = !profile.declinedUpgrade && settings.allowUpsell ? warrantyMatches.filter((p) => context.budgetMax !== null && p.price > context.budgetMax && warrantyMonths(p) > warrantyMonths(best))
      .sort((a, b) => a.price - b.price)[0]
      : undefined;
    let question = "";
    if (next && context.budgetMax !== null) {
      answer += `\nNếu muốn bảo hành dài hơn nữa, ${next.name}: ${next.warranty || "chưa ghi rõ bảo hành"}, thời hạn sử dụng ${next.duration || "chưa niêm yết"}, giá ${money(next.price)}, vượt ngân sách ${money(next.price - context.budgetMax)}; so với gói ${money(best.price)} thì cần thêm ${money(next.price - best.price)}. Phần chênh mua phạm vi hỗ trợ đã niêm yết, không có căn cứ nói AI mạnh hơn. Mình chưa đưa gói này vào đề xuất mua.`;
      question = `Bạn muốn nâng ngân sách lên ${money(next.price)} hay giữ mức hiện tại?`;
      answer += `\n${question}`;
    }
    else if (!improved) answer += " Mình chưa thấy gói còn hàng nào bảo hành dài hơn mà vẫn đáp ứng đủ điều kiện của bạn.";
    const recommendations = [publicRecommendation(best, `Ưu tiên ${best.warranty?.toLocaleLowerCase("vi") || "phạm vi bảo hành công bố"} trong ngân sách của bạn.`)];
    const base = eligible.filter((p) => categoryOf(p) === categoryOf(best) && upgradeValue(p, best)).toSorted((a, b) => a.price - b.price)[0];
    if (base && settings.maxRecommendations > 1 && !profile.declinedUpgrade) {
      const value = upgradeValue(base, best)!;
      answer += `\n${base.name}: ${money(base.price)}, ${base.warranty || "chưa ghi rõ bảo hành"}. ${value.explanation}`;
      recommendations[0].recommendationType = "upgrade";
      recommendations[0].comparison = {priceDifference: value.difference, addedBenefits: value.addedBenefits};
      recommendations.push({...publicRecommendation(base, "Giữ lựa chọn chi ít hơn để bạn so sánh.", 1), recommendationType: "base"});
    }
    return reply(answer, recommendations, question);
  }
  const flexibleBase = context.durationMonths === null && profile.priority === "long_term" && settings.allowUpsell && !profile.declinedUpgrade
    ? eligible.toSorted((a, b) => a.price - b.price)[0] : undefined;
  if (context.durationMonths === null && (profile.priority === "trial" || profile.priority === "long_term")) {
    const periods = eligible.map((p) => durationRange(p.duration || "")?.[1]).filter((period): period is number => period !== undefined);
    if (periods.length) {
      const target = profile.priority === "long_term" ? Math.max(...periods) : Math.min(...periods);
      eligible = eligible.filter((p) => durationRange(p.duration || "")?.[1] === target);
    }
  }
  if (context.categories.length > 1 && !comparing && !context.current.explicit.length && context.durationMonths === null && !knownPurpose) {
    if (context.budgetMax !== null) return reply(`Mình đã ghi nhận ngân sách ${money(context.budgetMax)}. Để chọn đúng giữa các nhóm AI, bạn muốn dùng chủ yếu cho học tập, viết nội dung hay công việc cụ thể nào?`, [], "Bạn muốn dùng AI chủ yếu cho việc gì?");
    return reply("Mình có thể tư vấn nhóm AI cho học tập, viết nội dung hoặc công việc. Bạn đang cần dùng chủ yếu cho việc gì? Sau đó mình sẽ lọc theo ngân sách của bạn.", [], "Bạn muốn dùng AI chủ yếu cho việc gì?");
  }
  if (context.categories.length > 1 && !comparing && !context.current.explicit.length && context.budgetMax === null && !context.flexibleBudget && context.durationMonths === null && knownPurpose) {
    const question = "Bạn dự kiến chi tối đa bao nhiêu cho cả gói?";
    return reply(`Mình ghi nhận bạn cần AI cho ${knownPurpose}. Bước tiếp theo là lọc theo mức chi để tránh đưa quá nhiều gói: bạn dự kiến chi tối đa bao nhiêu cho cả gói?`, [], question,
      {stage: "recommend", priority: profile.priority, atomic: true, facts: {primary: knownPurpose}, requiredFacts: ["primary"], question});
  }
  const listing = /\b(co nhung|cac goi|nhung goi|danh sach|gia bao nhieu|bao nhieu tien)\b/.test(text);
  const prioritizesWarranty = profile.priority === "reliability";
  const economical = cheaper || profile.priority === "saving" || profile.priority === "trial" || profile.declinedUpgrade;
  const minimumPrice = Math.min(...eligible.map((product) => product.price));
  const rankingCandidates = economical && !comparing && !listing ? eligible.filter((product) => product.price === minimumPrice) : eligible;
  const result = recommendFromCatalog(rankingCandidates, `${context.categories.join(" ")} ${context.purpose} ${context.constraints}`, economical ? {...settings, strategy: "customer_fit", stockPreference: "neutral", allowUpsell: false} : settings, economics,
    {trustedCandidates: true, includeAllCandidates: comparing || listing || context.categories.length > 1 || (profile.upgradeRequested && settings.allowUpsell && !profile.declinedUpgrade), budgetMax: context.budgetMax, durationMonths: context.durationMonths});
  let selected = result.recommendations;
  if (flexibleBase && settings.maxRecommendations > 1 && selected[0] && upgradeValue(flexibleBase, selected[0].product) && !selected.some((item) => item.product.id === flexibleBase.id)) {
    selected = [...selected.slice(0, settings.maxRecommendations - 1), {product: flexibleBase, score: 1, priceDifference: 0, addedBenefits: [], recommendationType: "base"}];
  }
  if (prioritizesWarranty && !cheaper) selected = selected.toSorted((a, b) => warrantyMonths(b.product) - warrantyMonths(a.product));
  if (prioritizesWarranty && !comparing && !listing && selected[0]) {
    // Apply the customer's priority before the display limit or profit ranking.
    const best = eligible.toSorted((a, b) => warrantyMonths(b) - warrantyMonths(a) || a.price - b.price)[0];
    const baseOption = eligible.filter((p) => upgradeValue(p, best)).toSorted((a, b) => a.price - b.price)[0];
    selected = [best, ...(baseOption ? [baseOption] : [])].slice(0, Math.min(2, settings.maxRecommendations))
      .map((product) => ({product, score: 1, priceDifference: 0, addedBenefits: [], recommendationType: "primary" as const}));
  }
  if (comparing && context.categories.length > 1) {
    // Preserve a representative of each requested family before filling spare slots.
    const representatives = context.categories.flatMap((category) => {
      const match = eligible.filter((p) => categoryOf(p) === category).sort((a, b) => a.price - b.price)[0];
      return match ? [{product: match, score: 1, priceDifference: 0, addedBenefits: [], recommendationType: "primary" as const}] : [];
    });
    selected = representatives.slice(0, settings.maxRecommendations);
  }
  const cheapest = selected.toSorted((a, b) => a.product.price - b.product.price)[0];
  if (!cheapest) return reply("Mình chưa tìm được gói phù hợp với các điều kiện hiện tại.");
  if (profile.upgradeRequested && !economical && !comparing) {
    const upgrade = selected.filter((item) => upgradeValue(cheapest.product, item.product)).at(-1);
    if (upgrade) selected = [upgrade, cheapest];
  } else if (!comparing && !listing && profile.priority === "balanced") {
    const first = selected[0];
    selected = [first, ...(first !== cheapest ? [cheapest] : selected.slice(1))].slice(0, Math.min(2, settings.maxRecommendations));
  }
  // An upgrade must have a concrete public benefit over the displayed base.
  const base = selected.toSorted((a, b) => a.product.price - b.product.price)[0].product;
  const primary = selected[0].product;
  const recommendations = selected.map((item, index) => {
    const value = upgradeValue(base, item.product);
    return {...publicRecommendation(item.product, buyingReason(item.product, profile), index),
      recommendationType: value && !profile.declinedUpgrade ? "upgrade" as const : index === 0 ? "primary" as const : "base" as const,
      comparison: {priceDifference: value?.difference || 0, addedBenefits: value?.addedBenefits || []}};
  });
  const facts: Record<string, string> = {};
  const continuing = context.referenced.some((p) => p.id === primary.id) && !context.current.categories.length;
  facts.primary = `${primary.name}: ${money(primary.price)} cho ${primary.duration || "thời hạn chưa niêm yết"}.${normalize(primary.name).includes(normalize(primary.warranty || "")) && primary.warranty ? "" : ` Bảo hành: ${primary.warranty?.replace(/^bảo hành\s*/i, "") || "chưa công bố"}.`}`;
  facts.reason = selectedReply ? "Mình giữ đúng gói bạn vừa chọn. Bạn kiểm tra giá và điều kiện của gói trước khi đặt nhé." : buyingReason(primary, profile);
  if (profile.objection === "trust") facts.reason = "Mình hiểu vì sao bạn muốn kiểm tra kỹ trước khi mua. Mình không thể bảo đảm uy tín bằng lời hứa; điều có thể đối chiếu là cách giao hàng, điều kiện sử dụng và chính sách bảo hành đang niêm yết.";
  if (profile.objection === "setup") facts.reason = `Điểm cần kiểm tra trước khi mua là cách nhận và kích hoạt: ${primary.description}`;
  if (profile.declinedUpgrade) facts.reason = "Mình giữ lựa chọn cơ bản theo ý bạn, không đề xuất nâng thêm. Bạn chỉ cần kiểm tra điều kiện của gói trước khi đặt.";
  const former = context.referenced.find((p) => p.price > primary.price && categoryOf(p) === categoryOf(primary));
  if (cheaper && former) facts.downside = `Bạn giảm được ${money(former.price - primary.price)} tiền trả trước so với gói vừa xem, đổi lại là ${primary.warranty?.toLocaleLowerCase("vi") || "chưa ghi rõ bảo hành"}.`;
  if (!continuing && !profile.objection && ["canva", "netflix", "gemini", "tools"].includes(categoryOf(primary))) facts.delivery = primary.description;
  for (const [index, item] of selected.slice(1).entries()) {
    facts[`option${index}`] = `${item.product.name}: ${money(item.product.price)}.${comparing ? ` Thời hạn ${item.product.duration || "chưa niêm yết"}; ${item.product.warranty || "chưa ghi rõ bảo hành"}.` : ""}`;
    if (!sameProductFamily(primary, item.product)) facts[`difference${index}`] = item.product.description;
  }
  for (const item of selected) {
    const value = upgradeValue(base, item.product);
    if (!value) continue;
    facts.upgrade = `${value.explanation} ${value.tradeoff}`;
    recommendations.find((r) => r.productId === item.product.id)!.reason = value.explanation;
  }
  for (const [index, item] of selected.entries()) if (caveat(item.product)) facts[`condition${index}`] = `${selected.length > 1 ? `Điều kiện gói ${money(item.product.price)}: ` : ""}${caveat(item.product)}`;
  const missing = context.categories.filter((category) => !selected.some((item) => categoryOf(item.product) === category));
  if (comparing && missing.length) facts.unavailable = `Nhóm ${missing.join(", ")} chưa có gói đáp ứng đủ ngân sách, thời hạn và tồn kho nên mình không đưa vào đề xuất.`;
  const detailed = comparing || listing || /\b(chi tiet|phan tich ky|giai thich ky|day du)\b/.test(text);
  if (!profile.objection && !profile.declinedUpgrade && !selectedReply && profile.priority === "balanced") delete facts.reason;
  if (!detailed) {
    // Shorten the shared plan, so AI wording and timeout fallback keep the
    // same concise content without dropping any selected product's policy.
    if (!profile.objection && !profile.declinedUpgrade && !selectedReply) delete facts.reason;
    if (profile.priority === "trial") facts.reason = "Bạn đang dùng thử nên chưa cần mua dài hạn; mình ưu tiên mức trả trước thấp.";
    delete facts.delivery;
    for (const [index, item] of selected.slice(1).entries()) {
      if (sameProductFamily(primary, item.product)) delete facts[`difference${index}`];
      facts[`option${index}`] = `${item.product.name}: ${money(item.product.price)}, dùng ${item.product.duration || "thời hạn chưa niêm yết"}${item.product.warranty && !normalize(item.product.name).includes(normalize(item.product.warranty)) ? `; ${item.product.warranty.toLocaleLowerCase("vi")}` : ""}.`;
    }
    const value = selected.map((item) => upgradeValue(base, item.product)).find(Boolean);
    if (value) facts.upgrade = value.explanation;
    if (prioritizesWarranty) {
      facts.primary = `Với ưu tiên bảo hành của bạn, mình chọn ${facts.primary}`;
      if (facts.condition0) facts.condition0 += " Bảo hành không có nghĩa tài khoản sẽ không gặp lỗi.";
      else facts.caution = "Bảo hành không có nghĩa tài khoản sẽ không gặp lỗi.";
      for (const recommendation of recommendations.slice(1)) recommendation.reason = `Lựa chọn chi ít hơn: ${recommendation.warranty || "cần xác nhận bảo hành"}; không phải gói mình ưu tiên theo nhu cầu hiện tại của bạn.`;
    }
    const conditions = Object.keys(facts).filter((key) => /^condition\d+$/.test(key));
    if (conditions.length > 1) {
      facts.conditions = conditions.map((key) => facts[key]).join("\n");
      for (const key of conditions) delete facts[key];
    }
  }
  const question = comparing || listing ? "" : nextBuyingQuestion(selected.map((item) => item.product), profile, context.budgetMax, context.durationMonths);
  const advicePlan: AdvicePlan = {
    stage: cheaper ? "downsell" : comparing ? "compare" : facts.upgrade ? "upgrade" : "recommend",
    priority: profile.priority, facts,
    requiredFacts: Object.keys(facts).filter((key) => key !== "reason" && key !== "delivery"), question,
  };
  if (comparing && selected.length === 2 && !sameProductFamily(selected[0].product, selected[1].product)) {
    const comparison = compareProductPlans([selected[0].product, selected[1].product], profile.priority, context.history.filter((entry) => entry.role === "assistant").slice(-2).map((entry) => entry.content));
    // Keep notices about requested families that could not be offered.
    if (facts.unavailable) {
      comparison.plan.facts.unavailable = facts.unavailable;
      comparison.plan.requiredFacts.push("unavailable");
      comparison.answer += `\n\n${facts.unavailable}`;
    }
    return reply(comparison.answer, recommendations, "", comparison.plan);
  }
  // A follow-up comparison should explain the difference, not repeat the pitch.
  if (comparing && !context.current.explicit.length && context.referenced.length > 1 && selected.length > 1) {
    const ordered = selected.map((item) => item.product).toSorted((a, b) => a.price - b.price);
    const value = upgradeValue(ordered[0], ordered[1]);
    if (ordered.length === 2 && value?.kind === "warranty") {
      const briefFacts: Record<string, string> = {
        primary: `${ordered[0].name}: ${money(ordered[0].price)}, ${ordered[0].warranty?.toLocaleLowerCase("vi")}.`,
        option0: `${ordered[1].name}: ${money(ordered[1].price)}, ${ordered[1].warranty?.toLocaleLowerCase("vi")}.`,
        upgrade: `${value.explanation} Không có dữ kiện cho thấy AI mạnh hơn ở gói đắt hơn.`,
      };
      const shown = context.history.filter((entry) => entry.role === "assistant").slice(-2).map((entry) => entry.content).join("\n");
      // Keep exclusions until they have actually been shown in the conversation.
      ordered.forEach((product, index) => { if (product.policy && !shown.includes(product.policy)) briefFacts[`condition${index}`] = product.policy; });
      const briefPlan: AdvicePlan = {...advicePlan, facts: briefFacts, requiredFacts: Object.keys(briefFacts), question: ""};
      return reply(renderAdvicePlan(briefPlan), recommendations, "", briefPlan);
    }
  }
  return reply(renderAdvicePlan(advicePlan), recommendations, "", advicePlan);
}
