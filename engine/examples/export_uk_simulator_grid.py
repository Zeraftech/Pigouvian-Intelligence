#!/usr/bin/env python3
"""Generate the versioned UK Simulator static JSON from the Phase 1 engine.

Reproducible command (from repository root):

    PYTHONPATH=engine python3 engine/examples/export_uk_simulator_grid.py

Writes:
  - public/data/uk-simulator/v1.json
  - public/data/uk-simulator/manifest.json  (status=validated after checks)

Numerical results come only from pigouvian_intelligence. Values are written at
full float precision; the browser formats for display and does not interpolate.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from pigouvian_intelligence import (  # noqa: E402
    ModelParameters,
    compare_allocations,
    cooperative_rate,
    corrective_levy,
    taxed_nash_rate,
    untaxed_nash_rate,
)
from pigouvian_intelligence.accounting import sector_accounts  # noqa: E402

EXPORT_VERSION = "1.0.0"
EXPORT_RELATIVE = Path("public/data/uk-simulator/v1.json")
MANIFEST_RELATIVE = Path("public/data/uk-simulator/manifest.json")

# Documented synthetic UK sector (annual GBP, 2026 prices).
BASE = dict(
    N=20,
    L=5_000.0,
    w=40_000.0,
    c=30_000.0,
    k=12_000.0,
    lambda_=0.20,
    A=4_000_000_000.0,
)

LEVY_CONTROL = dict(
    id="levy",
    label="Annual levy per automated position",
    unit="GBP",
    min=0,
    max=10_000,
    step=500,
    default=0,
)

REPLACEMENT_CONTROL = dict(
    id="replacement",
    label="Share of displaced wage income replaced",
    unit="share",
    min=0.0,
    max=1.0,
    step=0.05,
    default=0.25,
)


def _frange(start: float, stop: float, step: float) -> list[float]:
    values: list[float] = []
    n = int(round((stop - start) / step))
    for i in range(n + 1):
        value = start + i * step
        if value > stop + 1e-12:
            break
        # Keep share values on a stable decimal lattice.
        values.append(round(value, 10))
    if values[-1] != stop:
        values.append(float(stop))
    return values


def _clean_float(value: float) -> float:
    """Drop binary float dust while preserving non-integer precision."""
    if not math.isfinite(value):
        raise ValueError(f"non-finite export value: {value!r}")
    # Exact integers (common for GBP totals at synthetic benchmarks).
    nearest = round(value)
    if abs(value - nearest) <= 1e-9 * max(1.0, abs(value)):
        return float(nearest)
    return float(value)


def _outcomes(accounts) -> dict[str, float]:
    return {
        "positionsDisplaced": _clean_float(
            accounts.gross_displaced_positions_aggregate
        ),
        "workerIncomeIncludingReplacement": _clean_float(accounts.worker_income),
        "firmProfitAfterLevy": _clean_float(accounts.after_levy_profit_aggregate),
        "grossLevyReceipts": _clean_float(accounts.gross_levy_receipts),
    }


def _params(eta: float) -> ModelParameters:
    return ModelParameters(**BASE, eta=eta, tau=0.0)


def build_export(*, validated_at: str | None = None) -> dict:
    stamp = validated_at or datetime.now(timezone.utc).strftime(
        "%Y-%m-%dT%H:%M:%S.%fZ"
    )
    levies = _frange(
        LEVY_CONTROL["min"], LEVY_CONTROL["max"], LEVY_CONTROL["step"]
    )
    replacements = _frange(
        REPLACEMENT_CONTROL["min"],
        REPLACEMENT_CONTROL["max"],
        REPLACEMENT_CONTROL["step"],
    )

    grid: list[dict] = []
    benchmarks: list[dict] = []

    for eta in replacements:
        params = _params(eta)
        untaxed_alpha = untaxed_nash_rate(params)
        coop_alpha = cooperative_rate(params)
        tau_star = corrective_levy(params)
        untaxed_accounts = sector_accounts(params, untaxed_alpha, tau=0.0)
        coop_accounts = sector_accounts(params, coop_alpha, tau=0.0)
        taxed_corrective = sector_accounts(params, coop_alpha, tau=tau_star)
        # Taxed Nash at tau* equals cooperative rate under Prop. 5 with clipping.
        assert math.isclose(
            taxed_nash_rate(params, tau=tau_star), coop_alpha, rel_tol=0, abs_tol=1e-12
        )

        benchmarks.append(
            {
                "incomeReplacementShare": eta,
                "untaxedAutomationRate": untaxed_alpha,
                "cooperativeAutomationRate": coop_alpha,
                "cooperativePositionsDisplaced": _clean_float(
                    coop_accounts.gross_displaced_positions_aggregate
                ),
                "cooperativeOperatingProfitAggregate": _clean_float(
                    coop_accounts.operating_profit_aggregate
                ),
                "correctiveLevyPerAutomatedPosition": _clean_float(tau_star),
                "taxedAtCorrective": {
                    **_outcomes(taxed_corrective),
                    "automationRate": taxed_nash_rate(params, tau=tau_star),
                },
            }
        )

        for levy in levies:
            taxed_alpha = taxed_nash_rate(params, tau=levy)
            no_levy = _outcomes(untaxed_accounts)
            with_levy = _outcomes(sector_accounts(params, taxed_alpha, tau=levy))
            grid.append(
                {
                    "levyPerAutomatedPosition": _clean_float(levy),
                    "incomeReplacementShare": eta,
                    "scenarios": {
                        "noLevy": no_levy,
                        "withLevy": with_levy,
                    },
                }
            )

    # Built-in validation before publishing.
    errors = validate_export_payload(grid, benchmarks, replacements, levies)
    if errors:
        raise SystemExit(
            "Export validation failed:\n" + "\n".join(f"- {e}" for e in errors)
        )

    return {
        "version": EXPORT_VERSION,
        "status": "validated",
        "validatedAt": stamp,
        "engine": {
            "name": "pigouvian_intelligence",
            "revision": "phase-1-symmetric-baseline",
            "checksPassed": True,
        },
        "source": {
            "paper": "Brett Hemenway Falk and Gerry Tsoukalas, The AI Layoff Trap",
            "arxiv": "2603.20617v4",
            "url": "https://arxiv.org/abs/2603.20617v4",
            "modelVersion": "phase-1-symmetric-baseline",
            "priceYear": 2026,
            "currency": "GBP",
            "period": "annual",
        },
        "sector": {
            "id": "illustrative-uk-sector-synthetic",
            "label": "Illustrative UK sector · synthetic assumptions",
            "description": (
                "A single synthetic UK sector that uses the Phase 1 "
                "synthetic benchmark assumptions. Not a forecast of a named "
                "industry and not a proposed tax rate."
            ),
        },
        "units": {
            "currency": "GBP",
            "currencySymbol": "£",
            "positionsLabel": "gross positions",
            "periodLabel": "annual",
            "priceYear": 2026,
        },
        "parameters": {
            "N": BASE["N"],
            "L": BASE["L"],
            "w": BASE["w"],
            "c": BASE["c"],
            "k": BASE["k"],
            "lambda": BASE["lambda_"],
            "A": BASE["A"],
            "note": (
                "eta varies with the income-replacement control; "
                "tau varies with the levy control or the corrective button."
            ),
        },
        "assumptions": {
            "synthetic": True,
            "headline": "Illustrative UK sector · synthetic assumptions",
            "items": [
                "Fixed firm count N = 20 with common output per firm.",
                "Exogenous wages and exogenous income replacement; eta is not a re-employment rate.",
                "Gross positions displaced are one-to-one task-position equivalents, not net employment loss.",
                "Price clears demand with fixed total output; annual GBP in 2026 prices.",
                "Cooperative benchmark maximises firms’ combined operating profit (before levy).",
                "Matching cooperative displacement under a levy does not restore cooperative after-levy profit without a separate rebate.",
                "Frictionless case k = 0, firm heterogeneity, endogenous recycling and UK calibration are out of scope.",
            ],
        },
        "methodology": {
            "summary": (
                "Both policy outcomes are symmetric Nash equilibria of the "
                "Falk–Tsoukalas demand-externality game. Each firm captures the "
                "full labour-cost saving from automation but bears only a 1/N "
                "share of the sector demand loss it creates."
            ),
            "details": (
                "The cooperative benchmark is the common automation rate that "
                "maximises aggregate firm operating profit. A Pigouvian levy "
                "equal to the uninternalized demand loss per automated position "
                "implements that rate in the Phase 1 model. Source: The AI Layoff "
                "Trap, arXiv:2603.20617v4."
            ),
        },
        "controls": {
            "levyPerAutomatedPosition": LEVY_CONTROL,
            "incomeReplacementShare": REPLACEMENT_CONTROL,
        },
        "replacementBenchmarks": benchmarks,
        "grid": grid,
    }


def validate_export_payload(
    grid: list[dict],
    benchmarks: list[dict],
    replacements: list[float],
    levies: list[float],
) -> list[str]:
    errors: list[str] = []
    expected_points = len(replacements) * len(levies)
    if len(grid) != expected_points:
        errors.append(f"grid length {len(grid)} != {expected_points}")

    # Zero-levy identity.
    for point in grid:
        if point["levyPerAutomatedPosition"] != 0:
            continue
        a = point["scenarios"]["noLevy"]
        b = point["scenarios"]["withLevy"]
        for key in a:
            if a[key] != b[key]:
                errors.append(
                    f"zero-levy mismatch at eta={point['incomeReplacementShare']}: {key}"
                )

    # Default replacement present; 25% benchmark values.
    default_eta = REPLACEMENT_CONTROL["default"]
    bench = next(
        (b for b in benchmarks if b["incomeReplacementShare"] == default_eta),
        None,
    )
    if bench is None:
        errors.append("missing default 25% income-replacement benchmark")
    else:
        expected_untaxed = 97.0 / 120.0
        expected_coop = 1.0 / 3.0
        expected_tau = 5_700.0
        expected_receipts = 190_000_000.0
        if not math.isclose(bench["untaxedAutomationRate"], expected_untaxed, rel_tol=0, abs_tol=1e-12):
            errors.append(
                f"untaxed rate at 25% replacement: {bench['untaxedAutomationRate']}"
            )
        if not math.isclose(
            bench["cooperativeAutomationRate"], expected_coop, rel_tol=0, abs_tol=1e-12
        ):
            errors.append(
                f"cooperative rate at 25%: {bench['cooperativeAutomationRate']}"
            )
        if not math.isclose(
            bench["correctiveLevyPerAutomatedPosition"],
            expected_tau,
            rel_tol=0,
            abs_tol=1e-9,
        ):
            errors.append(
                f"corrective levy at 25%: {bench['correctiveLevyPerAutomatedPosition']}"
            )
        if not math.isclose(
            bench["taxedAtCorrective"]["grossLevyReceipts"],
            expected_receipts,
            rel_tol=0,
            abs_tol=1e-4,
        ):
            errors.append(
                f"corrective receipts at 25%: {bench['taxedAtCorrective']['grossLevyReceipts']}"
            )
        # Corrective levy is between slider ticks for the default case.
        step = LEVY_CONTROL["step"]
        tau = bench["correctiveLevyPerAutomatedPosition"]
        if abs(tau / step - round(tau / step)) < 1e-12:
            errors.append("expected default corrective levy to fall between slider ticks")

    # Same income replacement within each grid point's scenarios (by construction).
    for point in grid:
        if point["incomeReplacementShare"] not in replacements:
            errors.append(f"unexpected eta {point['incomeReplacementShare']}")

    return errors


def write_export(payload: dict, repo_root: Path) -> tuple[Path, Path, str]:
    export_path = repo_root / EXPORT_RELATIVE
    manifest_path = repo_root / MANIFEST_RELATIVE
    export_path.parent.mkdir(parents=True, exist_ok=True)

    # Stable JSON for reproducibility checks (canonical separators, sorted keys).
    text = json.dumps(payload, indent=2, sort_keys=True) + "\n"
    export_path.write_text(text, encoding="utf-8")
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()

    manifest = {
        "status": "validated",
        "currentVersion": payload["version"],
        "exportPath": f"/data/uk-simulator/v1.json",
        "note": (
            "Validated Phase 1 Python engine export for the illustrative UK "
            "sector synthetic benchmark (arXiv:2603.20617v4)."
        ),
    }
    manifest_path.write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return export_path, manifest_path, digest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=REPO,
        help="Repository root (default: inferred from this file)",
    )
    parser.add_argument(
        "--validated-at",
        default=None,
        help="Optional fixed ISO timestamp for reproducible exports",
    )
    args = parser.parse_args(argv)

    # Freeze timestamp for bit-identical regeneration when requested.
    stamp = args.validated_at or "2026-12-09T00:00:00.000Z"
    payload = build_export(validated_at=stamp)
    export_path, manifest_path, digest = write_export(payload, args.repo_root.resolve())

    # Spot-check compare_allocations at default settings.
    report = compare_allocations(_params(0.25), tau=5_700.0)
    print(f"Wrote {export_path}")
    print(f"Wrote {manifest_path}")
    print(f"sha256={digest}")
    print(
        "default check: untaxed="
        f"{report.untaxed_nash.automation_rate:.10%}, "
        f"taxed={report.taxed_nash.automation_rate:.10%}, "
        f"receipts={report.taxed_nash.gross_levy_receipts:,.0f}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
