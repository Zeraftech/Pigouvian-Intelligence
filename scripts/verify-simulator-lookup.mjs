import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadJson(relativePath) {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8"));
}

function snapToGrid(value, control) {
  const clamped = Math.min(control.max, Math.max(control.min, value));
  const steps = Math.round((clamped - control.min) / control.step);
  const snapped = control.min + steps * control.step;
  const precision = control.unit === "share" ? 1e6 : 1;
  return Math.round(snapped * precision) / precision;
}

function findPoint(grid, levy, replacement) {
  return grid.find(
    (point) =>
      point.levyPerAutomatedPosition === levy &&
      point.incomeReplacementShare === replacement,
  );
}

function assertZeroLevyIdentity(grid, label, failures) {
  for (const point of grid) {
    if (point.levyPerAutomatedPosition !== 0) continue;
    for (const key of Object.keys(point.scenarios.noLevy)) {
      if (point.scenarios.noLevy[key] !== point.scenarios.withLevy[key]) {
        failures.push(
          `${label}: zero levy mismatch at replacement=${point.incomeReplacementShare}: ${key}`,
        );
      }
    }
  }
}

const failures = [];

// --- Fixture checks (lookup behaviour) ---
const fixture = loadJson("lib/simulator/__fixtures__/validated-export.json");
assertZeroLevyIdentity(fixture.grid, "fixture", failures);

const fixtureLevy = fixture.controls.levyPerAutomatedPosition;
const fixtureReplacement = fixture.controls.incomeReplacementShare;
const snappedLevy = snapToGrid(1250, fixtureLevy);
const snappedReplacement = snapToGrid(0.27, fixtureReplacement);
if (snappedLevy !== 1000) {
  failures.push(`Expected levy snap 1250 -> 1000, got ${snappedLevy}`);
}
if (snappedReplacement !== 0.3) {
  failures.push(
    `Expected replacement snap 0.27 -> 0.3, got ${snappedReplacement}`,
  );
}

const baseline = findPoint(fixture.grid, 0, 0.3);
const taxed = findPoint(fixture.grid, 1000, 0.3);
if (!baseline || !taxed) {
  failures.push("Missing expected fixture grid points");
} else {
  if (
    baseline.scenarios.noLevy.positionsDisplaced ===
    taxed.scenarios.withLevy.positionsDisplaced
  ) {
    failures.push(
      "Levy slider should change with-levy positions relative to the zero-levy point",
    );
  }
  if (
    taxed.scenarios.noLevy.grossLevyReceipts !== 0 ||
    taxed.scenarios.withLevy.grossLevyReceipts <= 0
  ) {
    failures.push("With-levy receipts should respond to a positive levy");
  }
}

// --- Public export checks ---
const manifest = loadJson("public/data/uk-simulator/manifest.json");
if (manifest.status !== "validated" || !manifest.exportPath) {
  failures.push("Public manifest must be validated with an exportPath");
} else {
  // Manifest path is /data/... which maps to public/data/...
  const publicExport = loadJson(
    join("public", manifest.exportPath.replace(/^\//, "")),
  );

  if (publicExport.status !== "validated" || !publicExport.engine?.checksPassed) {
    failures.push("Public export must be validated with engine.checksPassed");
  }

  assertZeroLevyIdentity(publicExport.grid, "public export", failures);

  const levyControl = publicExport.controls.levyPerAutomatedPosition;
  const replacementControl = publicExport.controls.incomeReplacementShare;

  if (replacementControl.default !== 0.25) {
    failures.push(
      `Expected default income replacement 0.25, got ${replacementControl.default}`,
    );
  }
  if (levyControl.default !== 0) {
    failures.push(`Expected default levy 0, got ${levyControl.default}`);
  }

  // Same income replacement within each point (structural).
  for (const point of publicExport.grid) {
    if (
      typeof point.incomeReplacementShare !== "number" ||
      !point.scenarios?.noLevy ||
      !point.scenarios?.withLevy
    ) {
      failures.push("Malformed grid point");
      break;
    }
  }

  const bench = (publicExport.replacementBenchmarks || []).find(
    (entry) => entry.incomeReplacementShare === 0.25,
  );
  if (!bench) {
    failures.push("Missing 25% income-replacement benchmark");
  } else {
    const untaxedPct = bench.untaxedAutomationRate * 100;
    const coopPct = bench.cooperativeAutomationRate * 100;
    if (Math.abs(untaxedPct - 80.8333333333) > 1e-6) {
      failures.push(`Expected ~80.83% untaxed automation, got ${untaxedPct}`);
    }
    if (Math.abs(coopPct - 100 / 3) > 1e-6) {
      failures.push(`Expected ~33.33% cooperative automation, got ${coopPct}`);
    }
    if (Math.abs(bench.correctiveLevyPerAutomatedPosition - 5700) > 1e-6) {
      failures.push(
        `Expected £5700 corrective levy, got ${bench.correctiveLevyPerAutomatedPosition}`,
      );
    }
    if (Math.abs(bench.taxedAtCorrective.grossLevyReceipts - 190_000_000) > 1e-2) {
      failures.push(
        `Expected £190m receipts, got ${bench.taxedAtCorrective.grossLevyReceipts}`,
      );
    }
    if (
      Math.abs(
        bench.taxedAtCorrective.positionsDisplaced -
          bench.cooperativePositionsDisplaced,
      ) > 1e-6
    ) {
      failures.push(
        "Corrective taxed displacement must match cooperative benchmark",
      );
    }
    // Between slider ticks.
    const step = levyControl.step;
    const tau = bench.correctiveLevyPerAutomatedPosition;
    if (Math.abs(tau / step - Math.round(tau / step)) < 1e-9) {
      failures.push("Corrective levy should fall between slider ticks");
    }
  }

  // Reset defaults exist on the grid.
  const defaultPoint = findPoint(
    publicExport.grid,
    levyControl.default,
    replacementControl.default,
  );
  if (!defaultPoint) {
    failures.push("Default control settings missing from public grid");
  }

  // Corner/interior presence via benchmarks at eta=0, 0.25, 1.
  for (const eta of [0, 0.25, 1]) {
    const entry = (publicExport.replacementBenchmarks || []).find(
      (b) => b.incomeReplacementShare === eta,
    );
    if (!entry) {
      failures.push(`Missing benchmark at eta=${eta}`);
      continue;
    }
    if (
      Math.abs(
        entry.taxedAtCorrective.positionsDisplaced -
          entry.cooperativePositionsDisplaced,
      ) > 1e-6
    ) {
      failures.push(`Corrective mismatch at eta=${eta}`);
    }
  }
}

if (failures.length) {
  console.error("Simulator lookup verification failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  "Simulator lookup verification passed (fixture + public export: zero-levy identity, snapping, defaults, 25% benchmark, corrective between ticks).",
);
