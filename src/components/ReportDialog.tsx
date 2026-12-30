import type { RefObject } from "react";
import type { Report } from "@slipped-decimal/checks";
import { downloadText, reportHtml } from "../output";
import type { Index } from "../view";

export function ReportDialog({
  dialogRef,
  report,
  index,
  shop,
  onShopChange,
}: {
  dialogRef: RefObject<HTMLDialogElement>;
  report: Report | null;
  index: Index | null;
  shop: string;
  onShopChange: (value: string) => void;
}) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="report-title"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <form
        method="dialog"
        onSubmit={() => {
          if (report && index)
            downloadText("slipped-decimal-report.html", reportHtml(report, index, shop), "text/html");
        }}
      >
        <h2 id="report-title">One-page report</h2>
        <p>
          The wall, the totals and one example of each problem. Open it in any browser, then print it or save
          it as a PDF. It names real products, so check it before you share it.
        </p>
        <label>
          Shop name
          <input
            type="text"
            value={shop}
            maxLength={80}
            placeholder="Shown at the top"
            onChange={(e) => onShopChange(e.target.value)}
          />
        </label>
        <div className="actions">
          <button className="primary" type="submit">
            Download report
          </button>
          <button className="plain" type="button" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
