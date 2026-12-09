"use client";

import { formatGbp } from "@/lib/simulator/format";
import type { ScenarioOutcomes } from "@/lib/simulator/types";

type OutcomeMetricsProps = {
  noLevy: ScenarioOutcomes | null;
  withLevy: ScenarioOutcomes | null;
  cooperativeOperatingProfitAggregate?: number | null;
  pending?: boolean;
};

const rows: {
  key: keyof ScenarioOutcomes;
  label: string;
  format: (value: number) => string;
}[] = [
  {
    key: "workerIncomeIncludingReplacement",
    label: "Worker income including replacement",
    format: formatGbp,
  },
  {
    key: "firmProfitAfterLevy",
    label: "Aggregate firm profit after levy",
    format: formatGbp,
  },
  {
    key: "grossLevyReceipts",
    label: "Gross levy receipts",
    format: formatGbp,
  },
];

export function OutcomeMetrics({
  noLevy,
  withLevy,
  cooperativeOperatingProfitAggregate = null,
  pending = false,
}: OutcomeMetricsProps) {
  return (
    <div className="outcome-metrics" aria-live="polite">
      <h2 className="sim-panel-title">Comparison outcomes</h2>
      <div className="metrics-table-wrap">
        <table className="metrics-table">
          <caption className="sr-only">
            Side-by-side outcomes for no new levy and with a levy
          </caption>
          <thead>
            <tr>
              <th scope="col">Outcome</th>
              <th scope="col">No new levy</th>
              <th scope="col">With a levy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.label}</th>
                <td>
                  {pending || !noLevy ? "—" : row.format(noLevy[row.key])}
                </td>
                <td>
                  {pending || !withLevy ? "—" : row.format(withLevy[row.key])}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pending ? (
        <p className="metrics-pending">
          Outcome values appear once a validated static export is published.
        </p>
      ) : (
        <p className="metrics-note">
          Matching the cooperative displacement benchmark does not make
          after-levy profit equal to cooperative operating profit
          {cooperativeOperatingProfitAggregate == null
            ? ""
            : ` (${formatGbp(cooperativeOperatingProfitAggregate)} aggregate before levy)`}
          . A separate fixed rebate would be needed to restore that profit level.
        </p>
      )}
    </div>
  );
}
