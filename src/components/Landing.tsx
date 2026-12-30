import type { ReactNode } from "react";
import { CHECKS, SEVERITIES, type Code } from "@slipped-decimal/checks";
import { BlankWall } from "../Wall";
import { SEVERITY_LABEL } from "../view";

const HOW_TO = [
  ["Open Products", "in your Shopify admin."],
  ["Choose Export", "then all products, as a CSV file. Shopify emails it to you."],
  ["Drop it here.", "If you have several files, drop them in together."],
];

const CHECK_GROUPS = SEVERITIES.map((severity) => ({
  severity,
  label: SEVERITY_LABEL[severity],
  items: (Object.keys(CHECKS) as Code[])
    .filter((code) => !CHECKS[code].optional && CHECKS[code].severity === severity)
    .map((code) => CHECKS[code].title),
}));

export function Landing({
  over,
  busy,
  alert,
  onChoose,
  onSample,
}: {
  over: boolean;
  busy: boolean;
  alert: ReactNode;
  onChoose: () => void;
  onSample: () => void;
}) {
  return (
    <>
      <div className="intro">
        <h1>
          Find what’s wrong with your <em>Shopify products.</em>
        </h1>
        <p>
          Wrong prices, zero weights, shared SKUs, split filters. See which products are costing you, worst
          first, and exactly what to change.
        </p>
      </div>
      <div className="film drop" aria-busy={busy}>
        <BlankWall />
        <div className="ask">
          <h2>{over ? "Let go to start" : busy ? "Reading the file…" : "Drop your product export here"}</h2>
          {alert}
          <div className="actions">
            <button className="primary" disabled={busy} onClick={onChoose}>
              Choose file
            </button>
            <button className="secondary" disabled={busy} onClick={onSample}>
              Try a made-up shop
            </button>
          </div>
          <p>The file is read in this tab. It is never uploaded.</p>
        </div>
      </div>
      <ol className="steps" aria-label="How to get the file">
        {HOW_TO.map(([lead, rest]) => (
          <li key={lead}>
            <strong>{lead}</strong> {rest}
          </li>
        ))}
      </ol>
      <section className="scope" aria-labelledby="scope-title">
        <h2 id="scope-title">What it checks</h2>
        <div className="scope-grid">
          {CHECK_GROUPS.map(({ severity, label, items }) => (
            <div key={severity} className={severity}>
              <h3>{label}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="scope-note">
          Your browser is told to block this page from sending data anywhere. Price checks compare variants
          within each product, so if a whole product or category is priced wrong the same way, it will not be
          flagged.
        </p>
      </section>
    </>
  );
}
