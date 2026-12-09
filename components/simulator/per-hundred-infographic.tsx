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

function takeawayLines(
  levy: number,
  noLevyPositions: number,
  withLevyPositions: number,
  cooperativePositions: number | null | undefined,
): string[] {
  const lines: string[] = [];
  if (levy === 0) {
    lines.push("Both scenarios show the same displacement at £0.");
  } else {
    const difference = noLevyPositions - withLevyPositions;
    if (difference === 0) {
      lines.push(
        "Both scenarios show the same sector-wide displacement at this levy.",
      );
    } else if (difference > 0) {
      lines.push(
        `${formatPositions(difference)} fewer positions displaced across the illustrative sector.`,
      );
    } else {
      lines.push(
        `${formatPositions(-difference)} more positions displaced across the illustrative sector.`,
      );
    }
  }
  if (matchesCooperative(withLevyPositions, cooperativePositions)) {
    lines.push("Matches the cooperative benchmark");
  }
  return lines;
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
    ? takeawayLines(
        levyPerAutomatedPosition,
        noLevyPositions,
        withLevyPositions,
        cooperativePositionsDisplaced,
      )
    : [];

  return (
    <div className="per-hundred" aria-labelledby="per-hundred-heading">
      <h3 id="per-hundred-heading" className="per-hundred-title">
        Out of every 100 starting positions
      </h3>
      {ready ? (
        <>
          <div className="per-hundred-rows">
            <StripRow label="No new levy" rate={noLevyRate} tone="no-levy" />
            <StripRow
              label="With a levy"
              rate={withLevyRate}
              tone="with-levy"
            />
          </div>
          <div className="per-hundred-takeaway" aria-live="polite">
            {takeaway.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </>
      ) : (
        <p className="per-hundred-pending">
          Per-100 comparison appears once a validated export is ready.
        </p>
      )}
    </div>
  );
}
