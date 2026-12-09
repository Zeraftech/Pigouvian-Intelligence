# UK Simulator static export

The browser loads precomputed results from a **versioned static JSON** file. There is no simulation API and no client-side model.

## Manifest

`manifest.json` reports whether a validated export is ready:

```json
{
  "status": "pending" | "validated",
  "currentVersion": "1.0.0" | null,
  "exportPath": "/data/uk-simulator/v1.json" | null,
  "note": "Human-readable status"
}
```

When `status` is `validated`, set `exportPath` to the versioned file and ship that file beside this README.

## Export contract

Each grid point must include outcomes for both scenarios at the same income-replacement share:

- `noLevy` — annual levy fixed at £0
- `withLevy` — annual levy equal to the point’s `levyPerAutomatedPosition`

Income replacement is held constant across both policies within a point.

**Required identity check:** every point with `levyPerAutomatedPosition === 0` must have identical outcomes for `noLevy` and `withLevy`.

Outcome fields (GBP annual unless noted):

- `positionsDisplaced` — gross positions displaced
- `workerIncomeIncludingReplacement`
- `firmProfitAfterLevy`
- `grossLevyReceipts`

Publish only after Python engine validation checks pass. Do not invent frontend numbers.

## Generate the public export

From the repository root:

```bash
npm run export:simulator
# or
PYTHONPATH=engine python3 engine/examples/export_uk_simulator_grid.py
```

This writes `v1.json` and sets `manifest.json` to `validated`. The export also
includes `replacementBenchmarks` with the cooperative allocation and the exact
model-implied corrective levy for each income-replacement setting (including
values between levy slider ticks).

Re-run the command twice with the same frozen timestamp and confirm the file
hashes match before publishing.
