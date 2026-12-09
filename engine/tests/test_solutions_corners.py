"""Interior, corner, threshold, N=1, levy grids, and Prop. 5 implementation."""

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
from pigouvian_intelligence.solutions import (
    automation_gap,
    best_response_from_margins,
    cooperative_from_margins,
    cooperative_marginal_at,
    evaluate_cooperative_objective_grid,
    evaluate_private_payoff_grid,
    implementing_levy_interval,
    marginal_wedge,
    private_marginal_at,
)

from support import SYNTHETIC, TOL_RATE, assert_close  # noqa: E402


def _params(**overrides) -> ModelParameters:
    base = dict(
        N=5,
        L=100.0,
        w=10.0,
        c=4.0,
        k=3.0,
        lambda_=0.5,
        eta=0.0,
        A=1_000.0,
        tau=0.0,
    )
    base.update(overrides)
    return ModelParameters(**base)


class CornerAndThresholdTests(unittest.TestCase):
    def test_interior_both_rates(self) -> None:
        # Need ell < s < k + ell/N so both rates stay interior.
        # s=6, ell=5, N=5 => ell/N=1; with k=6: nash=5/6, coop=1/6.
        p = _params(w=10.0, c=4.0, k=6.0, lambda_=0.5, eta=0.0, N=5)
        self.assertAlmostEqual(p.s, 6.0)
        self.assertAlmostEqual(p.ell, 5.0)
        nash = untaxed_nash_rate(p)
        coop = cooperative_rate(p)
        assert_close(nash, (6.0 - 1.0) / 6.0, tol=TOL_RATE)
        assert_close(coop, (6.0 - 5.0) / 6.0, tol=TOL_RATE)
        self.assertGreater(nash, 0.0)
        self.assertLess(nash, 1.0)
        self.assertGreater(coop, 0.0)
        self.assertLess(coop, 1.0)

    def test_zero_automation_corner(self) -> None:
        # s < ell/N => Nash = 0
        p = _params(w=10.0, c=9.5, k=1.0, lambda_=1.0, eta=0.0, N=2)
        # s=0.5, ell=10, ell/N=5 > s
        self.assertEqual(untaxed_nash_rate(p), 0.0)
        self.assertEqual(cooperative_rate(p), 0.0)

    def test_full_automation_corner(self) -> None:
        # Large s relative to k and ell
        p = _params(w=10.0, c=0.0, k=0.5, lambda_=0.1, eta=0.9, N=10)
        self.assertEqual(untaxed_nash_rate(p), 1.0)
        # May or may not pin coop at 1; ensure nash is 1 and FOC at 1 non-negative
        self.assertGreaterEqual(private_marginal_at(p, 1.0), 0.0)

    def test_exact_lower_threshold_nash_zero(self) -> None:
        # s = ell/N => private derivative at 0 is 0 => alpha = 0
        # ell = lambda*(1-eta)*w = 1*1*10 = 10; N=5 => ell/N=2; set s=2 => c=8
        p = _params(w=10.0, c=8.0, k=2.0, lambda_=1.0, eta=0.0, N=5)
        self.assertAlmostEqual(p.s - p.ell / p.N, 0.0, places=12)
        self.assertEqual(untaxed_nash_rate(p), 0.0)
        self.assertEqual(best_response_from_margins(p), 0.0)
        self.assertAlmostEqual(private_marginal_at(p, 0.0), 0.0, places=12)

    def test_exact_upper_threshold_nash_one(self) -> None:
        # s - ell/N = k => root = 1, derivative at 1 = 0
        # ell/N = 1, k = 2 => s = 3 => c = 7; lambda=0.5, eta=0, w=10, N=5 => ell=5
        p = _params(w=10.0, c=7.0, k=2.0, lambda_=0.5, eta=0.0, N=5)
        self.assertAlmostEqual(p.s - p.ell / p.N, p.k, places=12)
        self.assertEqual(untaxed_nash_rate(p), 1.0)
        self.assertEqual(best_response_from_margins(p), 1.0)
        self.assertAlmostEqual(private_marginal_at(p, 1.0), 0.0, places=12)

    def test_zero_gap_with_positive_marginal_wedge(self) -> None:
        # Both rates at 1: gap = 0 but ell(1-1/N) > 0
        # Need s >= k + ell so coop = 1, and s >= k + ell/N so nash = 1
        p = _params(w=20.0, c=0.0, k=1.0, lambda_=0.2, eta=0.0, N=4)
        # s=20, ell=4, k+ell=5, so both at 1
        self.assertEqual(untaxed_nash_rate(p), 1.0)
        self.assertEqual(cooperative_rate(p), 1.0)
        self.assertEqual(automation_gap(p), 0.0)
        self.assertGreater(marginal_wedge(p), 0.0)

    def test_monopoly_n_equals_one(self) -> None:
        p = _params(N=1, w=10.0, c=4.0, k=2.0, lambda_=0.5, eta=0.0)
        self.assertAlmostEqual(untaxed_nash_rate(p), cooperative_rate(p), places=12)
        self.assertAlmostEqual(corrective_levy(p), 0.0, places=12)
        self.assertEqual(automation_gap(p), 0.0)

    def test_eta_equals_one_eliminates_externality(self) -> None:
        p = _params(eta=1.0, N=8)
        self.assertEqual(p.ell, 0.0)
        self.assertAlmostEqual(untaxed_nash_rate(p), cooperative_rate(p), places=12)
        self.assertEqual(corrective_levy(p), 0.0)

    def test_c_equals_w_no_saving(self) -> None:
        p = _params(c=10.0, w=10.0, k=2.0)
        self.assertEqual(p.s, 0.0)
        self.assertEqual(untaxed_nash_rate(p), 0.0)
        self.assertEqual(cooperative_rate(p), 0.0)

    def test_zero_levy_matches_untaxed(self) -> None:
        p = SYNTHETIC
        self.assertAlmostEqual(taxed_nash_rate(p, tau=0.0), untaxed_nash_rate(p))

    def test_prohibitive_levy_forces_zero(self) -> None:
        p = SYNTHETIC
        tau = p.s - p.ell / p.N + 1.0  # drives root negative
        self.assertEqual(taxed_nash_rate(p, tau=tau), 0.0)

    def test_weakly_decreasing_automation_across_levy_grid(self) -> None:
        p = SYNTHETIC
        levies = [0.0, 1_000.0, 2_850.0, 5_700.0, 8_000.0, 20_000.0]
        rates = [taxed_nash_rate(p, tau=t) for t in levies]
        for earlier, later in zip(rates, rates[1:]):
            self.assertGreaterEqual(earlier + 1e-15, later)


