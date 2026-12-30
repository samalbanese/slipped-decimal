import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SEVERITIES, type Code, type Report, type Severity } from "@slipped-decimal/checks";
import { examineFiles, sampleShop } from "./client";
import { Landing } from "./components/Landing";
import { ProblemList } from "./components/ProblemList";
import { ProductPanel } from "./components/ProductPanel";
import { ReportDialog } from "./components/ReportDialog";
import { downloadText, fixList, fixListFilename } from "./output";
import { Wall } from "./Wall";
import { indexReport, number, plural, select, SEVERITY_LABEL, type Filter } from "./view";

const PAGE = 25;
const WORK_WITH_ME = "https://samalbanese.com/work-with-me";
const PORTFOLIO = "https://samalbanese.com";
const GITHUB = "https://github.com/samalbanese/slipped-decimal";
const FILE_TYPES = ".csv,.txt,.tsv,.xlsx,.zip";

/** Three digits and a decimal point that has dropped below the line. */
function Logo() {
  return (
    <svg className="logo" viewBox="0 0 34 28" aria-hidden="true">
      <path d="M1 3h6v18H1zM9 3h6v18H9zM23 3h6v18h-6z" />
      <circle cx="19" cy="24" r="3.5" />
    </svg>
  );
}

export function App() {
  const [report, setReport] = useState<Report | null>(null);
  const [name, setName] = useState("");
  const [sample, setSample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [filter, setFilter] = useState<Filter>(null);
  const [typed, setTyped] = useState("");
  const query = useDeferredValue(typed);
  const [worstFirst, setWorstFirst] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [shop, setShop] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const skipPop = useRef(false);
  const failure = useRef<HTMLParagraphElement>(null);

  const index = useMemo(() => report && indexReport(report), [report]);
  const selection = useMemo(
    () => report && index && select(report, index, filter, query),
    [report, index, filter, query],
  );
  const lines = useMemo(
    () => (index && selection ? index.worstFirst.filter((i) => !selection.lit || selection.lit[i]) : []),
    [index, selection],
  );

  useEffect(() => {
    // Going back closes a product. The page should stay where it is.
    history.scrollRestoration = "manual";
    addEventListener("popstate", closed);
    return () => removeEventListener("popstate", closed);
  }, []);
  useEffect(() => setShown(PAGE), [selection]);
  // Someone reading further down the results would never see it otherwise.
  useEffect(() => {
    if (error) failure.current?.scrollIntoView({ block: "nearest" });
  }, [error]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || dialog.current?.open) return;
      e.preventDefault();
      closeProduct();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const latest = useRef(0);
  async function load(get: () => Promise<File[]> | File[], isSample = false) {
    const turn = ++latest.current;
    setBusy(true);
    setError("");
    try {
      const files = await get();
      const next = await examineFiles(files);
      if (turn !== latest.current) return;
      setReport(next);
      setName(files.length > 1 ? `${files.length} files` : files[0].name);
      setSample(isSample);
      setShop(isSample ? "Tansy Lane Goods (made-up sample)" : "");
      setFilter(null);
      setTyped("");
      dropProduct();
      scrollTo(0, 0);
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    } catch (e) {
      if (turn === latest.current) setError(e instanceof Error ? e.message : "This file couldn’t be read.");
    } finally {
      if (turn === latest.current) setBusy(false);
    }
  }

  useEffect(() => {
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const drag = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setOver(true);
    };
    const leave = (e: DragEvent) => !e.relatedTarget && setOver(false);
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setOver(false);
      const files = [...e.dataTransfer!.files];
      if (files.length) void load(() => files);
    };
    addEventListener("dragover", drag);
    addEventListener("dragleave", leave);
    addEventListener("drop", drop);
    return () => {
      removeEventListener("dragover", drag);
      removeEventListener("dragleave", leave);
      removeEventListener("drop", drop);
    };
  }, []);

  const openSample = () => void load(async () => [await sampleShop()], true);

  function goHome() {
    latest.current++;
    setBusy(false);
    setError("");
    setReport(null);
    setName("");
    setSample(false);
    setShop("");
    setFilter(null);
    setTyped("");
    dropProduct();
    scrollTo(0, 0);
  }

  // An open product has a history entry of its own, so the Back button closes it and keeps the results.
  function openProduct(product: number) {
    if (open === null) opener.current = document.activeElement as HTMLElement;
    if (!history.state?.product) history.pushState({ product: true }, "");
    setOpen(product);
  }
  /** Closes the product because something else is taking its place. */
  function dropProduct() {
    setOpen(null);
    opener.current = null;
    if (history.state?.product) {
      skipPop.current = true;
      history.back();
    }
  }
  function closeProduct() {
    setOpen(null);
    if (history.state?.product) history.back();
  }
  function closed() {
    if (skipPop.current) {
      skipPop.current = false;
      return;
    }
    setOpen(null);
    const from = opener.current;
    opener.current = null;
    if (!from) return;
    requestAnimationFrame(() => {
      const back = from.isConnected ? from : document.querySelector<HTMLElement>(".wall");
      back?.focus({ preventScroll: true });
    });
  }
  function pickCode(next: Code | null) {
    setFilter(next ? { kind: "code", code: next } : null);
    dropProduct();
  }
  function pickSeverity(next: Severity | null) {
    setFilter(next ? { kind: "severity", severity: next } : null);
    dropProduct();
  }

  const problem = filter?.kind === "code" ? report?.problems.find((p) => p.code === filter.code) : undefined;
  const describe = (i: number) => {
    if (filter?.kind === "code") {
      const chosen = index!.byProduct[i].find((f) => f.code === filter.code);
      if (chosen) return chosen.problem;
    } else if (filter?.kind === "severity") {
      const list = index!.byProduct[i].filter(
        (f) => !index!.optional.has(f.code) && f.severity === filter.severity,
      );
      if (list.length) {
        const more = new Set(list.map((f) => f.code)).size - 1;
        return list[0].problem + (more ? ` Plus ${plural(more, "other problem")}.` : "");
      }
    }
    const list = index!.byProduct[i].filter((f) => !index!.optional.has(f.code));
    if (!list.length) return "No issues found by these checks.";
    const more = new Set(list.map((f) => f.code)).size - 1;
    return (
      (filter ? "Has a different problem. " : "") +
      list[0].problem +
      (more ? ` Plus ${plural(more, "other problem")}.` : "")
    );
  };

  function results(report: Report) {
    const { summary } = report;
    const left = [
      summary.draft && plural(summary.draft, "draft"),
      summary.archived && `${number(summary.archived)} archived`,
      summary.otherStatus && `${number(summary.otherStatus)} unlisted`,
    ].filter(Boolean);
    const at = open === null ? -1 : lines.indexOf(open);
    const filtered = selection!.lit !== null;
    // What the fix list would hold: findings on the lit products, scoped to the active filter.
    const fixable = report.findings.some((f) => {
      if (selection!.lit && !selection!.lit[f.product]) return false;
      if (filter?.kind === "code") return f.code === filter.code;
      if (filter?.kind === "severity") return !index!.optional.has(f.code) && f.severity === filter.severity;
      return true;
    });
    const worst = SEVERITIES.find((s) => summary.worst[s] > 0);
    return (
      <>
        <section className="verdict">
          <div>
            <h1 ref={heading} tabIndex={-1}>
              {!summary.active ? (
                "No active products to check."
              ) : worst === undefined ? (
                <>
                  Nothing wrong{" "}
                  <em className="positive">
                    {report.unchecked.length ? "in what this file shows." : "that we can see."}
                  </em>
                </>
              ) : worst === "tidy" ? (
                <>
                  Nothing urgent.{" "}
                  <em className="tidy">{plural(summary.worst.tidy, "product")} to tidy up.</em>
                </>
              ) : (
                <>
                  {plural(summary.worst[worst], "product")}{" "}
                  <em className={worst}>may be costing you {worst}.</em>
                </>
              )}
            </h1>
            <p>
              {summary.active > 0 && `${plural(summary.active, "active product")} checked.`}
              {left.length > 0 && ` Not checked: ${left.join(", ")}.`}
              {sample && " This shop is made up."}
              {report.unchecked.length > 0 &&
                ` The file has no column for some checks, so these were skipped: ${report.unchecked.join(", ")}.`}
              {summary.cutOff > 0 &&
                ` ${plural(summary.cutOff, "product")} had no title row and ${summary.cutOff === 1 ? "was" : "were"} left out. Part of the export seems to be missing, so drop in all of its files together.`}
              {summary.repeatedRows > 0 &&
                ` ${plural(summary.repeatedRows, "row")} ${summary.repeatedRows === 1 ? "was" : "were"} left out because one file is an exact copy of another.`}
            </p>
          </div>
          <div className="actions">
            <button
              className="primary"
              disabled={!fixable}
              onClick={() =>
                downloadText(fixListFilename(filter, query), fixList(report, selection!, filter), "text/csv")
              }
            >
              {filtered ? "Download this fix list" : "Download fix list"}
            </button>
            <button
              className="secondary"
              disabled={!summary.active}
              onClick={() => dialog.current?.showModal()}
            >
              One-page report
            </button>
          </div>
        </section>
        {summary.active === 0 ? (
          !summary.cutOff && (
            <p>Drafts and archived products are left out. Export again once some products are active.</p>
          )
        ) : (
          <div className={open === null ? "board" : "board opened"}>
            <aside>
              {open !== null && (
                <ProductPanel
                  report={report}
                  product={report.products[open]}
                  findings={index!.byProduct[open]}
                  position={at < 0 ? "Not in this list" : `${number(at + 1)} of ${number(lines.length)}`}
                  onStep={(by) =>
                    lines.length &&
                    setOpen(lines[(Math.max(at, by < 0 ? 0 : -1) + by + lines.length) % lines.length])
                  }
                  onOpen={setOpen}
                  onClose={closeProduct}
                />
              )}
              <div className="list">
                <ProblemList
                  report={report}
                  filter={filter}
                  onPickCode={pickCode}
                  onPickSeverity={pickSeverity}
                />
                {report.notes.length > 0 && (
                  <section className="notes">
                    <h2>Left alone on purpose</h2>
                    {report.notes.map((n) => (
                      <p key={n}>{n}</p>
                    ))}
                  </section>
                )}
              </div>
            </aside>
            <div className="stage">
              <div className="film">
                <div className="tools">
                  <input
                    type="search"
                    aria-label="Search products by title, SKU, vendor or barcode"
                    placeholder="Search title, SKU or vendor"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && typed) {
                        e.preventDefault();
                        setTyped("");
                      }
                    }}
                  />
                  <div className="switch" role="group" aria-label="Tile order">
                    <button aria-pressed={!worstFirst} onClick={() => setWorstFirst(false)}>
                      File order
                    </button>
                    <button aria-pressed={worstFirst} onClick={() => setWorstFirst(true)}>
                      Worst first
                    </button>
                  </div>
                </div>
                <div className="lamp">
                  <Wall
                    report={report}
                    index={index!}
                    order={worstFirst ? index!.worstFirst : null}
                    selection={selection!}
                    filter={filter}
                    open={open}
                    describe={describe}
                    onOpen={openProduct}
                  />
                </div>
                <div className="key">
                  {filter || query ? (
                    <>
                      <span role="status">
                        {plural(selection!.count, "product")} lit
                        {problem && <> for “{problem.title}”</>}
                        {filter?.kind === "severity" && <> in “{SEVERITY_LABEL[filter.severity]}”</>}
                        {query && <> matching “{query}”</>}
                      </span>
                      <button
                        className="textButton"
                        onClick={() => {
                          setFilter(null);
                          dropProduct();
                          setTyped("");
                        }}
                      >
                        Show every product
                      </button>
                    </>
                  ) : (
                    <ul>
                      {SEVERITIES.map((s) => (
                        <li key={s} className={s}>
                          <b>{number(summary.worst[s])}</b> {s === "tidy" ? "to tidy up" : `cost you ${s}`}
                        </li>
                      ))}
                      <li className="clean">
                        <b>{number(summary.clean)}</b> no issues found
                      </li>
                    </ul>
                  )}
                </div>
              </div>
              <section className="lines" aria-labelledby="lines-title">
                <h2 id="lines-title">
                  {filtered
                    ? `${plural(lines.length, "product")} lit`
                    : `All ${plural(lines.length, "product")}, worst first`}
                </h2>
                <ul>
                  {lines.slice(0, shown).map((i) => (
                    <li key={i}>
                      <button aria-current={open === i || undefined} onClick={() => openProduct(i)}>
                        <i className={["clean", "tidy", "sales", "money"][selection!.tone[i]]} />
                        <strong>{report.products[i].title || "Untitled product"}</strong>
                        <span>{describe(i)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {!lines.length && <p>No product matches. Try a shorter search.</p>}
                {shown < lines.length && (
                  <button className="secondary" onClick={() => setShown(shown + PAGE * 2)}>
                    Show more of {number(lines.length)}
                  </button>
                )}
              </section>
            </div>
          </div>
        )}
        <section className="offer">
          <h2>Would you rather hand this over?</h2>
          <p>
            I’m Sam. I spent 11 years in e-commerce operations and managed a $7M+ Amazon catalog. I can fix
            the list and find out where the errors come from.{" "}
            <a href={WORK_WITH_ME} target="_blank" rel="noopener">
              Work with Sam
            </a>
          </p>
        </section>
      </>
    );
  }

  const choose = () => picker.current?.click();
  const alert: ReactNode = error && (
    <p className="alert" role="alert" ref={failure}>
      {error}
    </p>
  );
  return (
    <div className={over ? "app over" : "app"}>
      <header>
        <div className="shell">
          {report ? (
            <button type="button" className="brand" onClick={goHome} aria-label="Slipped Decimal home">
              <Logo />
              <span>
                Slipped <span>Decimal</span>
              </span>
            </button>
          ) : (
            <div className="brand">
              <Logo />
              <span>
                Slipped <span>Decimal</span>
              </span>
            </div>
          )}
          <nav aria-label="Site">
            <a className="navbtn source" href={GITHUB} target="_blank" rel="noopener">
              GitHub
            </a>
            <a className="navbtn" href={WORK_WITH_ME} target="_blank" rel="noopener">
              Work with Sam
            </a>
            {report && (
              <button className="navbtn load" disabled={busy} onClick={choose}>
                {busy ? "Reading…" : "Open another export"}
              </button>
            )}
          </nav>
        </div>
      </header>
      <input
        ref={picker}
        type="file"
        aria-label="Shopify product export"
        hidden
        multiple
        accept={FILE_TYPES}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void load(() => files);
        }}
      />
      <main className="shell">
        {report && index && selection ? (
          <>
            {alert}
            {results(report)}
          </>
        ) : (
          <Landing over={over} busy={busy} alert={alert} onChoose={choose} onSample={openSample} />
        )}
        <footer>
          <span>{report ? `Read in this tab only: ${name}` : "Free. No account, no app to install."}</span>
          <div className="links">
            {report && !sample && (
              <button className="textButton" disabled={busy} onClick={openSample}>
                Try the made-up shop
              </button>
            )}
            <a href={PORTFOLIO} target="_blank" rel="noopener">
              Sam Albanese
            </a>
            <a href={GITHUB} target="_blank" rel="noopener">
              GitHub
            </a>
            <span>Not made by or connected to Shopify.</span>
          </div>
        </footer>
      </main>
      <ReportDialog dialogRef={dialog} report={report} index={index} shop={shop} onShopChange={setShop} />
    </div>
  );
}
