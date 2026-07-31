import type { ReactNode } from "react";

interface Props {
  label: string;
  count: number;
  total: number;
  action?: ReactNode;
}

/**
 * A single row of a horizontal magnitude bar chart (one series: vote counts).
 * All bars share one accent hue since color here doesn't encode identity —
 * the option name already does; only the bar length carries magnitude.
 */
export function ResultsBar({ label, count, total, action }: Props) {
  const pct = total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="option-row">
      <span className="option-label" title={label}>
        {label}
      </span>
      <div className="option-track" role="img" aria-label={`${label}: ${pct.toFixed(0)}%, ${count} votes`}>
        <div className="option-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="option-meta">
        <strong>{pct.toFixed(0)}%</strong>
        <span>({count})</span>
      </span>
      {action}
    </div>
  );
}
