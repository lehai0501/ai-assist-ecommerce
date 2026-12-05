import {describe, expect, it} from "vitest";

import {buildVietQrPayload} from "./vietqr";

describe("buildVietQrPayload", () => {
  it("creates a deterministic Napas account-transfer payload with amount and note", () => {
    const payload = buildVietQrPayload({
      bankBin: "970422",
      accountNumber: "0000000000",
      amount: 69000,
      transactionContent: "DEMO123",
    });

    expect(payload).toBe("00020101021238540010A00000072701240006970422011000000000000208QRIBFTTA53037045405690005802VN62110807DEMO1236304A8AB");
  });

  it("normalizes Vietnamese transfer notes to bank-safe ASCII", () => {
    const payload = buildVietQrPayload({
      bankBin: "970422",
      accountNumber: "0000000000",
      amount: 1000,
      transactionContent: "Đơn thử #123",
    });

    expect(payload).toContain("Don thu 123");
    expect(payload.slice(-4)).toMatch(/^[0-9A-F]{4}$/);
  });
});
