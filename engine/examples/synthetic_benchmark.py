#!/usr/bin/env python3
"""Worked synthetic benchmark for the Phase 1 equilibrium engine.

Label: SYNTHETIC mathematical fixture — not a UK forecast or proposed tax rate.
Currency: annual GBP in 2026 prices. Period: one year.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from pigouvian_intelligence import ModelParameters, compare_allocations, corrective_levy


def main() -> int:
    params = ModelParameters(
        N=20,
        L=5_000,
        w=40_000,
        c=30_000,
        k=12_000,
        lambda_=0.20,
        eta=0.25,
        A=4_000_000_000,
        tau=0.0,
    )
    tau_star = corrective_levy(params)
    report = compare_allocations(params, tau=tau_star)

    print("Pigouvian Intelligence — Phase 1 synthetic benchmark")
    print("Source: Falk & Tsoukalas, The AI Layoff Trap, arXiv:2603.20617v4")
    print("Label: SYNTHETIC (not a UK forecast)")
    print()
    print(f"N={params.N}, L={params.L}, w={params.w}, c={params.c}, k={params.k}")
    print(
        f"lambda={params.lambda_}, eta={params.eta}, A={params.A:,.0f}, "
        f"tau*={tau_star:,.0f}"
    )
    print()
    print(f"sector positions     = {report.derived['sector_positions']:,.0f}")
    print(f"s                    = {report.derived['s']:,.0f}")
    print(f"ell                  = {report.derived['ell']:,.0f}")
    print(f"untaxed Nash rate    = {report.untaxed_nash.automation_rate:.10%}")
    print(f"cooperative rate     = {report.cooperation.automation_rate:.10%}")
    print(f"corrective levy      = GBP {tau_star:,.0f} / automated position / year")
    print(f"Nash under tau*      = {report.taxed_nash.automation_rate:.10%}")
    print(
        "untaxed displacement = "
        f"{report.untaxed_nash.gross_displaced_positions_aggregate:,.6f}"
    )
    print(
        "corrected displacement = "
        f"{report.taxed_nash.gross_displaced_positions_aggregate:,.6f}"
    )
    avoided = (
        report.untaxed_nash.gross_displaced_positions_aggregate
        - report.taxed_nash.gross_displaced_positions_aggregate
    )
    print(f"displacement avoided = {avoided:,.6f}")
    print(f"gross levy receipts  = GBP {report.taxed_nash.gross_levy_receipts:,.0f}")
    print(
        "coop operating gain vs untaxed Nash (aggregate) = "
        f"GBP {report.cooperative_operating_profit_gain_vs_untaxed_nash:,.2f}"
    )
    print(
        "corrected after-levy aggregate profit = "
        f"GBP {report.taxed_nash.after_levy_profit_aggregate:,.2f}"
    )
    print(
        "  (= cooperative operating profit "
        f"{report.cooperation.operating_profit_aggregate:,.2f} "
        f"- receipts {report.taxed_nash.gross_levy_receipts:,.0f})"
    )
    print()
    print("JSON summary:")
    print(json.dumps(report.as_dict(), indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
