import {describe, expect, it} from "vitest";
import {confirmedProductSeat} from "./product-identity";

describe("seller-confirmed seat", () => {
  it.each(["seat standard", "Standard seat", "Loại seat: Standard", "seat là Standard"]) ("recognizes %s", (description) => {
    expect(confirmedProductSeat({name: "Slot ChatGPT Business", description})).toBe("Standard");
  });
  it.each(["Có phải seat Standard không?", "Chưa xác nhận seat Standard", "Không phải seat Standard", "Seat Standard hoặc seat Premium"]) ("does not turn uncertainty into a confirmed seat: %s", (description) => {
    expect(confirmedProductSeat({name: "Business", description})).toBeNull();
  });
});
