import { describe, expect, it } from "vitest";
import { examine } from "@slipped-decimal/checks";
import { fixList, fixListFilename, reportHtml } from "./output";
import { indexReport, select } from "./view";

function makeReport() {
  return examine([
    {
      name: "shop.csv",
      table: [
        ["Handle", "Title", "Variant SKU", "Variant Price", "Image Src"],
        ["inj", '=SUM(1,2), "Quoted"', "SKU-1", "0.00", ""],
        ["pic-only", "Good <Price> & Title", "SKU-2", "20.00", ""],
      ],
    },
  ]);
}

describe("output helpers", () => {
  it("names fix lists according to the active filter and query", () => {
    expect(fixListFilename(null, "")).toBe("slipped-decimal-fix-list.csv");
    expect(fixListFilename(null, "mug")).toBe("slipped-decimal-filtered-fix-list.csv");
    expect(fixListFilename({ kind: "code", code: "zero-price" }, "")).toBe("slipped-decimal-zero-price.csv");
    expect(fixListFilename({ kind: "severity", severity: "money" }, "")).toBe(
      "slipped-decimal-costs-you-money.csv",
    );
    expect(fixListFilename({ kind: "severity", severity: "tidy" }, "")).toBe("slipped-decimal-tidy-up.csv");
  });

  it("writes BOM-prefixed CSV with formula neutralization, quoting, and filter scoping", () => {
    const report = makeReport();
    const index = indexReport(report);
    const all = select(report, index, null, "");
    const csv = fixList(report, all, null);
    expect(csv.startsWith("\ufeffpriority,problem,")).toBe(true);
    expect(csv).toContain(`"'=SUM(1,2), ""Quoted"""`);

    const moneySel = select(report, index, { kind: "severity", severity: "money" }, "");
    const moneyCsv = fixList(report, moneySel, { kind: "severity", severity: "money" });
    expect(moneyCsv).toContain("Priced at zero");
    expect(moneyCsv).not.toContain("No picture");

    const codeSel = select(report, index, { kind: "code", code: "no-image" }, "pic-only");
    const codeCsv = fixList(report, codeSel, { kind: "code", code: "no-image" });
    expect(codeCsv).toContain("pic-only");
    expect(codeCsv).not.toContain("inj");
  });

  it("generates an escaped single-page HTML report with CSP and honest copy", () => {
    const report = makeReport();
    const index = indexReport(report);
    const html = reportHtml(report, index, '<script>alert("x")</script>', "data:image/png;base64,AA==");
    expect(html).toContain("Content-Security-Policy");
    expect(html).toContain("default-src 'none';style-src 'unsafe-inline';img-src data:");
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(html).not.toContain('<script>alert("x")</script>');
    expect(html).toContain("no issues found");
    expect(html).not.toContain("look healthy");
    expect(html).toContain("Price checks compare variants within each product.");
    expect(html).toContain("data:image/png;base64,AA==");
  });
});
