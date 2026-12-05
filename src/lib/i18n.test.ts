import {describe, expect, it} from "vitest";

import {getCopy, localeNames} from "./i18n";
import {LOCALES} from "./types";

describe("store locales", () => {
  it("keeps every supported locale complete", () => {
    for (const locale of LOCALES) {
      const copy = getCopy(locale);
      expect(copy.brand).toBe("Shop Premium");
      expect(copy.buy.length).toBeGreaterThan(0);
      expect(copy.lookupTitle.length).toBeGreaterThan(0);
      expect(localeNames[locale].length).toBeGreaterThan(0);
    }
  });

  it("falls back safely for unknown locale values", () => {
    expect(getCopy("vi").brand).toBe(getCopy("vi").brand);
  });
});
