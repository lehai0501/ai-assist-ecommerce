import QRCode from "qrcode";

const VIETQR_GUID = "A000000727";
const TRANSFER_SERVICE = "QRIBFTTA";

function field(id: string, value: string) {
  const length = new TextEncoder().encode(value).length;
  if (length > 99) throw new Error(`VIETQR_FIELD_TOO_LONG:${id}`);
  return `${id}${String(length).padStart(2, "0")}${value}`;
}

function crc16Ccitt(value: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(value)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function normalizeTransferContent(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, (letter) => letter === "Đ" ? "D" : "d")
    .replace(/[^A-Za-z0-9 ._-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 25);
}

export type VietQrInput = {
  bankBin: string;
  accountNumber: string;
  amount: number;
  transactionContent: string;
};

/** Build a VietQR/Napas EMVCo payload for an account transfer. */
export function buildVietQrPayload(input: VietQrInput) {
  const bankBin = input.bankBin.replace(/\D/g, "");
  const accountNumber = input.accountNumber.replace(/\s+/g, "");
  const amount = Math.round(Number(input.amount));
  const transactionContent = normalizeTransferContent(input.transactionContent);

  if (bankBin.length !== 6) throw new Error("VIETQR_BANK_BIN_INVALID");
  if (!accountNumber || accountNumber.length > 19) throw new Error("VIETQR_ACCOUNT_INVALID");
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("VIETQR_AMOUNT_INVALID");
  if (!transactionContent) throw new Error("VIETQR_CONTENT_INVALID");

  const beneficiary = field("00", bankBin) + field("01", accountNumber);
  const merchantAccount = field("00", VIETQR_GUID) + field("01", beneficiary) + field("02", TRANSFER_SERVICE);
  const additionalData = field("08", transactionContent);
  const payloadWithoutCrc = [
    field("00", "01"),
    field("01", "12"),
    field("38", merchantAccount),
    field("53", "704"),
    field("54", String(amount)),
    field("58", "VN"),
    field("62", additionalData),
    "6304",
  ].join("");

  return `${payloadWithoutCrc}${crc16Ccitt(payloadWithoutCrc)}`;
}

export async function createVietQrDataUrl(input: VietQrInput) {
  const payload = buildVietQrPayload(input);
  const dataUrl = await QRCode.toDataURL(payload, {
    type: "image/png",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 480,
    color: {dark: "#0d1b2a", light: "#ffffff"},
  });
  return {payload, dataUrl};
}
