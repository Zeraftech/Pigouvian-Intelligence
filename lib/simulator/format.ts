export function formatPositions(value: number): string {
  return new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatGbp(value: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatShare(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function formatLevyControl(value: number): string {
  return formatGbp(value);
}

/** Round an automation rate (0–1) for “About N displaced per 100” labels. */
export function formatPerHundredLabel(rate: number): string {
  const perHundred = Math.round(rate * 100);
  return `About ${perHundred} displaced per 100`;
}

/** Sector starting positions N × L from the validated export parameters. */
export function totalStartingPositions(
  parameters: Record<string, number | string> | undefined,
): number | null {
  if (!parameters) return null;
  const n = parameters.N;
  const l = parameters.L;
  if (typeof n !== "number" || typeof l !== "number" || n <= 0 || l <= 0) {
    return null;
  }
  return n * l;
}

export function automationRateFromPositions(
  positionsDisplaced: number,
  totalPositions: number,
): number {
  if (totalPositions <= 0) return 0;
  return positionsDisplaced / totalPositions;
}
