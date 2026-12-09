export type SimulatorStatus = "pending" | "validated";

export type ScenarioKey = "noLevy" | "withLevy";

export type ScenarioOutcomes = {
  /** Gross positions displaced in the illustrative sector. */
  positionsDisplaced: number;
  /** Worker income including replacement transfers/earnings, GBP. */
  workerIncomeIncludingReplacement: number;
  /** Firm profit after any levy, GBP. */
  firmProfitAfterLevy: number;
  /** Gross levy receipts, GBP. */
  grossLevyReceipts: number;
};

export type GridPoint = {
  /** Annual levy in GBP per automated position. */
  levyPerAutomatedPosition: number;
  /** Share of displaced worker income replaced (0–1). Held constant across both policies. */
  incomeReplacementShare: number;
  scenarios: Record<ScenarioKey, ScenarioOutcomes>;
};

export type ControlSpec = {
  id: string;
  label: string;
  unit: "GBP" | "share";
  min: number;
  max: number;
  step: number;
  default: number;
};

export type TaxedCorrectiveOutcomes = ScenarioOutcomes & {
  automationRate: number;
};

export type ReplacementBenchmark = {
  incomeReplacementShare: number;
  untaxedAutomationRate: number;
  cooperativeAutomationRate: number;
  cooperativePositionsDisplaced: number;
  cooperativeOperatingProfitAggregate: number;
  correctiveLevyPerAutomatedPosition: number;
  taxedAtCorrective: TaxedCorrectiveOutcomes;
};

export type UkSimulatorExport = {
  version: string;
  status: SimulatorStatus;
  validatedAt?: string;
  engine?: {
    name: string;
    revision?: string;
    checksPassed: boolean;
  };
  source?: {
    paper: string;
    arxiv: string;
    url: string;
    modelVersion: string;
    priceYear: number;
    currency: "GBP";
    period: string;
  };
  sector: {
    id: string;
    label: string;
    description: string;
  };
  units: {
    currency: "GBP";
    currencySymbol: "£";
    positionsLabel: string;
    periodLabel: string;
    priceYear?: number;
  };
  parameters?: Record<string, number | string>;
  assumptions: {
    synthetic: true;
    headline: string;
    items: string[];
  };
  methodology: {
    summary: string;
    details: string;
  };
  controls: {
    levyPerAutomatedPosition: ControlSpec;
    incomeReplacementShare: ControlSpec;
  };
  /** Exact cooperative / corrective outcomes per income-replacement setting. */
  replacementBenchmarks?: ReplacementBenchmark[];
  grid: GridPoint[];
};

export type SimulatorManifest = {
  status: SimulatorStatus;
  currentVersion: string | null;
  exportPath: string | null;
  note: string;
};

export type ActiveComparison = {
  levyPerAutomatedPosition: number;
  incomeReplacementShare: number;
  noLevy: ScenarioOutcomes;
  withLevy: ScenarioOutcomes;
  cooperativePositionsDisplaced: number | null;
  cooperativeOperatingProfitAggregate: number | null;
  levySource: "grid" | "corrective";
};
