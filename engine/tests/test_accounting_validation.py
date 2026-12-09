"""Accounting reconciliations, demand-share checks, and input validation."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

_ENGINE_ROOT = Path(__file__).resolve().parents[1]
if str(_ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(_ENGINE_ROOT))

from pigouvian_intelligence import (
    ModelParameters,
    ValidationError,
    compare_allocations,
    cooperative_rate,
    evaluate_allocation,
    taxed_nash_rate,
    untaxed_nash_rate,
)
from pigouvian_intelligence.accounting import (
    operating_profit_from_baseline,
    operating_profit_from_costs,
    own_demand_loss_share,
    revenue_per_firm,
    sector_accounts,
    sector_demand,
    unilateral_alpha_bar,
)

from support import SYNTHETIC, TOL_GBP, TOL_RATE, assert_close  # noqa: E402


class AccountingReconciliationTests(unittest.TestCase):
    def test_demand_price_cost_profits_and_receipts(self) -> None:
        p = SYNTHETIC
        alpha = untaxed_nash_rate(p)
        accounts = sector_accounts(p, alpha, tau=0.0)
        self.assertAlmostEqual(
            accounts.demand, p.A + p.lambda_ * accounts.worker_income, places=6
        )
        self.assertAlmostEqual(
            accounts.price, accounts.demand / accounts.total_output, places=12
        )
        self.assertAlmostEqual(
            accounts.revenue_per_firm, accounts.demand / p.N, places=6
        )
        expected_cost = p.L * ((1.0 - alpha) * p.w + alpha * p.c) + 0.5 * p.k * p.L * alpha**2
        self.assertAlmostEqual(accounts.production_cost_per_firm, expected_cost, places=6)
        self.assertAlmostEqual(
            accounts.operating_profit_per_firm,
            accounts.revenue_per_firm - accounts.production_cost_per_firm,
            places=6,
        )
        self.assertEqual(accounts.gross_levy_receipts, 0.0)

        taxed = sector_accounts(p, cooperative_rate(p), tau=5_700.0)
        self.assertAlmostEqual(
            taxed.gross_levy_receipts,
            p.N * 5_700.0 * p.L * cooperative_rate(p),
            places=4,
        )
        self.assertAlmostEqual(
            taxed.after_levy_profit_aggregate,
            taxed.operating_profit_aggregate - taxed.gross_levy_receipts,
            places=4,
        )

    def test_both_profit_formulae(self) -> None:
        p = SYNTHETIC
        for alpha_i, alpha_bar in ((0.0, 0.0), (0.3, 0.5), (1.0, 0.8), (0.5, 0.5)):
            a = operating_profit_from_costs(p, alpha_i, alpha_bar)
            b = operating_profit_from_baseline(p, alpha_i, alpha_bar)
            assert_close(a, b, tol=1e-6, msg=f"alpha_i={alpha_i}, bar={alpha_bar}")

    def test_own_demand_loss_is_one_over_n(self) -> None:
        p = SYNTHETIC
        rival = 0.4
        alpha0 = 0.4
        alpha1 = 0.7
        rev0 = revenue_per_firm(p, unilateral_alpha_bar(p, alpha0, rival))
        rev1 = revenue_per_firm(p, unilateral_alpha_bar(p, alpha1, rival))
        actual_loss = rev0 - rev1
        expected = own_demand_loss_share(p, delta_alpha_i=alpha1 - alpha0)
        assert_close(actual_loss, expected, tol=1e-6)

    def test_zero_receipts_with_zero_levy_or_displacement(self) -> None:
        p = SYNTHETIC
        zero_levy = sector_accounts(p, 0.5, tau=0.0)
        self.assertEqual(zero_levy.gross_levy_receipts, 0.0)
        zero_alpha = sector_accounts(p, 0.0, tau=5_700.0)
        self.assertEqual(zero_alpha.gross_levy_receipts, 0.0)

    def test_changing_a_shifts_levels_not_automation(self) -> None:
        p0 = SYNTHETIC
        p1 = ModelParameters(
            N=p0.N,
            L=p0.L,
            w=p0.w,
            c=p0.c,
            k=p0.k,
            lambda_=p0.lambda_,
            eta=p0.eta,
            A=p0.A * 1.5,
            tau=0.0,
        )
        self.assertAlmostEqual(untaxed_nash_rate(p0), untaxed_nash_rate(p1), places=12)
        self.assertAlmostEqual(cooperative_rate(p0), cooperative_rate(p1), places=12)
        r0 = compare_allocations(p0)
        r1 = compare_allocations(p1)
        self.assertGreater(r1.untaxed_nash.sector_demand, r0.untaxed_nash.sector_demand)
        self.assertGreater(
            r1.untaxed_nash.operating_profit_per_firm,
            r0.untaxed_nash.operating_profit_per_firm,
        )


class ValidationTests(unittest.TestCase):
    def test_rejects_boolean_numeric_inputs(self) -> None:
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2,
                L=True,  # type: ignore[arg-type]
                w=1.0,
                c=0.5,
                k=1.0,
                lambda_=0.5,
                eta=0.0,
                A=1.0,
            )

    def test_rejects_k_zero(self) -> None:
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=1.0, c=0.5, k=0.0, lambda_=0.5, eta=0.0, A=1.0
            )

    def test_rejects_nan_and_infinity(self) -> None:
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=float("nan"), c=0.5, k=1.0, lambda_=0.5, eta=0.0, A=1.0
            )
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=1.0, c=0.5, k=1.0, lambda_=0.5, eta=0.0, A=float("inf")
            )

    def test_rejects_invalid_domains(self) -> None:
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=0, L=1.0, w=1.0, c=0.5, k=1.0, lambda_=0.5, eta=0.0, A=1.0
            )
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=1.0, c=1.5, k=1.0, lambda_=0.5, eta=0.0, A=1.0
            )
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=1.0, c=0.5, k=1.0, lambda_=0.0, eta=0.0, A=1.0
            )
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=1.0, c=0.5, k=1.0, lambda_=0.5, eta=1.5, A=1.0
            )
        with self.assertRaises(ValidationError):
            ModelParameters(
                N=2, L=1.0, w=1.0, c=0.5, k=1.0, lambda_=0.5, eta=0.0, A=1.0, tau=-1.0
            )

    def test_rejects_rate_outside_unit_interval(self) -> None:
        with self.assertRaises(ValidationError):
            evaluate_allocation(SYNTHETIC, 1.5)
        with self.assertRaises(ValidationError):
            sector_accounts(SYNTHETIC, -0.01)

    def test_levy_override_rejects_boolean_true(self) -> None:
        # Regression: True must not be accepted as a £1 levy.
        with self.assertRaises(ValidationError) as ctx:
            sector_accounts(SYNTHETIC, 0.5, tau=True)  # type: ignore[arg-type]
        self.assertIn("boolean", str(ctx.exception).lower())
        with self.assertRaises(ValidationError):
            taxed_nash_rate(SYNTHETIC, True)  # type: ignore[arg-type]
        with self.assertRaises(ValidationError):
            compare_allocations(SYNTHETIC, tau=False)  # type: ignore[arg-type]
        with self.assertRaises(ValidationError):
            evaluate_allocation(SYNTHETIC, 0.5, tau=True)  # type: ignore[arg-type]

    def test_levy_override_rejects_non_numeric_negative_and_non_finite(self) -> None:
        with self.assertRaises(ValidationError):
            sector_accounts(SYNTHETIC, 0.5, tau="1")  # type: ignore[arg-type]
        with self.assertRaises(ValidationError):
            taxed_nash_rate(SYNTHETIC, -1.0)
        with self.assertRaises(ValidationError):
            sector_accounts(SYNTHETIC, 0.5, tau=float("nan"))
        with self.assertRaises(ValidationError):
            taxed_nash_rate(SYNTHETIC, float("inf"))

    def test_levy_overflow_becomes_validation_error(self) -> None:
        # Regression: float(10**400) OverflowError must become ValidationError.
        huge = 10**400
        with self.assertRaises(ValidationError) as ctx:
            taxed_nash_rate(SYNTHETIC, huge)
        self.assertIn("representable numeric range", str(ctx.exception))
        with self.assertRaises(ValidationError):
            sector_accounts(SYNTHETIC, 0.5, tau=huge)
        with self.assertRaises(ValidationError):
            compare_allocations(SYNTHETIC, tau=huge)

    def test_finite_outputs_for_valid_inputs(self) -> None:
        report = compare_allocations(SYNTHETIC, tau=5_700.0)
        for alloc in (
            report.zero_automation,
            report.untaxed_nash,
            report.cooperation,
            report.taxed_nash,
        ):
            for key, value in alloc.as_dict().items():
                if key == "name":
                    continue
                self.assertTrue(math.isfinite(value), msg=key)


if __name__ == "__main__":
    unittest.main()
