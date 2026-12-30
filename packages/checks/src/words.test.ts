import { describe, expect, it } from "vitest";
import {
  count,
  identifier,
  listed,
  measure,
  optionKey,
  optionKind,
  quoted,
  roundedNumber,
  squash,
  tidy,
  typeKey,
  vendorKey,
} from "./words.ts";

describe("words helpers", () => {
  it("normalizes spacing with squash and tidy", () => {
    expect(squash("  Navy   Linen  ")).toBe("navy linen");
    expect(tidy("  Navy   Linen  ")).toBe("Navy Linen");
  });

  it("folds option kinds and values accurately", () => {
    expect(optionKind("Colour ")).toBe("Color");
    expect(optionKind("colors")).toBe("Color");
    expect(optionKind("Sizes")).toBe("Size");
    expect(optionKind("Shoe Width")).toBe("shoewidth");

    expect(optionKey("Color", "Dark Grey")).toBe(optionKey("Color", "dark-gray"));
    expect(optionKey("Color", "Crème")).toBe("creme");
    expect(optionKey("Size", "Sm")).toBe("s");
    expect(optionKey("Size", "Small")).toBe("s");
    expect(optionKey("Size", "XXL")).toBe("2xl");
    expect(optionKey("Size", "O/S")).toBe("onesize");
    expect(optionKey("Size", "8-10")).not.toBe(optionKey("Size", "810"));
    expect(optionKey("Other", "-1.00")).not.toBe(optionKey("Other", "1.00"));
    expect(optionKey("Other", "A-")).not.toBe(optionKey("Other", "A"));
    expect(optionKey("Other", "Salt & Pepper")).toBe(optionKey("Other", "Salt and Pepper"));
  });

  it("normalizes product types and vendor names", () => {
    expect(typeKey("T-Shirts")).toBe("tshirt");
    expect(typeKey("t shirt")).toBe("tshirt");
    expect(typeKey("Tshirt")).toBe("tshirt");
    expect(typeKey("Boxes")).toBe("box");
    expect(typeKey("Dresses")).toBe("dress");

    expect(vendorKey("Pell & Otter")).toBe(vendorKey("pell and otter"));
    expect(vendorKey("Pell & Otter, LLC")).toBe(vendorKey("Pell & Otter Inc."));
  });

  it("detects placeholder identifiers and scientific-notation strings", () => {
    expect(identifier("N/A")).toBe("");
    expect(identifier("0000")).toBe("");
    expect(identifier("Does not apply")).toBe("");
    expect(identifier("no sku")).toBe("");
    expect(identifier("SKU-123")).toBe("SKU-123");

    expect(roundedNumber("1.23457E+11")).toBe(true);
    expect(roundedNumber("4E+12")).toBe(true);
    expect(roundedNumber("041234567890")).toBe(false);
  });

  it("parses area, weight, volume, and length measures", () => {
    expect(measure("24x36")).toEqual({ kind: "area", size: 864 });
    expect(measure("18 in × 24 in")).toEqual({ kind: "area", size: 432 });
    expect(measure("1 kg")).toEqual({ kind: "weight", size: 1000 });
    expect(measure("500 ml")).toEqual({ kind: "volume", size: 500 });
    const length = measure("12 ft");
    expect(length?.kind).toBe("length");
    expect(length?.size).toBeCloseTo(3657.6, 5);
    expect(measure("Medium")).toBeNull();
  });

  it("formats stray spaces, counts, and lists", () => {
    expect(quoted(" Gray")).toBe("“Gray” with a space before it");
    expect(quoted("Gray ")).toBe("“Gray” with a space after it");
    expect(quoted(" Dark  Gray ")).toBe(
      "“Dark  Gray” with a space before it and a space after it and a double space",
    );
    expect(quoted("Gray")).toBe("“Gray”");

    expect(count(1, "product")).toBe("1 product");
    expect(count(1200, "product")).toBe("1,200 products");

    expect(listed([])).toBe("");
    expect(listed(["A"])).toBe("A");
    expect(listed(["A", "B"])).toBe("A and B");
    expect(listed(["A", "B", "C"], 2)).toBe("A, B and 1 more");
    expect(listed(["A", "B"], 2, 5)).toBe("A, B and 3 more");
  });
});
