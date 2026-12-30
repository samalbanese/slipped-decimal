import { useState } from "react";
import { SEVERITIES, type Code, type Problem, type Report, type Severity } from "@slipped-decimal/checks";
import { number, plural, SEVERITY_LABEL, type Filter } from "../view";
import { Value } from "./Value";

function Spellings({ problem }: { problem: Problem }) {
  const [all, setAll] = useState(false);
  const shown = all ? problem.spellings : problem.spellings.slice(0, 5);
  return (
    <>
      <table>
        <caption>Products using each spelling</caption>
        <tbody>
          {shown.map((group, i) => (
            <tr key={i}>
              <th scope="row">{group.label}</th>
              <td>
                {group.spellings.map((s) => (
                  <span key={s.value}>
                    <Value>{s.value}</Value> <b>{number(s.products)}</b>
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length < problem.spellings.length && (
        <button className="textButton" onClick={() => setAll(true)}>
          Show all {problem.spellings.length}
        </button>
      )}
    </>
  );
}

export function ProblemList({
  report,
  filter,
  onPickCode,
  onPickSeverity,
}: {
  report: Report;
  filter: Filter;
  onPickCode: (code: Code | null) => void;
  onPickSeverity: (severity: Severity | null) => void;
}) {
  const groups: {
    key: string;
    severity?: Severity;
    label: string;
    says?: string;
    list: Problem[];
  }[] = [
    ...SEVERITIES.map((s) => ({
      key: s,
      severity: s,
      label: SEVERITY_LABEL[s],
      list: report.problems.filter((p) => p.severity === s && !p.optional),
    })),
    {
      key: "optional",
      label: "Optional",
      says: "Not a mistake, so it doesn’t color the wall.",
      list: report.problems.filter((p) => p.optional),
    },
  ];
  return (
    <div className="problems">
      {groups.map(({ key, severity, label, says, list }) => {
        if (!list.length) return null;
        const active = severity !== undefined && filter?.kind === "severity" && filter.severity === severity;
        return (
          <section key={key} className={active ? `${key} filtered` : key}>
            <h2>
              {severity ? (
                <button
                  type="button"
                  className="groupToggle"
                  aria-pressed={active}
                  onClick={() => onPickSeverity(active ? null : severity)}
                >
                  {label}
                </button>
              ) : (
                label
              )}
            </h2>
            {says && <p>{says}</p>}
            <ul>
              {list.map((p) => {
                const open = filter?.kind === "code" && filter.code === p.code;
                return (
                  <li key={p.code}>
                    <button
                      aria-expanded={open}
                      aria-label={`${p.title}, ${plural(p.products, "product")}`}
                      onClick={() => onPickCode(open ? null : p.code)}
                    >
                      <span>{p.title}</span>
                      <b>{number(p.products)}</b>
                    </button>
                    {open && (
                      <div className="about">
                        <p>{p.why}</p>
                        <p>
                          <strong>Fix:</strong> {p.fix}
                        </p>
                        {p.spellings.length > 0 && <Spellings problem={p} />}
                        <p>
                          <strong>Fine to leave when:</strong> {p.fine}
                        </p>
                        <button
                          className="secondary toList"
                          onClick={() => document.querySelector(".lines")?.scrollIntoView()}
                        >
                          See which {p.products === 1 ? "product" : `${number(p.products)} products`}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
