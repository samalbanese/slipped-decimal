import { useEffect, useRef } from "react";
import type { Field, Finding, Product, Report } from "@slipped-decimal/checks";
import { Value } from "./Value";
import { VariantTable } from "./VariantTable";

const PRODUCT_FIELDS = new Set<Field>([
  "title",
  "description",
  "vendor",
  "type",
  "seoTitle",
  "seoDescription",
]);

export function ProductPanel({
  report,
  product,
  findings,
  position,
  onStep,
  onOpen,
  onClose,
}: {
  report: Report;
  product: Product;
  findings: Finding[];
  position: string;
  onStep: (by: 1 | -1) => void;
  onOpen: (product: number) => void;
  onClose: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true });
  }, [product]);
  const info = new Map(report.problems.map((p) => [p.code, p]));
  const files = report.files.length > 1 ? report.files.map((f) => f.name) : null;
  return (
    <section className="product" aria-labelledby="product-title">
      <div className="bar">
        <button className="textButton" onClick={onClose}>
          Back to problems
        </button>
        <div>
          <button aria-label="Previous product" onClick={() => onStep(-1)}>
            ←
          </button>
          <span>{position}</span>
          <button aria-label="Next product" onClick={() => onStep(1)}>
            →
          </button>
        </div>
      </div>
      <div className="product-body" ref={body}>
        <h2 id="product-title" tabIndex={-1} ref={title}>
          {product.title || "Untitled product"}
        </h2>
        <dl>
          {[
            ["Vendor", product.vendor.trim()],
            ["Type", product.type.trim()],
            ["Handle", product.handle],
          ].map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
        {findings.length === 0 && (
          <p className="healthy">
            {report.unchecked.length
              ? "Nothing wrong in what this file shows."
              : "No issues found by these checks."}
          </p>
        )}
        {findings.map((f) => {
          const cell = f.cells[0];
          return (
            <article key={f.id} className={info.get(f.code)!.optional ? "optional" : f.severity}>
              <h3>{info.get(f.code)!.title}</h3>
              <p>{f.problem}</p>
              {PRODUCT_FIELDS.has(cell.field) && (
                <p className="cell">
                  {report.files[cell.file].headers[cell.field]}, row {cell.row}
                  {files && ` of ${files[cell.file]}`}:{" "}
                  <mark>
                    <Value>{cell.value}</Value>
                  </mark>
                </p>
              )}
              <p className="fix">{f.fix}</p>
              {f.related.length > 0 && (
                <div className="related">
                  {f.related.slice(0, 6).map((i) => (
                    <button key={i} className="textButton" onClick={() => onOpen(i)}>
                      Open {report.products[i].title}
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
        {product.variants.length > 0 && <VariantTable product={product} findings={findings} files={files} />}
      </div>
    </section>
  );
}
