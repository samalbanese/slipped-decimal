import { describe, expect, it } from "vitest";
import { examine } from "@slipped-decimal/checks";
import { indexReport, number, plural, select } from "./view";

function sampleReport() {
  return examine([
    {
      name: "shop.csv",
      table: [
        [
          "Handle",
          "Title",
          "Vendor",
          "Variant SKU",
          "Variant Price",
          "Variant Grams",
          "Variant Requires Shipping",
          "Image Src",
          "SEO Description",
        ],
        ["alpha", "Alpha Mug", "Clay Co", "CL-1", "0.00", "250", "true", "", ""],
        ["beta", "Beta Tote", "Canvas Co", "CV-1", "48.00", "300", "true", "", "SEO ok"],
        ["gamma", "Gamma Pen", "Ink Co", "", "12.00", "20", "true", "https://example.com/pen.jpg", "SEO ok"],
        [
          "delta",
          "Delta Tray",
          "Wood Co",
          "WD-1",
          "30.00",
          "400",
          "true",
          "https://example.com/tray.jpg",
          "",
        ],
      ],
    },
  ]);
}

describe("view helpers", () => {
  it("formats numbers and plurals", () => {
    expect(number(12345)).toBe("12,345");
    expect(plural(1, "item")).toBe("1 item");
    expect(plural(2, "item")).toBe("2 items");
  });

  it("indexes worst severity ignoring optional SEO and orders worst first", () => {
    const report = sampleReport();
    const index = indexReport(report);
    // alpha: money (3), beta: sales (2), gamma: tidy (1), delta: only optional SEO (0)
    expect(Array.from(index.worst)).toEqual([3, 2, 1, 0]);
    expect(index.worstFirst).toEqual([0, 1, 2, 3]);
  });

  it("filters by null, code, severity, search, and combined filter + search", () => {
    const report = sampleReport();
    const index = indexReport(report);

    const all = select(report, index, null, "");
    expect(all.lit).toBeNull();
    expect(all.count).toBe(4);

    const byCode = select(report, index, { kind: "code", code: "no-image" }, "");
    expect(Array.from(byCode.lit!)).toEqual([1, 1, 0, 0]);
    expect(byCode.count).toBe(2);

    const bySeverity = select(report, index, { kind: "severity", severity: "sales" }, "");
    expect(Array.from(bySeverity.lit!)).toEqual([1, 1, 0, 0]);
    expect(bySeverity.count).toBe(2);

    const byTidy = select(report, index, { kind: "severity", severity: "tidy" }, "");
    // delta has only optional missing-seo, so it must not light up under tidy
    expect(Array.from(byTidy.lit!)).toEqual([0, 0, 1, 0]);

    const combined = select(report, index, { kind: "severity", severity: "sales" }, "canvas");
    expect(Array.from(combined.lit!)).toEqual([0, 1, 0, 0]);
    expect(combined.count).toBe(1);
  });
});
