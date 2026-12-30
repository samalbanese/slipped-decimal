import { describe, expect, it } from "vitest";
import { amount, ExportError, exportLikeness, readExports, visibleText } from "./read.ts";

describe("amount and visibleText", () => {
  it("parses US, European, and currency-prefixed prices", () => {
    expect(amount("48.00")).toBe(48);
    expect(amount("$1,299.50")).toBe(1299.5);
    expect(amount("€48,00")).toBe(48);
    expect(amount("1.299,00")).toBe(1299);
    expect(amount("£\u00a019")).toBe(19);
    expect(amount(".99")).toBe(0.99);
    expect(amount("Call for price")).toBeNull();
    expect(amount("-10.00")).toBeNull();
    expect(amount("")).toBeNull();
  });

  it("strips tags, scripts, styles, invisible characters, and decodes HTML entities", () => {
    const html =
      "<style>.x{color:red}</style><script>alert(1)</script><p>Soft&nbsp;&amp;&nbsp;&ldquo;warm&rdquo; wool &apos;knit&apos; &#8217;26 &#x2013; built\u200bwell\ufeff</p>";
    expect(visibleText(html)).toBe("Soft & “warm” wool 'knit' ’26 – built well");
    expect(visibleText("<p>&mdash;</p>")).toBe("\u2014");
    expect(visibleText("<p>&#x99999999;</p>")).toBe("&#x99999999;");
  });

  it("scores export likeness higher for valid Shopify headers", () => {
    expect(exportLikeness(["URL handle", "Title", "Price"])).toBeGreaterThan(
      exportLikeness(["SKU", "Vendor", "Type", "Description", "Barcodes"]),
    );
  });
});

describe("readExports", () => {
  it("reads classic and current column names including BOM-prefixed headers", () => {
    const classic = readExports([
      {
        name: "classic.csv",
        table: [
          ["\ufeffHandle", "Title", "Variant Price", "Variant SKU", "Variant Barcode", "Variant Grams"],
          ["mug", "Mug", "24.00", "'SKU-1", " ; '041234567890 ; 041234567891", "300"],
        ],
      },
    ]);
    expect(classic.files[0].headers.handle).toBe("Handle");
    expect(classic.products[0].variants[0]).toMatchObject({
      sku: "SKU-1",
      barcode: "041234567890",
      price: 24,
      grams: 300,
    });

    const current = readExports([
      {
        name: "current.csv",
        table: [
          ["URL handle", "Title", "Price", "Price / Canada", "Description", "Published on online store"],
          ["mug", "Mug", "24.00", "32.00", "<p>日本語</p><img src='a.jpg'>", "false"],
        ],
      },
    ]);
    expect(current.products[0]).toMatchObject({
      onStore: false,
      descriptionLength: 9,
      richDescription: true,
    });
    expect(current.products[0].variants[0].price).toBe(24);
  });

  it("throws plain ExportError messages for invalid files", () => {
    expect(() => readExports([{ name: "empty.csv", table: [["", " "]] }])).toThrow(ExportError);
    expect(() =>
      readExports([
        {
          name: "inv.csv",
          table: [
            ["Handle", "Location", "Available"],
            ["a", "WH", "1"],
          ],
        },
      ]),
    ).toThrow(/inventory export/i);
    expect(() =>
      readExports([
        {
          name: "bad.csv",
          table: [
            ["Name", "Cost"],
            ["a", "10"],
          ],
        },
      ]),
    ).toThrow(/URL handle \(or Handle\), or Title, or Price \(or Variant Price\)/);
    expect(() => readExports([{ name: "hdr.csv", table: [["Handle", "Title", "Price"]] }])).toThrow(
      /No products were found/,
    );
  });

  it("handles split exports in reverse order and sorts variants deterministically across 3 files", () => {
    const shop = readExports([
      {
        name: "part3.csv",
        table: [
          ["Handle", "Title", "Option1 Name", "Option1 Value", "Price"],
          ["coat", "", "", "L", "90.00"],
        ],
      },
      {
        name: "part2.csv",
        table: [
          ["Handle", "Title", "Option1 Name", "Option1 Value", "Price"],
          ["coat", "", "", "M", "90.00"],
        ],
      },
      {
        name: "part1.csv",
        table: [
          ["Handle", "Title", "Option1 Name", "Option1 Value", "Price"],
          ["coat", "Coat", "Size", "S", "90.00"],
        ],
      },
    ]);
    expect(shop.products).toHaveLength(1);
    expect(shop.products[0].variants.map((v) => `${v.file}:${v.row}:${v.label}`)).toEqual([
      "2:2:S",
      "0:2:L",
      "1:2:M",
    ]);
  });

  it("deduplicates exact copy files, counts repeated products, cut-offs, and statuses", () => {
    const partA = [
      ["Handle", "Title", "Status", "Price", "Image Src"],
      ["live-item", "Live Item", "active", "20.00", "https://example.com/1.jpg"],
      ["live-item", "", "", "", "https://example.com/2.jpg"],
      ["draft-item", "Draft Item", "draft", "10.00", ""],
      ["arch-item", "Arch Item", "archived", "10.00", ""],
      ["unlisted-item", "Unlisted Item", "unlisted", "10.00", ""],
      ["orphan", "", "", "10.00", ""],
    ];
    const partB = [
      ["Handle", "Title", "Status", "Price", "Image Src"],
      ["live-item", "Live Item Copy", "active", "25.00", ""],
    ];
    const shop = readExports([
      { name: "a.csv", table: partA },
      { name: "a-dup.csv", table: partA },
      { name: "b.csv", table: partB },
    ]);
    expect(shop.products).toHaveLength(1);
    expect(shop.products[0].variants).toHaveLength(1);
    expect(shop.products[0].images).toHaveLength(2);
    expect(shop.repeatedRows).toBe(6);
    expect(shop.repeated).toBe(1);
    expect(shop.draft).toBe(1);
    expect(shop.archived).toBe(1);
    expect(shop.otherStatus).toBe(1);
    expect(shop.cutOff).toBe(1);
  });

  it("keeps a bare single-row product as a spare variant while ignoring extra image rows", () => {
    const shop = readExports([
      {
        name: "bare.csv",
        table: [
          ["Handle", "Title", "Price", "Image Src"],
          ["blank-price", "Blank Price Item", "", "https://example.com/1.jpg"],
          ["blank-price", "", "", "https://example.com/2.jpg"],
        ],
      },
    ]);
    expect(shop.products[0].variants).toHaveLength(1);
    expect(shop.products[0].variants[0].priceText).toBe("");
    expect(shop.products[0].images).toHaveLength(2);
  });
});
