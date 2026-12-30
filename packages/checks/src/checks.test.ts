import { describe, expect, it } from "vitest";
import { examine } from "./run.ts";
import type { SourceFile } from "./types.ts";

const FULL_HEADER = [
  "Handle",
  "Title",
  "Body (HTML)",
  "Vendor",
  "Type",
  "Published",
  "Status",
  "Gift Card",
  "Option1 Name",
  "Option1 Value",
  "Option2 Name",
  "Option2 Value",
  "Variant SKU",
  "Variant Barcode",
  "Variant Price",
  "Variant Compare At Price",
  "Variant Grams",
  "Variant Requires Shipping",
  "Image Src",
  "Image Alt Text",
  "SEO Title",
  "SEO Description",
];

type RowInput = Partial<Record<(typeof FULL_HEADER)[number], string>>;
const row = (fields: RowInput): string[] => FULL_HEADER.map((h) => fields[h] ?? "");

const LONG_DESC =
  "<p>Washed cotton weave finished with durable brass seams for everyday carry and easy washing.</p>";

function baseProduct(over: RowInput = {}): RowInput {
  return {
    Handle: "base-item",
    Title: "Base Item",
    "Body (HTML)": LONG_DESC,
    Vendor: "North Mill",
    Type: "Goods",
    Published: "true",
    Status: "active",
    "Gift Card": "false",
    "Option1 Name": "Title",
    "Option1 Value": "Default Title",
    "Variant SKU": "NM-001",
    "Variant Barcode": "041234567890",
    "Variant Price": "40.00",
    "Variant Grams": "250",
    "Variant Requires Shipping": "true",
    "Image Src": "https://example.com/item.jpg",
    "Image Alt Text": "Base item front",
    "SEO Title": "Base Item",
    "SEO Description": "Base item SEO summary.",
    ...over,
  };
}

const file = (rows: RowInput[], name = "export.csv"): SourceFile => ({
  name,
  table: [FULL_HEADER, ...rows.map(row)],
});

