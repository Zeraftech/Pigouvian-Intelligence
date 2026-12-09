import type {
  ActiveComparison,
  ControlSpec,
  GridPoint,
  ReplacementBenchmark,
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

export function findReplacementBenchmark(
  exportData: UkSimulatorExport,
  incomeReplacementShare: number,
): ReplacementBenchmark | undefined {
  const benchmarks = exportData.replacementBenchmarks ?? [];
  return benchmarks.find(
    (entry) => entry.incomeReplacementShare === incomeReplacementShare,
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

  const benchmark = findReplacementBenchmark(exportData, replacement);

  return {
    levyPerAutomatedPosition: levy,
    incomeReplacementShare: replacement,
    noLevy: point.scenarios.noLevy,
    withLevy: point.scenarios.withLevy,
    cooperativePositionsDisplaced:
      benchmark?.cooperativePositionsDisplaced ?? null,
    cooperativeOperatingProfitAggregate:
      benchmark?.cooperativeOperatingProfitAggregate ?? null,
    levySource: "grid",
  };
}

/** Exact precomputed corrective outcome for the selected income replacement. */
export function buildCorrectiveComparison(
  exportData: UkSimulatorExport,
  incomeReplacementShare: number,
): ActiveComparison | null {
  const replacement = snapToGrid(
    incomeReplacementShare,
    exportData.controls.incomeReplacementShare,
  );
  const benchmark = findReplacementBenchmark(exportData, replacement);
  const zeroLevy = findGridPoint(exportData.grid, 0, replacement);
  if (!benchmark || !zeroLevy) {
    return null;
  }

  return {
    levyPerAutomatedPosition: benchmark.correctiveLevyPerAutomatedPosition,
    incomeReplacementShare: replacement,
    noLevy: zeroLevy.scenarios.noLevy,
    withLevy: {
      positionsDisplaced: benchmark.taxedAtCorrective.positionsDisplaced,
      workerIncomeIncludingReplacement:
        benchmark.taxedAtCorrective.workerIncomeIncludingReplacement,
      firmProfitAfterLevy: benchmark.taxedAtCorrective.firmProfitAfterLevy,
      grossLevyReceipts: benchmark.taxedAtCorrective.grossLevyReceipts,
    },
    cooperativePositionsDisplaced: benchmark.cooperativePositionsDisplaced,
    cooperativeOperatingProfitAggregate:
      benchmark.cooperativeOperatingProfitAggregate,
    levySource: "corrective",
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
