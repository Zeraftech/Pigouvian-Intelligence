import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = JSON.parse(
  readFileSync(
    join(root, "lib/simulator/__fixtures__/validated-export.json"),
    "utf8",
  ),
);

function snapToGrid(value, control) {
  const clamped = Math.min(control.max, Math.max(control.min, value));
  const steps = Math.round((clamped - control.min) / control.step);
  const snapped = control.min + steps * control.step;
  const precision = control.unit === "share" ? 1e6 : 1;
  return Math.round(snapped * precision) / precision;
}

function findPoint(levy, replacement) {
  return fixture.grid.find(
    (point) =>
      point.levyPerAutomatedPosition === levy &&
      point.incomeReplacementShare === replacement,
  );
}

const failures = [];

for (const point of fixture.grid) {
  if (point.levyPerAutomatedPosition !== 0) continue;
  for (const key of Object.keys(point.scenarios.noLevy)) {
    if (point.scenarios.noLevy[key] !== point.scenarios.withLevy[key]) {
      failures.push(
        `Zero levy mismatch at replacement=${point.incomeReplacementShare}: ${key}`,
      );
    }
  }
}

const levyControl = fixture.controls.levyPerAutomatedPosition;
const replacementControl = fixture.controls.incomeReplacementShare;

const snappedLevy = snapToGrid(1250, levyControl);
const snappedReplacement = snapToGrid(0.27, replacementControl);
if (snappedLevy !== 1000) {
  failures.push(`Expected levy snap 1250 -> 1000, got ${snappedLevy}`);
}
if (snappedReplacement !== 0.3) {
  failures.push(
    `Expected replacement snap 0.27 -> 0.3, got ${snappedReplacement}`,
  );
}

const baseline = findPoint(0, 0.3);
const taxed = findPoint(1000, 0.3);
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

if (failures.length) {
  console.error("Simulator lookup verification failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  "Simulator lookup verification passed (zero-levy identity, snapping, slider deltas).",
);
