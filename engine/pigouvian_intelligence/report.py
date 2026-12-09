"""Public reporting entry points for allocation comparison and deviations."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any, Mapping

from .accounting import (
    SectorAccounts,
    after_levy_profit,
    fixed_rebate_per_firm,
    sector_accounts,
    unilateral_alpha_bar,
    unilateral_operating_profit,
    validate_rate,
)
from .parameters import ModelParameters, ValidationError
from .solutions import (
    automation_gap,
    cooperative_rate,
    corrective_levy,
    taxed_nash_rate,
    untaxed_nash_rate,
)


@dataclass(frozen=True)
class AllocationReport:
    """Outcomes for one symmetric allocation."""

    name: str
    automation_rate: float
    gross_displaced_positions_per_firm: float
    gross_displaced_positions_aggregate: float
    worker_income_including_replacement: float
    sector_demand: float
    price: float
    operating_profit_per_firm: float
    operating_profit_aggregate: float
    after_levy_profit_per_firm: float
    after_levy_profit_aggregate: float
    gross_levy_receipts: float
    levy_rate: float

    @classmethod
    def from_accounts(
        cls, name: str, accounts: SectorAccounts, levy_rate: float
    ) -> "AllocationReport":
        return cls(
            name=name,
            automation_rate=accounts.alpha,
            gross_displaced_positions_per_firm=accounts.gross_displaced_positions_per_firm,
            gross_displaced_positions_aggregate=accounts.gross_displaced_positions_aggregate,
            worker_income_including_replacement=accounts.worker_income,
            sector_demand=accounts.demand,
            price=accounts.price,
            operating_profit_per_firm=accounts.operating_profit_per_firm,
            operating_profit_aggregate=accounts.operating_profit_aggregate,
            after_levy_profit_per_firm=accounts.after_levy_profit_per_firm,
            after_levy_profit_aggregate=accounts.after_levy_profit_aggregate,
            gross_levy_receipts=accounts.gross_levy_receipts,
            levy_rate=levy_rate,
        )

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class ComparisonReport:
    """Four-allocation comparison plus derived policy diagnostics."""

    parameters: ModelParameters
    derived: Mapping[str, float]
    zero_automation: AllocationReport
    untaxed_nash: AllocationReport
    cooperation: AllocationReport
    taxed_nash: AllocationReport
    cooperative_operating_profit_gain_vs_untaxed_nash: float
    automation_gap: float
    corrective_levy: float
    prop5_rebate_per_firm: float | None
    prop5_after_levy_plus_rebate_equals_cooperative: bool | None

    def as_dict(self) -> dict[str, Any]:
        return {
            "parameters": {
                "N": self.parameters.N,
                "L": self.parameters.L,
                "w": self.parameters.w,
                "c": self.parameters.c,
                "k": self.parameters.k,
                "lambda": self.parameters.lambda_,
                "eta": self.parameters.eta,
                "A": self.parameters.A,
                "tau": self.parameters.tau,
            },
            "derived": dict(self.derived),
            "allocations": {
                "zero_automation": self.zero_automation.as_dict(),
                "untaxed_nash": self.untaxed_nash.as_dict(),
                "cooperation": self.cooperation.as_dict(),
                "taxed_nash": self.taxed_nash.as_dict(),
            },
            "cooperative_operating_profit_gain_vs_untaxed_nash": (
                self.cooperative_operating_profit_gain_vs_untaxed_nash
            ),
            "automation_gap": self.automation_gap,
            "corrective_levy": self.corrective_levy,
            "prop5_rebate_per_firm": self.prop5_rebate_per_firm,
            "prop5_after_levy_plus_rebate_equals_cooperative": (
                self.prop5_after_levy_plus_rebate_equals_cooperative
            ),
        }


def evaluate_allocation(
    params: ModelParameters,
    alpha: float,
    *,
    tau: float | None = None,
    name: str = "custom",
) -> AllocationReport:
    """Evaluate a specified symmetric automation rate."""
    levy = params.tau if tau is None else float(tau)
    accounts = sector_accounts(params, alpha, tau=levy)
    return AllocationReport.from_accounts(name, accounts, levy_rate=levy)


def evaluate_unilateral_deviation(
    params: ModelParameters,
    *,
    alpha_i: float,
    rival_rate: float,
    tau: float | None = None,
    fixed_rebate: float = 0.0,
) -> dict[str, float]:
    """One firm's payoff when rivals are fixed at ``rival_rate``.

    When testing Proposition 5(ii), pass the equilibrium rebate and hold it
    fixed under the deviation (endogenous recycling is out of scope).
    """
    alpha_i = validate_rate("alpha_i", alpha_i)
    rival_rate = validate_rate("rival_rate", rival_rate)
    levy = params.tau if tau is None else float(tau)
    if levy < 0:
        raise ValidationError(f"tau must be non-negative; got {levy}")
    if isinstance(fixed_rebate, bool) or not isinstance(fixed_rebate, (int, float)):
        raise ValidationError("fixed_rebate must be a real number")
    alpha_bar = unilateral_alpha_bar(params, alpha_i, rival_rate)
    operating = unilateral_operating_profit(
        params, alpha_i=alpha_i, rival_rate=rival_rate, tau=levy
    )
    after = after_levy_profit(params, alpha_i, alpha_bar, tau=levy)
    return {
        "alpha_i": alpha_i,
        "rival_rate": rival_rate,
        "alpha_bar": alpha_bar,
        "operating_profit": operating,
        "levy_payment": levy * params.L * alpha_i,
        "after_levy_profit": after,
        "fixed_rebate": float(fixed_rebate),
        "after_levy_profit_plus_fixed_rebate": after + float(fixed_rebate),
    }


def compare_allocations(
    params: ModelParameters,
    *,
    tau: float | None = None,
) -> ComparisonReport:
    """Report the four reference allocations under shared accounting logic.

    1. Zero automation — accounting reference.
    2. Untaxed Nash — no-new-policy equilibrium.
    3. Cooperation — before-levy operating profit at the cooperative rate.
    4. Nash under the chosen levy (defaults to ``params.tau``).
    """
    levy = params.tau if tau is None else float(tau)
    if levy < 0:
        raise ValidationError(f"tau must be non-negative; got {levy}")

    alpha_zero = 0.0
    alpha_ne = untaxed_nash_rate(params)
    alpha_co = cooperative_rate(params)
    alpha_taxed = taxed_nash_rate(params, tau=levy)
    tau_star = corrective_levy(params)

    zero = evaluate_allocation(params, alpha_zero, tau=0.0, name="zero_automation")
    untaxed = evaluate_allocation(params, alpha_ne, tau=0.0, name="untaxed_nash")
    coop = evaluate_allocation(params, alpha_co, tau=0.0, name="cooperation")
    taxed = evaluate_allocation(params, alpha_taxed, tau=levy, name="taxed_nash")

    gain = (
        coop.operating_profit_aggregate - untaxed.operating_profit_aggregate
    )

    prop5_rebate = None
    prop5_ok = None
    if abs(levy - tau_star) <= 1e-12 * max(1.0, tau_star):
        # Proposition 5(ii): fixed rebate = receipts / N restores cooperative profit.
        prop5_rebate = fixed_rebate_per_firm(taxed.gross_levy_receipts, params.N)
        restored = taxed.after_levy_profit_per_firm + prop5_rebate
        prop5_ok = abs(restored - coop.operating_profit_per_firm) <= 1e-9 * max(
            1.0, abs(coop.operating_profit_per_firm)
        )

    derived = {
        "s": params.s,
        "ell": params.ell,
        "sector_positions": params.sector_positions,
        "baseline_profit_per_firm": params.baseline_profit_per_firm,
        "untaxed_nash_rate": alpha_ne,
        "cooperative_rate": alpha_co,
        "taxed_nash_rate": alpha_taxed,
        "corrective_levy": tau_star,
        "automation_gap": automation_gap(params),
        "chosen_levy": levy,
    }

    return ComparisonReport(
        parameters=params,
        derived=derived,
        zero_automation=zero,
        untaxed_nash=untaxed,
        cooperation=coop,
        taxed_nash=taxed,
        cooperative_operating_profit_gain_vs_untaxed_nash=gain,
        automation_gap=automation_gap(params),
        corrective_levy=tau_star,
        prop5_rebate_per_firm=prop5_rebate,
        prop5_after_levy_plus_rebate_equals_cooperative=prop5_ok,
    )