class CorrectiveLevyImplementsCooperationTests(unittest.TestCase):
    def test_across_regimes(self) -> None:
        regimes = [
            _params(),  # interior
            _params(w=10.0, c=9.0, k=1.0, lambda_=1.0, eta=0.0, N=2),  # zero
            _params(w=20.0, c=0.0, k=1.0, lambda_=0.2, eta=0.0, N=4),  # full
            _params(N=1),
            SYNTHETIC,
        ]
        for p in regimes:
            tau_star = corrective_levy(p)
            implemented = taxed_nash_rate(p, tau=tau_star)
            assert_close(
                implemented,
                cooperative_rate(p),
                tol=TOL_RATE,
                msg=f"regime N={p.N} s={p.s} ell={p.ell}",
            )

    def test_private_grid_maximized_at_candidate(self) -> None:
        p = SYNTHETIC
        tau = corrective_levy(p)
        alpha_star = cooperative_rate(p)
        grid = [0.0, 0.1, 0.25, alpha_star, 0.5, 0.75, 1.0]
        payoffs = evaluate_private_payoff_grid(
            p, rival_rate=alpha_star, candidates=grid, tau=tau
        )
        best_alpha, best_payoff = max(payoffs, key=lambda item: item[1])
        self.assertAlmostEqual(best_alpha, alpha_star, places=12)
        # Endpoints are weakly worse under strict concavity when interior.
        for alpha, payoff in payoffs:
            self.assertLessEqual(payoff, best_payoff + 1e-9)

    def test_cooperative_grid_maximized_at_candidate(self) -> None:
        p = SYNTHETIC
        alpha_star = cooperative_rate(p)
        grid = [0.0, 0.1, alpha_star, 0.5, 0.8, 1.0]
        values = evaluate_cooperative_objective_grid(p, grid)
        best_alpha, best_value = max(values, key=lambda item: item[1])
        self.assertAlmostEqual(best_alpha, alpha_star, places=12)
        for _, value in values:
            self.assertLessEqual(value, best_value + 1e-6)

    def test_marginal_signs_at_corners_match_clipping(self) -> None:
        cases = [
            _params(w=10.0, c=9.5, k=1.0, lambda_=1.0, eta=0.0, N=2),
            _params(w=20.0, c=0.0, k=1.0, lambda_=0.2, eta=0.0, N=4),
            SYNTHETIC,
        ]
        for p in cases:
            self.assertAlmostEqual(
                best_response_from_margins(p), untaxed_nash_rate(p), places=12
            )
            self.assertAlmostEqual(
                cooperative_from_margins(p), cooperative_rate(p), places=12
            )
            alpha_ne = untaxed_nash_rate(p)
            if alpha_ne == 0.0:
                self.assertLessEqual(private_marginal_at(p, 0.0), 1e-12)
            elif alpha_ne == 1.0:
                self.assertGreaterEqual(private_marginal_at(p, 1.0), -1e-12)
            alpha_co = cooperative_rate(p)
            if alpha_co == 0.0:
                self.assertLessEqual(cooperative_marginal_at(p, 0.0), 1e-12)
            elif alpha_co == 1.0:
                self.assertGreaterEqual(cooperative_marginal_at(p, 1.0), -1e-12)

    def test_corner_admits_levy_interval(self) -> None:
        # Cooperative at 0: any sufficiently large levy implements it.
        p = _params(w=10.0, c=9.0, k=1.0, lambda_=1.0, eta=0.0, N=2)
        self.assertEqual(cooperative_rate(p), 0.0)
        lower, upper = implementing_levy_interval(p)
        self.assertEqual(upper, float("inf"))
        self.assertGreaterEqual(lower, 0.0)
        self.assertEqual(taxed_nash_rate(p, tau=lower), 0.0)
        self.assertEqual(taxed_nash_rate(p, tau=lower + 10.0), 0.0)


