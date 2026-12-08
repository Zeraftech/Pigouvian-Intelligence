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
