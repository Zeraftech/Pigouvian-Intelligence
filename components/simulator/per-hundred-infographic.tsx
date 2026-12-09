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
  cooperativePositionsDisplaced?: number | null;
  pending?: boolean;
};

function matchesCooperative(
  withLevyPositions: number,
  cooperativePositions: number | null | undefined,
): boolean {
  if (cooperativePositions == null) return false;
  return Math.abs(withLevyPositions - cooperativePositions) <= 1e-6;
}

function displacementTakeaway(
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
  cooperativePositionsDisplaced = null,
  pending = false,
}: PerHundredInfographicProps) {
  const ready =
    !pending &&
    noLevyRate != null &&
    withLevyRate != null &&
    noLevyPositions != null &&
    withLevyPositions != null &&
    levyPerAutomatedPosition != null;

  const takeaway = ready
    ? displacementTakeaway(
        levyPerAutomatedPosition,
        noLevyPositions,
        withLevyPositions,
      )
    : null;
  const showsCooperativeMatch =
    ready &&
    matchesCooperative(withLevyPositions, cooperativePositionsDisplaced);

  return (
    <div className="per-hundred" aria-labelledby="per-hundred-heading">
      <h3 id="per-hundred-heading" className="per-hundred-title">
        Out of every 100 starting positions
      </h3>
      {ready && takeaway ? (
        <>
          <div className="per-hundred-rows">
            <StripRow label="No new levy" rate={noLevyRate} tone="no-levy" />
            <StripRow
              label="With a levy"
              rate={withLevyRate}
              tone="with-levy"
            />
          </div>
          <p className="per-hundred-takeaway" aria-live="polite">
            {takeaway}
            {showsCooperativeMatch ? (
              <>
                {" "}
                <span className="per-hundred-coop-match">
                  Matches the cooperative benchmark
                </span>
              </>
            ) : null}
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
