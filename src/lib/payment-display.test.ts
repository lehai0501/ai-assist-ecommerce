import {describe, expect, it} from "vitest";

import {paymentQrSource} from "./payment-display";
import {assertLivePayment} from "./payment-validation";
import type {Order} from "./types";

const baseOrder: Order = {
  publicCode: "LHABC1234",
  status: "pending_payment",
  statusMessage: "waiting_payment",
  productId: "chatgpt",
  productName: "ChatGPT Plus",
  quantity: 1,
  amount: 149000,
  currency: "VND",
  payment: {
    provider: "gpmpay",
    amount: 149000,
    transactionContent: "ORDERLHABC1234",
    // 1x1 PNG; validation only needs to prove the Core payload is an image.
    qrBase64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  },
};

describe("payment display and live QR guards", () => {
  it("normalizes Core base64 and URL QR payloads", () => {
    expect(paymentQrSource(baseOrder.payment)).toBe(`data:image/png;base64,${baseOrder.payment?.qrBase64}`);
    expect(paymentQrSource({qrBase64: "data:image/png;base64,abc"})).toBe("data:image/png;base64,abc");
    expect(paymentQrSource({qrUrl: "https://payments.example/qr.png"})).toBe("https://payments.example/qr.png");
  });

  it("requires a real GPMpay QR with the exact order amount", () => {
    expect(assertLivePayment(baseOrder)).toBe(baseOrder);
    expect(() => assertLivePayment({...baseOrder, payment: {...baseOrder.payment!, amount: 1}})).toThrow("PAYMENT_AMOUNT_MISMATCH");
    expect(() => assertLivePayment({...baseOrder, payment: {...baseOrder.payment!, provider: "gpmpay_test"}})).toThrow("PAYMENT_UNAVAILABLE");
    expect(() => assertLivePayment({...baseOrder, payment: {...baseOrder.payment!, qrBase64: null}})).toThrow("PAYMENT_UNAVAILABLE");
    expect(() => assertLivePayment({...baseOrder, payment: {...baseOrder.payment!, qrBase64: "not-an-image"}})).toThrow("PAYMENT_UNAVAILABLE");
  });

  it("accepts a complete USDT payment instruction without a QR", () => {
    const order: Order = {
      ...baseOrder,
      amount: 3.25,
      currency: "USDT",
      payment: {
        provider: "usdt",
        currency: "USDT",
        amount: 3.25,
        amountUnique: 3.2507,
        memo: "BUYABC1234",
        channels: ["binance", "bep20"],
        binancePayId: "123456",
        bep20Wallet: "0xwallet",
      },
    };
    expect(assertLivePayment(order)).toBe(order);
    expect(() => assertLivePayment({...order, payment: {...order.payment!, memo: ""}})).toThrow("PAYMENT_UNAVAILABLE");
  });
});
