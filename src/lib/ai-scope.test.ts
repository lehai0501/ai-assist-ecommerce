import {describe, expect, it} from "vitest";

import {isOutOfScopeQuestion} from "./ai-scope";

describe("chat scope guard", () => {
  it("rejects coding requests without a shopping intent", () => {
    expect(isOutOfScopeQuestion("biết code k")).toBe(true);
    expect(isOutOfScopeQuestion("viết cho mình code hello world python")).toBe(true);
  });

  it("keeps product-shopping questions about coding tools", () => {
    expect(isOutOfScopeQuestion("cần gói AI hỗ trợ lập trình dưới 100k")).toBe(false);
    expect(isOutOfScopeQuestion("mua Codex dùng 1 tháng")).toBe(false);
  });
});
