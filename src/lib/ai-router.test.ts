import {describe, expect, it} from "vitest";

import {parseRouterJson} from "./ai-router-parse";

describe("9router JSON parsing", () => {
  it("parses direct JSON", () => {
    expect(parseRouterJson<{ok: boolean}>("{\"ok\":true}")).toEqual({ok: true});
  });

  it("extracts JSON from markdown or surrounding prose", () => {
    expect(parseRouterJson<{purpose: string}>("```json\n{\"purpose\":\"dựng video\"}\n```"))
      .toEqual({purpose: "dựng video"});
    expect(parseRouterJson<{budgetMax: number}>("Kết quả: {\"budgetMax\":100000}.")).toEqual({budgetMax: 100000});
  });

  it("rejects non-JSON model output", () => {
    expect(parseRouterJson("Mình cần hỏi thêm ngân sách.")).toBeNull();
  });
});