class Prop5RebateDeviationTests(unittest.TestCase):
    def test_fixed_rebate_under_unilateral_deviation(self) -> None:
        from pigouvian_intelligence import evaluate_unilateral_deviation

        p = SYNTHETIC
        report = compare_allocations(p, tau=corrective_levy(p))
        rebate = report.prop5_rebate_per_firm
        alpha_co = report.cooperation.automation_rate
        # On path: after-levy + rebate = cooperative operating profit
        on_path = evaluate_unilateral_deviation(
            p,
            alpha_i=alpha_co,
            rival_rate=alpha_co,
            tau=corrective_levy(p),
            fixed_rebate=rebate,
        )
        self.assertAlmostEqual(
            on_path["after_levy_profit_plus_fixed_rebate"],
            report.cooperation.operating_profit_per_firm,
            places=6,
        )
        # Off path: rebate held fixed; payoff should not exceed on-path
        for alpha in (0.0, 0.2, 0.5, 0.9, 1.0):
            off = evaluate_unilateral_deviation(
                p,
                alpha_i=alpha,
                rival_rate=alpha_co,
                tau=corrective_levy(p),
                fixed_rebate=rebate,
            )
            self.assertLessEqual(
                off["after_levy_profit_plus_fixed_rebate"],
                on_path["after_levy_profit_plus_fixed_rebate"] + 1e-6,
            )


if __name__ == "__main__":
    unittest.main()
