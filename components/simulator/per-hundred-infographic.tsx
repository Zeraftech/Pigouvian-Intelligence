"use client";

import {
  formatPerHundredLabel,
  formatPositions,
} from "@/lib/simulator/format";

type PerHundredInfographicProps = {
  noLevyRate: number | null;
  withLevyRate: number | null;
  noLevyPositions: number | null;
  withLevyPositions: number | null;
  levyPerAutomatedPosition: number | null;
  pending?: boolean;
};

function takeawayText(
  levy: number,
  noLevyPositions: number,
  withLevyPositions: number,
): string {
  if (levy === 0) {
    return "Both scenarios show the same displacement at £0.";
  }
  const difference = noLevyPositions - withLevyPositions;
  if (difference === 0) {
    return "Both scenarios show the same sector-wide displacement at this levy.";
  }
  if (difference > 0) {
    return `${formatPositions(difference)} fewer positions displaced across the illustrative sector.`;
  }
  return `${formatPositions(-difference)} more positions displaced across the illustrative sector.`;
}

function StripRow({
  label,
  rate,
  tone,
}: {
  label: string;
  rate: number;
  tone: "no-levy" | "with-levy";
}) {
  const fill = Math.min(1, Math.max(0, rate));
  return (
    <div className="per-hundred-row">
      <span className="per-hundred-row-label">{label}</span>
      <div
        className="per-hundred-track"
        role="img"
        aria-label={`${label}: ${formatPerHundredLabel(rate)}`}
      >
        <span
          className={`per-hundred-fill per-hundred-fill-${tone}`}
          style={{ transform: `scaleX(${fill})` }}
          data-fill={String(fill)}
        />
      </div>
      <span className="per-hundred-row-value">{formatPerHundredLabel(rate)}</span>
    </div>
  );
}

export function PerHundredInfographic({
  noLevyRate,
  withLevyRate,
  noLevyPositions,
  withLevyPositions,
  levyPerAutomatedPosition,
  pending = false,
}: PerHundredInfographicProps) {
  const ready =
    !pending &&
    noLevyRate != null &&
    withLevyRate != null &&
    noLevyPositions != null &&
    withLevyPositions != null &&
    levyPerAutomatedPosition != null;

  return (
    <div className="per-hundred" aria-labelledby="per-hundred-heading">
      <h3 id="per-hundred-heading" className="per-hundred-title">
        Out of every 100 starting positions
      </h3>
      {ready ? (
        <>
          <div className="per-hundred-rows">
            <StripRow
              label="No new levy"
              rate={noLevyRate}
              tone="no-levy"
            />
            <StripRow
              label="With a levy"
              rate={withLevyRate}
              tone="with-levy"
            />
          </div>
          <p className="per-hundred-takeaway" aria-live="polite">
            {takeawayText(
              levyPerAutomatedPosition,
              noLevyPositions,
              withLevyPositions,
            )}
          </p>
        </>
      ) : (
        <p className="per-hundred-pending">
          Per-100 comparison appears once a validated export is ready.
        </p>
      )}
    </div>
  );
}
