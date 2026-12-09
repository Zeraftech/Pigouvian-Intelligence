"use client";

import { formatPositions } from "@/lib/simulator/format";

type PairedBarChartProps = {
  noLevyValue: number | null;
  withLevyValue: number | null;
  cooperativeValue?: number | null;
  unitLabel: string;
  pending?: boolean;
};

export function PairedBarChart({
  noLevyValue,
  withLevyValue,
  cooperativeValue = null,
  unitLabel,
  pending = false,
}: PairedBarChartProps) {
  const values = [noLevyValue, withLevyValue, cooperativeValue].filter(
    (value): value is number => typeof value === "number",
  );
  const max = values.length ? Math.max(...values, 1) : 1;
  const chartTop = 24;
  const chartBottom = 168;
  const chartHeight = chartBottom - chartTop;

  const coopY =
    cooperativeValue == null
      ? null
      : chartBottom - (cooperativeValue / max) * chartHeight;

  return (
    <figure className="paired-chart" aria-labelledby="positions-chart-title">
      <figcaption id="positions-chart-title" className="chart-caption">
        Gross positions displaced
        <span className="chart-unit"> · {unitLabel}</span>
      </figcaption>
      <svg
        className="paired-chart-svg"
        viewBox="0 0 400 236"
        role="img"
        aria-label={
          pending || noLevyValue == null || withLevyValue == null
            ? "Positions chart awaiting validated export"
            : [
                `Gross positions displaced: no new levy ${formatPositions(noLevyValue)}`,
                `with a levy ${formatPositions(withLevyValue)}`,
                cooperativeValue == null
                  ? null
                  : `cooperative benchmark ${formatPositions(cooperativeValue)}`,
              ]
                .filter(Boolean)
                .join(", ")
        }
      >
        <line
          x1="64"
          y1={chartTop}
          x2="64"
          y2={chartBottom}
          stroke="currentColor"
          strokeOpacity="0.2"
        />
        <line
          x1="64"
          y1={chartBottom}
          x2="380"
          y2={chartBottom}
          stroke="currentColor"
          strokeOpacity="0.2"
        />
        {pending || noLevyValue == null || withLevyValue == null ? (
          <text
            x="200"
            y="100"
            textAnchor="middle"
            className="chart-pending-label"
          >
            Chart reserved until export is validated
          </text>
        ) : (
          <>
            {coopY != null ? (
              <>
                <line
                  x1="72"
                  y1={coopY}
                  x2="372"
                  y2={coopY}
                  className="coop-marker-line"
                  strokeDasharray="5 4"
                />
                <text
                  x="376"
                  y={coopY + 4}
                  textAnchor="end"
                  className="coop-marker-label"
                >
                  Cooperative benchmark · {formatPositions(cooperativeValue!)}
                </text>
              </>
            ) : null}
            <rect
              x="110"
              y={chartBottom - (noLevyValue / max) * chartHeight}
              width="70"
              height={(noLevyValue / max) * chartHeight}
              className="bar-no-levy"
              rx="2"
            />
            <rect
              x="220"
              y={chartBottom - (withLevyValue / max) * chartHeight}
              width="70"
              height={(withLevyValue / max) * chartHeight}
              className="bar-with-levy"
              rx="2"
            />
            <text
              x="145"
              y={chartBottom - 12 - (noLevyValue / max) * chartHeight}
              textAnchor="middle"
              className="bar-value"
            >
              {formatPositions(noLevyValue)}
            </text>
            <text
              x="255"
              y={chartBottom - 12 - (withLevyValue / max) * chartHeight}
              textAnchor="middle"
              className="bar-value"
            >
              {formatPositions(withLevyValue)}
            </text>
          </>
        )}
        <text
          x="145"
          y="192"
          textAnchor="middle"
          className="bar-axis-label"
        >
          No new levy
        </text>
        <text
          x="255"
          y="192"
          textAnchor="middle"
          className="bar-axis-label"
        >
          With a levy
        </text>
        <text x="200" y="218" textAnchor="middle" className="chart-pattern-note">
          Patterned line marks the cooperative benchmark (not colour alone)
        </text>
      </svg>
      <ul className="chart-legend">
        <li>
          <span className="swatch swatch-no-levy" aria-hidden="true" /> No new
          levy
        </li>
        <li>
          <span className="swatch swatch-with-levy" aria-hidden="true" /> With a
          levy
        </li>
        <li>
          <span className="swatch swatch-coop" aria-hidden="true" /> Cooperative
          benchmark
        </li>
      </ul>
      <p className="chart-note">
        The cooperative benchmark is the gross displacement at the automation
        rate that maximises firms’ combined operating profit. Gross positions
        displaced are task-position equivalents, not net employment loss.
      </p>
    </figure>
  );
}