describe("examine: pricing checks and exemptions", () => {
  it("catches zero/blank prices, unreadable prices, and decimal slips with hints on 2- and 4-variant products", () => {
    const report = examine([
      file([
        baseProduct({ Handle: "zero", Title: "Zero", "Variant SKU": "Z1", "Variant Price": "0.00" }),
        baseProduct({ Handle: "blank", Title: "Blank", "Variant SKU": "B1", "Variant Price": "" }),
        baseProduct({ Handle: "sample", Title: "Free Sample", "Variant SKU": "S1", "Variant Price": "0.00" }),
        baseProduct({
          Handle: "gift",
          Title: "Gift Card",
          "Gift Card": "true",
          "Variant SKU": "",
          "Variant Barcode": "",
          "Variant Grams": "0",
          "Variant Requires Shipping": "false",
          "Variant Price": "0.00",
        }),
        baseProduct({
          Handle: "bad-num",
          Title: "Bad Price",
          "Variant SKU": "BP1",
          "Variant Price": "TBD",
        }),
        baseProduct({
          Handle: "pair",
          Title: "Pair Slip",
          "Option1 Name": "Color",
          "Option1 Value": "Red",
          "Variant SKU": "P1",
          "Variant Price": "48.00",
        }),
        {
          Handle: "pair",
          "Option1 Value": "Blue",
          "Variant SKU": "P2",
          "Variant Price": "4.80",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
          "Variant Barcode": "041234567891",
        },
        baseProduct({
          Handle: "quad",
          Title: "Quad Slip",
          "Option1 Name": "Color",
          "Option1 Value": "A",
          "Variant SKU": "Q1",
          "Variant Price": "48.00",
        }),
        {
          Handle: "quad",
          "Option1 Value": "B",
          "Variant SKU": "Q2",
          "Variant Price": "48.00",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
          "Variant Barcode": "041234567892",
        },
        {
          Handle: "quad",
          "Option1 Value": "C",
          "Variant SKU": "Q3",
          "Variant Price": "48.00",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
          "Variant Barcode": "041234567893",
        },
        {
          Handle: "quad",
          "Option1 Value": "D",
          "Variant SKU": "Q4",
          "Variant Price": "4.80",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
          "Variant Barcode": "041234567894",
        },
      ]),
    ]);

    const byCode = (code: string) => report.findings.filter((f) => f.code === code);
    expect(byCode("zero-price").map((f) => report.products[f.product].handle)).toEqual(["zero", "blank"]);
    expect(byCode("unreadable-price").map((f) => report.products[f.product].handle)).toEqual(["bad-num"]);
    expect(byCode("price-gap")[0].problem).toContain("decimal point in the wrong place");
    expect(byCode("price-outlier")[0].problem).toContain("decimal point in the wrong place");
    expect(byCode("price-outlier")[0].fix).toContain("48.00");
  });

  it("exempts packs, weight/dimension sizes, clearance compare-at, and finish tiers", () => {
    const report = examine([
      file([
        baseProduct({
          Handle: "pack",
          Title: "Tea Pack",
          "Option1 Name": "Option",
          "Option1 Value": "Single",
          "Variant SKU": "PK1",
          "Variant Price": "10.00",
        }),
        {
          Handle: "pack",
          "Option1 Value": "Pack of 12",
          "Variant SKU": "PK2",
          "Variant Price": "100.00",
          "Variant Barcode": "041234567891",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
        },
        baseProduct({
          Handle: "print",
          Title: "Art Print",
          "Option1 Name": "Size",
          "Option1 Value": "8x10",
          "Variant SKU": "PR1",
          "Variant Price": "20.00",
        }),
        {
          Handle: "print",
          "Option1 Value": "24x36",
          "Variant SKU": "PR2",
          "Variant Price": "200.00",
          "Variant Barcode": "041234567892",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
        },
        baseProduct({
          Handle: "clearance",
          Title: "Clearance Tee",
          "Option1 Name": "Color",
          "Option1 Value": "Red",
          "Variant SKU": "CL1",
          "Variant Price": "50.00",
        }),
        ...["Blue", "Green", "Black"].map((c, i) => ({
          Handle: "clearance",
          "Option1 Value": c,
          "Variant SKU": `CL${i + 2}`,
          "Variant Price": i === 2 ? "5.00" : "50.00",
          "Variant Compare At Price": i === 2 ? "50.00" : "",
          "Variant Barcode": `04123456789${i + 3}`,
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
        })),
        baseProduct({
          Handle: "tier",
          Title: "Lamp",
          "Option1 Name": "Finish",
          "Option1 Value": "Brass",
          "Option2 Name": "Shade",
          "Option2 Value": "A",
          "Variant SKU": "TR1",
          "Variant Price": "100.00",
        }),
        ...[
          ["Brass", "B", "100.00"],
          ["Steel", "A", "100.00"],
          ["Steel", "B", "100.00"],
          ["Nickel", "A", "100.00"],
          ["Nickel", "B", "100.00"],
          ["Gold", "A", "400.00"],
          ["Gold", "B", "400.00"],
        ].map(([f, s, p], i) => ({
          Handle: "tier",
          "Option1 Value": f,
          "Option2 Value": s,
          "Variant SKU": `TR${i + 2}`,
          "Variant Price": p,
          "Variant Barcode": `04123456790${i}`,
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
        })),
      ]),
    ]);
    expect(report.findings.filter((f) => f.code === "price-outlier" || f.code === "price-gap")).toHaveLength(
      0,
    );
  });
});

