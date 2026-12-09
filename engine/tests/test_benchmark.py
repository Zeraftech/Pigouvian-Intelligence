"""Mandatory synthetic benchmark and paper illustrative interior comparison."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

_ENGINE_ROOT = Path(__file__).resolve().parents[1]
if str(_ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(_ENGINE_ROOT))

from pigouvian_intelligence import (
    ModelParameters,
    compare_allocations,
    cooperative_rate,
    corrective_levy,
    taxed_nash_rate,
    untaxed_nash_rate,
)
from pigouvian_intelligence.accounting import sector_accounts

from support import (  # noqa: E402
    EXPECTED,
    SYNTHETIC,
    TOL_GBP,
    TOL_POSITIONS,
    TOL_RATE,
    assert_close,
)


class SyntheticBenchmarkTests(unittest.TestCase):
    def test_derived_primitives(self) -> None:
        p = SYNTHETIC
        assert_close(p.sector_positions, EXPECTED["sector_positions"], tol=TOL_POSITIONS)
        assert_close(p.s, EXPECTED["s"], tol=TOL_GBP)
        assert_close(p.ell, EXPECTED["ell"], tol=TOL_GBP)

    def test_rates_and_levy(self) -> None:
        p = SYNTHETIC
        assert_close(untaxed_nash_rate(p), EXPECTED["untaxed_nash"], tol=TOL_RATE)
        assert_close(cooperative_rate(p), EXPECTED["cooperative"], tol=TOL_RATE)
        assert_close(corrective_levy(p), EXPECTED["corrective_levy"], tol=TOL_GBP)
        assert_close(
            taxed_nash_rate(p, tau=EXPECTED["corrective_levy"]),
            EXPECTED["taxed_nash"],
            tol=TOL_RATE,
        )

    def test_displacement_and_receipts(self) -> None:
        p = SYNTHETIC
        report = compare_allocations(p, tau=EXPECTED["corrective_levy"])
        assert_close(
            report.untaxed_nash.gross_displaced_positions_aggregate,
            EXPECTED["untaxed_gross_displacement"],
            tol=TOL_POSITIONS,
        )
        assert_close(
            report.taxed_nash.gross_displaced_positions_aggregate,
            EXPECTED["corrected_gross_displacement"],
            tol=TOL_POSITIONS,
        )
        avoided = (
            report.untaxed_nash.gross_displaced_positions_aggregate
            - report.taxed_nash.gross_displaced_positions_aggregate
        )
        assert_close(avoided, EXPECTED["gross_displacement_avoided"], tol=TOL_POSITIONS)
        assert_close(
            report.taxed_nash.gross_levy_receipts,
            EXPECTED["corrected_gross_levy_receipts"],
            tol=TOL_GBP,
        )

    def test_corrected_after_levy_profit_identity(self) -> None:
        p = SYNTHETIC
        report = compare_allocations(p, tau=EXPECTED["corrective_levy"])
        expected_after = (
            report.cooperation.operating_profit_aggregate
            - EXPECTED["corrected_gross_levy_receipts"]
        )
        assert_close(
            report.taxed_nash.after_levy_profit_aggregate,
            expected_after,
            tol=TOL_GBP,
            msg="corrected after-levy aggregate profit",
        )

    def test_prop5_rebate_restores_cooperative_profit(self) -> None:
        p = SYNTHETIC
        report = compare_allocations(p, tau=EXPECTED["corrective_levy"])
        self.assertIsNotNone(report.prop5_rebate_per_firm)
        self.assertTrue(report.prop5_after_levy_plus_rebate_equals_cooperative)
        restored = (
            report.taxed_nash.after_levy_profit_per_firm + report.prop5_rebate_per_firm
        )
        assert_close(
            restored,
            report.cooperation.operating_profit_per_firm,
            tol=TOL_GBP,
        )


class IllustrativeInteriorTests(unittest.TestCase):
    """Paper §3.1 illustrative interior comparison with fixture k = 1."""

    def setUp(self) -> None:
        self.base = dict(L=1.0, w=1.0, c=0.30, k=1.0, lambda_=0.50, eta=0.30, A=1.0)

    def test_finite_n_nash_coop_and_ratio(self) -> None:
        for n in (2, 3, 5, 10, 50, 100):
            p = ModelParameters(N=n, **self.base)
            # s = 0.70, ell = 0.35
            self.assertAlmostEqual(p.s, 0.70, places=12)
            self.assertAlmostEqual(p.ell, 0.35, places=12)
            nash = untaxed_nash_rate(p)
            coop = cooperative_rate(p)
            expected_nash = 0.70 - 0.35 / n
            assert_close(nash, expected_nash, tol=TOL_RATE, msg=f"N={n} nash")
            assert_close(coop, 0.35, tol=TOL_RATE, msg=f"N={n} coop")
            ratio = nash / coop
            assert_close(ratio, 2.0 - 1.0 / n, tol=TOL_RATE, msg=f"N={n} ratio")

    def test_large_n_approaches_factor_of_two(self) -> None:
        p = ModelParameters(N=10_000, **self.base)
        ratio = untaxed_nash_rate(p) / cooperative_rate(p)
        assert_close(ratio, 2.0 - 1.0 / 10_000, tol=1e-10)


class DeterminismTests(unittest.TestCase):
    def test_repeatability(self) -> None:
        p = SYNTHETIC
        a = compare_allocations(p, tau=corrective_levy(p)).as_dict()
        b = compare_allocations(p, tau=corrective_levy(p)).as_dict()
        self.assertEqual(a, b)

    def test_symmetric_path_avoids_length_n_arrays(self) -> None:
        # Smoke check: sector_accounts returns scalars only.
        accounts = sector_accounts(SYNTHETIC, cooperative_rate(SYNTHETIC), tau=0.0)
        for value in accounts.__dict__.values():
            self.assertFalse(isinstance(value, (list, tuple)))


if __name__ == "__main__":
    unittest.main()
