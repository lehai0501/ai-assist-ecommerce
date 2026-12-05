import type {Order} from "./types";

type PaymentError = Error & {status?: number};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const GIF_SIGNATURES = ["GIF87a", "GIF89a"];

function isRasterImageBase64(value: string) {
  const raw = value.replace(/\s+/g, "");
  const encoded = raw.replace(/^data:image\/(?:png|jpe?g|gif|webp);base64,/i, "");
  if (!encoded || (encoded === raw && /^data:/i.test(raw))) return false;
  try {
    if (!/^[A-Z0-9+/]*={0,2}$/i.test(encoded) || encoded.length % 4 === 1) return false;
    const decoded = atob(encoded);
    const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
    if (bytes.length < 12) return false;
    if (PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) return true;
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
    const header = String.fromCharCode(...bytes.slice(0, 6));
    if (GIF_SIGNATURES.includes(header)) return true;
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  } catch {
    return false;
  }
}

function hasUsableQrImage(base64: string, url: string) {
  if (base64) return isRasterImageBase64(base64);
  return /^https:\/\//i.test(url) || /^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(url);
}

export function paymentUnavailable(message = "PAYMENT_UNAVAILABLE"): PaymentError {
  const error = new Error(message) as PaymentError;
  error.status = 503;
  return error;
}

/**
 * Store orders must contain a real GPMpay bank QR from Core. Invalid payloads,
 * missing images and amount mismatches are rejected before the order is shown.
 */
export function assertLivePayment(order: Order) {
  if (order.status !== "pending_payment") return order;
  const payment = order.payment;
  const provider = String(payment?.provider || "").trim().toLowerCase();
  if (provider === "usdt") {
    const currency = String(payment?.currency || order.currency || "").trim().toUpperCase();
    const amount = Number(payment?.amount);
    const orderAmount = Number(order.amount);
    const memo = String(payment?.memo || payment?.transactionContent || "").trim();
    const channels = Array.isArray(payment?.channels) ? payment.channels : [];
    const hasBinance = channels.includes("binance") && Boolean(String(payment?.binancePayId || "").trim());
    const hasBep20 = channels.includes("bep20") && Boolean(String(payment?.bep20Wallet || "").trim());
    if (currency !== "USDT" || !Number.isFinite(amount) || amount <= 0 || amount !== orderAmount || !memo || (!hasBinance && !hasBep20)) {
      throw paymentUnavailable("PAYMENT_UNAVAILABLE");
    }
    if (hasBep20 && (!Number.isFinite(Number(payment?.amountUnique)) || Number(payment?.amountUnique) <= amount)) {
      throw paymentUnavailable("PAYMENT_UNAVAILABLE");
    }
    return order;
  }
  const qrBase64 = String(payment?.qrBase64 || "").trim();
  const qrUrl = String(payment?.qrUrl || "").trim();
  const amount = Number(payment?.amount);
  const transactionContent = String(payment?.transactionContent || "").trim();

  if (
    provider !== "gpmpay"
    || !hasUsableQrImage(qrBase64, qrUrl)
    || !transactionContent
  ) {
    throw paymentUnavailable();
  }
  if (!Number.isFinite(amount) || amount !== Number(order.amount)) {
    throw paymentUnavailable("PAYMENT_AMOUNT_MISMATCH");
  }
  return order;
}