describe("examine: SKU, weight, variant, spelling, and content checks", () => {
  it("deduplicates shared SKUs case-insensitively and marks the differing slot in identical variants", () => {
    const report = examine([
      file([
        baseProduct({
          Handle: "sku-a",
          Title: "SKU A",
          "Option1 Name": "Size",
          "Option1 Value": "S",
          "Variant SKU": "SHARED-1",
          "Variant Barcode": "041234567890",
        }),
        {
          Handle: "sku-a",
          "Option1 Value": "M",
          "Variant SKU": "shared-1",
          "Variant Barcode": "041234567891",
          "Variant Price": "40.00",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
        },
        baseProduct({
          Handle: "sku-b",
          Title: "SKU B",
          "Variant SKU": "Shared-1",
          "Variant Barcode": "041234567892",
        }),
        baseProduct({
          Handle: "dup-opt2",
          Title: "Dup Opt2",
          "Option1 Name": "Color",
          "Option1 Value": "Black",
          "Option2 Name": "Size",
          "Option2 Value": "M",
          "Variant SKU": "D1",
          "Variant Barcode": "041234567893",
        }),
        {
          Handle: "dup-opt2",
          "Option1 Value": "Black",
          "Option2 Value": "M ",
          "Variant SKU": "D2",
          "Variant Barcode": "041234567894",
          "Variant Price": "40.00",
          "Variant Grams": "250",
          "Variant Requires Shipping": "true",
        },
      ]),
    ]);

    const shared = report.findings.filter((f) => f.code === "shared-sku");
    expect(shared[0].problem).toContain("SKU SHARED-1 is also on");
    expect(shared[0].problem).not.toContain("2 SKUs");

    const ident = report.findings.find((f) => f.code === "identical-variants")!;
    expect(ident.cells.map((c) => c.field)).toEqual(["option2Value", "option2Value"]);
    expect(ident.cells.map((c) => c.value)).toEqual(["M", "M "]);
  });

  it("preserves multi-word custom option labels and avoids newline labels for punctuation-only names", () => {
    const report = examine([
      file([
        baseProduct({
          Handle: "sw1",
          Title: "Shoe 1",
          "Option1 Name": "Shoe Width",
          "Option1 Value": "Wide",
          "Option2 Name": "---",
          "Option2 Value": "Alpha",
          "Variant SKU": "SW1",
          "Variant Barcode": "041234567890",
        }),
        baseProduct({
          Handle: "sw2",
          Title: "Shoe 2",
          "Option1 Name": "shoe width",
          "Option1 Value": "wide",
          "Option2 Name": "---",
          "Option2 Value": "alpha",
          "Variant SKU": "SW2",
          "Variant Barcode": "041234567891",
        }),
      ]),
    ]);
    const problem = report.problems.find((p) => p.code === "option-spelling")!;
    expect(problem.spellings.map((g) => g.label)).toEqual(["Shoe Width", "---"]);
    expect(problem.spellings.every((g) => !g.label.includes("\n"))).toBe(true);
  });

  it("downgrades zero-weight to tidy when at least 80% of shipping variants have no weight", () => {
    const rows = Array.from({ length: 10 }, (_, i) =>
      baseProduct({
        Handle: `item-${i}`,
        Title: `Item ${i}`,
        "Variant SKU": `IT-${i}`,
        "Variant Barcode": `0412345678${10 + i}`,
        "Variant Grams": i === 0 ? "200" : "0",
      }),
    );
    const report = examine([file(rows)]);
    const weights = report.problems.find((p) => p.code === "zero-weight")!;
    expect(weights.severity).toBe("tidy");
    expect(report.notes.some((n) => n.includes("flat or free shipping"))).toBe(true);
  });

  it("skips own-brand vendors with 3+ unbarcoded products and notes when no products have barcodes", () => {
    const allBlank = examine([file([baseProduct({ Handle: "a", Title: "A", "Variant Barcode": "" })])]);
    expect(allBlank.problems.find((p) => p.code === "missing-barcode")).toBeUndefined();
    expect(allBlank.notes.some((n) => n.includes("No product here has a barcode"))).toBe(true);

    const mixed = examine([
      file([
        baseProduct({ Handle: "b1", Title: "B1", Vendor: "Resold", "Variant SKU": "R1" }),
        baseProduct({
          Handle: "b2",
          Title: "B2",
          Vendor: "Resold",
          "Variant SKU": "R2",
          "Variant Barcode": "",
        }),
        ...[1, 2, 3].map((i) =>
          baseProduct({
            Handle: `m${i}`,
            Title: `Made ${i}`,
            Vendor: "Handmade Co",
            "Variant SKU": `H${i}`,
            "Variant Barcode": "",
          }),
        ),
      ]),
    ]);
    expect(mixed.findings.filter((f) => f.code === "missing-barcode").map((f) => f.cells[0].sku)).toEqual([
      "R2",
    ]);
    expect(mixed.notes.some((n) => n.includes("Handmade Co"))).toBe(true);
  });

  it("covers remaining catalog checks and optional SEO", () => {
    const report = examine([
      file([
        baseProduct({
          Handle: "sale-bad",
          Title: "Bad Sale",
          "Variant SKU": "BS1",
          "Variant Compare At Price": "40.00",
        }),
        baseProduct({
          Handle: "no-pic",
          Title: "No Pic",
          "Variant SKU": "NP1",
          "Image Src": "",
          "Image Alt Text": "",
        }),
        baseProduct({
          Handle: "copy-1",
          Title: "Copy of Widget",
          "Variant SKU": "CP1",
        }),
        baseProduct({
          Handle: "untitled-ok",
          Title: "Untitled",
          "Variant SKU": "UT1",
        }),
        baseProduct({
          Handle: "untitled-wip",
          Title: "Untitled 2",
          "Variant SKU": "UT2",
          "Image Src": "",
        }),
        baseProduct({
          Handle: "lorem",
          Title: "Lorem Item",
          "Variant SKU": "LR1",
          "Body (HTML)": "<p>Lorem ipsum dolor sit amet.</p>",
        }),
        baseProduct({
          Handle: "short",
          Title: "Short Item",
          "Variant SKU": "SH1",
          "Body (HTML)": "<p>Nice.</p>",
        }),
        baseProduct({
          Handle: "rich",
          Title: "Rich Item",
          "Variant SKU": "RC1",
          "Body (HTML)": '<p><img src="https://example.com/chart.jpg"></p>',
        }),
        baseProduct({
          Handle: "dup-a",
          Title: "Gift Box",
          Vendor: "Same Co",
          "Variant SKU": "DA1",
        }),
        baseProduct({
          Handle: "dup-b",
          Title: "Gift Box",
          Vendor: "Same Co",
          "Variant SKU": "DB1",
        }),
        baseProduct({
          Handle: "dup-c",
          Title: "Gift Box",
          Vendor: "Other Co",
          "Variant SKU": "DC1",
        }),
        baseProduct({
          Handle: "no-sku",
          Title: "No SKU",
          "Variant SKU": "",
        }),
        baseProduct({
          Handle: "type-1",
          Title: "Type 1",
          Type: "Candle",
          Vendor: "Same co",
          "Variant SKU": "TY1",
        }),
        baseProduct({
          Handle: "type-2",
          Title: "Type 2",
          Type: "Candles",
          "Variant SKU": "TY2",
          "Image Alt Text": "",
          "SEO Description": "",
        }),
      ]),
    ]);

    const codes = new Set(report.problems.map((p) => p.code));
    for (const expected of [
      "compare-at",
      "no-image",
      "leftover",
      "short-description",
      "duplicate-title",
      "missing-sku",
      "type-spelling",
      "vendor-spelling",
      "missing-alt",
      "missing-seo",
    ]) {
      expect(codes.has(expected as never), expected).toBe(true);
    }

    const leftovers = report.findings
      .filter((f) => f.code === "leftover")
      .map((f) => report.products[f.product].handle);
    expect(leftovers).toEqual(["copy-1", "untitled-wip", "lorem"]);
    expect(
      report.findings.some(
        (f) => f.code === "short-description" && report.products[f.product].handle === "rich",
      ),
    ).toBe(false);
    expect(
      report.findings
        .filter((f) => f.code === "duplicate-title")
        .map((f) => report.products[f.product].handle),
    ).toEqual(["dup-a", "dup-b"]);
    expect(report.problems.find((p) => p.code === "missing-seo")!.optional).toBe(true);
  });
});
