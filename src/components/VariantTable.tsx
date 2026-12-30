import type { Field, Finding, Product, Variant } from "@slipped-decimal/checks";
import { Value } from "./Value";

const VARIANT_FIELDS: { field: Field; label: string; value: (v: Variant) => string }[] = [
  { field: "price", label: "Price", value: (v) => v.priceText },
  { field: "compareAt", label: "Compare-at", value: (v) => v.compareAtText },
  { field: "grams", label: "Grams", value: (v) => v.gramsText },
  { field: "sku", label: "SKU", value: (v) => v.sku },
  { field: "barcode", label: "Barcode", value: (v) => v.barcode },
];

export function VariantTable({
  product,
  findings,
  files,
}: {
  product: Product;
  findings: Finding[];
  /** File names, given only when there is more than one, since a row number alone could mean either. */
  files: string[] | null;
}) {
  const bad = new Set(findings.flatMap((f) => f.cells.map((c) => `${c.file}:${c.row}:${c.field}`)));
  const isBad = (v: Variant, field: Field) => bad.has(`${v.file}:${v.row}:${field}`);
  const parts = [...new Set(product.variants.map((v) => v.file))].map((file) =>
    product.variants.filter((v) => v.file === file),
  );
  const columns = VARIANT_FIELDS.filter(
    ({ field }) => field === "price" || product.variants.some((v) => isBad(v, field)),
  );
  return (
    <div className="variants" tabIndex={0} role="region" aria-label="Variants in the file">
      <table>
        <thead>
          <tr>
            <th scope="col">Row</th>
            <th scope="col">Variant</th>
            {columns.map((c) => (
              <th scope="col" key={c.field}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        {parts.map((variants) => (
          <tbody key={variants[0].file}>
            {files && (
              <tr>
                <th className="from" scope="rowgroup" colSpan={columns.length + 2}>
                  {files[variants[0].file]}
                </th>
              </tr>
            )}
            {variants.map((v) => (
              <tr key={`${v.file}:${v.row}`}>
                <td>{v.row}</td>
                <th scope="row">
                  {v.label
                    ? v.options.map((o, i) => {
                        const field = `option${i + 1}Value` as Field;
                        return (
                          <span key={i}>
                            {i > 0 && " / "}
                            {isBad(v, field) ? (
                              <mark>
                                <Value>{o}</Value>
                              </mark>
                            ) : (
                              o
                            )}
                          </span>
                        );
                      })
                    : "Only one"}
                </th>
                {columns.map(({ field, value }) => (
                  <td key={field}>
                    {isBad(v, field) ? (
                      <mark>
                        <Value>{value(v)}</Value>
                      </mark>
                    ) : (
                      value(v)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
