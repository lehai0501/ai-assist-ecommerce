import type {Payment} from "./types";

/** Return a browser-safe image source for either Core's base64 PNG or URL. */
export function paymentQrSource(payment: Payment | null | undefined): string | null {
  const base64 = String(payment?.qrBase64 || "").trim();
  if (base64) {
    if (/^data:image\//i.test(base64)) return base64;
    return `data:image/png;base64,${base64}`;
  }
  const url = String(payment?.qrUrl || "").trim();
  return url || null;
}
