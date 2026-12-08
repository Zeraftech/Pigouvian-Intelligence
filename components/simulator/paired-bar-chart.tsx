"use client";

import { formatPositions } from "@/lib/simulator/format";

type PairedBarChartProps = {
  noLevyValue: number | null;
  withLevyValue: number | null;
  unitLabel: string;
  pending?: boolean;
};

export function PairedBarChart({
  noLevyValue,
  withLevyValue,
  unitLabel,
  pending = false,
}: PairedBarChartProps) {
  const values = [noLevyValue, withLevyValue].filter(
    (value): value is number => typeof value === "number",
  );
  const max = values.length ? Math.max(...values, 1) : 1;

  return (
    <figure className="paired-chart" aria-labelledby="positions-chart-title">
      <figcaption id="positions-chart-title" className="chart-caption">
        Gross positions displaced
        <span className="chart-unit"> · {unitLabel}</span>
      </figcaption>
      <svg
        className="paired-chart-svg"
        viewBox="0 0 400 220"
        role="img"
        aria-label={
          pending || noLevyValue == null || withLevyValue == null
            ? "Positions chart awaiting validated export"
            : `Gross positions displaced: no new levy ${formatPositions(noLevyValue)}, with a levy ${formatPositions(withLevyValue)}`
        }
      >
        <line
          x1="64"
          y1="24"
          x2="64"
          y2="168"
          stroke="currentColor"
          strokeOpacity="0.2"
        />
        <line
          x1="64"
          y1="168"
          x2="380"
          y2="168"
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
            <rect
              x="110"
              y={168 - (noLevyValue / max) * 130}
              width="70"
              height={(noLevyValue / max) * 130}
              className="bar-no-levy"
              rx="2"
            />
            <rect
              x="220"
              y={168 - (withLevyValue / max) * 130}
              width="70"
              height={(withLevyValue / max) * 130}
              className="bar-with-levy"
              rx="2"
            />
            <text
              x="145"
              y={156 - (noLevyValue / max) * 130}
              textAnchor="middle"
              className="bar-value"
            >
              {formatPositions(noLevyValue)}
            </text>
            <text
              x="255"
              y={156 - (withLevyValue / max) * 130}
              textAnchor="middle"
              className="bar-value"
            >
              {formatPositions(withLevyValue)}
            </text>
          </>
        )}
        <text x="145" y="192" textAnchor="middle" className="bar-axis-label">
          No new levy
        </text>
        <text x="255" y="192" textAnchor="middle" className="bar-axis-label">
          With a levy
        </text>
      </svg>
      <ul className="chart-legend" aria-hidden="true">
        <li>
          <span className="swatch swatch-no-levy" /> No new levy
        </li>
        <li>
          <span className="swatch swatch-with-levy" /> With a levy
        </li>
      </ul>
    </figure>
  );
}
