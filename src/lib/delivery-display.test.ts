import {describe, expect, it} from "vitest";

import {deliveryText} from "./delivery-display";

describe("deliveryText", () => {
  it("keeps the canonical Core raw line unchanged", () => {
    const raw = "email@example.com | password | recovery@example.com";
    expect(deliveryText({raw, user: "email@example.com", password: "password"})).toBe(raw);
  });

  it("only reconstructs legacy structured results when raw is unavailable", () => {
    expect(deliveryText({user: "email@example.com", password: "password", verifyEmail: "recovery@example.com"}))
      .toBe("email@example.com|password|recovery@example.com");
  });
});
