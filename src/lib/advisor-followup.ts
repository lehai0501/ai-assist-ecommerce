import {normalize, parseBudget} from "./advisor-language";
import type {Product} from "./types";

export function budgetOfferReply(question: string, previousAnswer: string, products: Product[]) {
  const offer = previousAnswer.match(/Bạn (?:có )?muốn nâng ngân sách lên ([\d.]+đ)/);
  if (!offer) return null;
  const amount = parseBudget(offer[1]);
  // Only accept a concrete, catalog-backed offer from the immediately prior turn.
  if (amount === null || !products.some((p) => p.price === amount && previousAnswer.includes(p.name))) return null;
  const text = normalize(question);
  if (/^(?:duoc|dong y|ok|oke|okay|co|vay cung duoc|uh|u|nang len|tang len)(?: nhe| nha| ban)?$/.test(text)) return {accepted: true, amount};
  if (/^(?:khong|thoi|thoi khong|khong nhe|giu muc (?:cu|hien tai)|giu ngan sach(?: cu)?|khong tang(?: ngan sach)?|khong nang(?: ngan sach)?)(?: nhe| nha| thoi)?$/.test(text)) return {accepted: false, amount};
  return null;
}

export function warrantyRequest(question: string) {
  const text = normalize(question).replace(/\bbh\b/g, "bao hanh");
  const minimum = text.match(/bao hanh\s+(?:it nhat|toi thieu|tu)\s+(\d+)\s*(gio|ngay|thang|nam)/);
  const units: Record<string, number> = {gio: 1 / 720, ngay: 1 / 30, thang: 1, nam: 12};
  const minimumMonths = minimum ? Number(minimum[1]) * units[minimum[2]] : null;
  return {
    searching: minimumMonths !== null || /\b(?:bao hanh (?:dai hon|lau hon|tot hon|nhieu hon)|(?:goi|cai|loai|ban) nao.*(?:bao hanh|ho tro).*(?:dai|lau|tot|nhieu)|(?:goi|cai|loai) khac.*(?:bao hanh|ho tro)|ho tro (?:tot hon|nhieu hon)|yen tam hon)\b/.test(text),
    minimumMonths,
  };
}

export function choosesWarranty(question: string, previousAnswer = "") {
  const text = normalize(question).replace(/\bbh\b/g, "bao hanh");
  if (/\b(khong can|khong muon|bao lau|the nao|la sao|may ngay|may thang)\b/.test(text)) return false;
  return /^(?:(?:minh|toi) )?(?:can|muon|chon|uu tien) (?:co |phan |thoi gian )?bao hanh(?: (?:dai|lau|tot)(?: hon)?)?(?: nhe| nha| thoi)?$/.test(text)
    || (/\b(uu tien|chi it|tiet kiem)\b.*\bbao hanh\b/.test(normalize(previousAnswer))
      && /^(?:thoi gian )?bao hanh(?: (?:dai|lau|tot)(?: hon)?)?(?: nhe| nha)?$/.test(text));
}

export function asksUpgradeValue(question: string) {
  return /\b(?:them.*(?:duoc gi|de lam gi|co gi)|chenh.*(?:vi sao|tai sao|duoc gi)|(?:co )?dang.*(?:them|chenh)|ai.*manh hon|manh hon.*khong)\b/.test(normalize(question));
}

export function selectionFromReply(question: string, shown: Product[]) {
  const text = normalize(question);
  if (!shown.length || /\b(so sanh|khac nhau|khac gi|re hon)\b/.test(text)) return undefined;
  const ordinal = text.match(/\b(?:goi|cai|phuong an|lua chon)\s*(?:thu\s*)?(dau|mot|hai|ba|1|2|3)\b/);
  if (ordinal) {
    const position = ({dau: 0, mot: 0, hai: 1, ba: 2, "1": 0, "2": 1, "3": 2} as Record<string, number>)[ordinal[1]];
    // "Gói 1 tháng" describes a duration, not the first card.
    if (!/\b(?:thang|nam|ngay)\b/.test(text.slice((ordinal.index || 0) + ordinal[0].length))) return shown[position];
  }
  const price = parseBudget(question);
  if (/\b(?:lay|chon|chot|goi|ban|loai)\b/.test(text) && price !== null) {
    const matches = shown.filter((p) => p.price === price);
    if (matches.length === 1) return matches[0];
  }
  if (/\b(goi re|goi co ban|loai re)\b/.test(text)) return shown.toSorted((a, b) => a.price - b.price)[0];
  if (/\b(goi cao|goi tot hon|ban cao|goi bao hanh dai)\b/.test(text)) return shown.toSorted((a, b) => b.price - a.price)[0];
  return undefined;
}

export function isPriceReference(question: string) {
  const text = normalize(question);
  return /\b(goi|ban|loai|chon|lay)\s*\d/.test(text) && !/\b(ngan sach|toi da|duoi|chi co|khong qua|tong)\b/.test(text);
}

export function purchaseSupport(question: string) {
  const text = normalize(question);
  return /\b(da mua|mua roi|vua mua|don hang|da thanh toan)\b/.test(text)
    && /\b(loi|hong|(?:khong|chua) (?:vao|dang nhap|nhan)|bi vang|bi khoa|can ho tro)\b/.test(text);
}

export function monthlyBudget(question: string) {
  return /(?:\/\s*th[aá]ng|m[oỗ]i th[aá]ng|tr[aả] t[uừ]ng th[aá]ng)/iu.test(question)
    && /(?:ng[aâ]n s[aá]ch|chi t[oố]i [dđ]a|tr[aả] t[uừ]ng|m[oỗ]i th[aá]ng)/iu.test(question) && parseBudget(question) !== null;
}
