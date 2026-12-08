import type {
  ActiveComparison,
  ControlSpec,
  GridPoint,
  UkSimulatorExport,
} from "@/lib/simulator/types";

export function snapToGrid(value: number, control: ControlSpec): number {
  const clamped = Math.min(control.max, Math.max(control.min, value));
  const steps = Math.round((clamped - control.min) / control.step);
  const snapped = control.min + steps * control.step;
  const precision = control.unit === "share" ? 1e6 : 1;
  return Math.round(snapped * precision) / precision;
}

export function findGridPoint(
  grid: GridPoint[],
  levyPerAutomatedPosition: number,
  incomeReplacementShare: number,
): GridPoint | undefined {
  return grid.find(
    (point) =>
      point.levyPerAutomatedPosition === levyPerAutomatedPosition &&
      point.incomeReplacementShare === incomeReplacementShare,
  );
}

export function buildComparison(
  exportData: UkSimulatorExport,
  levyPerAutomatedPosition: number,
  incomeReplacementShare: number,
): ActiveComparison | null {
  const levy = snapToGrid(
    levyPerAutomatedPosition,
    exportData.controls.levyPerAutomatedPosition,
  );
  const replacement = snapToGrid(
    incomeReplacementShare,
    exportData.controls.incomeReplacementShare,
  );
  const point = findGridPoint(exportData.grid, levy, replacement);
  if (!point) {
    return null;
  }

  return {
    levyPerAutomatedPosition: levy,
    incomeReplacementShare: replacement,
    noLevy: point.scenarios.noLevy,
    withLevy: point.scenarios.withLevy,
  };
}

/** Validates that zero-levy grid points are identical across scenarios. */
export function assertZeroLevyIdentity(exportData: UkSimulatorExport): string[] {
  const errors: string[] = [];
  for (const point of exportData.grid) {
    if (point.levyPerAutomatedPosition !== 0) {
      continue;
    }
    const a = point.scenarios.noLevy;
    const b = point.scenarios.withLevy;
    const keys: (keyof typeof a)[] = [
      "positionsDisplaced",
      "workerIncomeIncludingReplacement",
      "firmProfitAfterLevy",
      "grossLevyReceipts",
    ];
    for (const key of keys) {
      if (a[key] !== b[key]) {
        errors.push(
          `Zero levy mismatch at replacement=${point.incomeReplacementShare}: ${key} (${a[key]} vs ${b[key]})`,
        );
      }
    }
  }
  return errors;
}
