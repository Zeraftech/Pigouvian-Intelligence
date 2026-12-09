"""Shared demand, cost, profit and levy accounting for the baseline model."""

from __future__ import annotations

import math
from dataclasses import dataclass

from .parameters import ModelParameters, ValidationError, _ensure_finite_result
from .solutions import clip01


def validate_rate(name: str, alpha: float) -> float:
    if isinstance(alpha, bool) or not isinstance(alpha, (int, float)):
        raise ValidationError(f"{name} must be a real number in [0, 1]")
    value = float(alpha)
    if math.isnan(value) or math.isinf(value):
        raise ValidationError(f"{name} must be finite")
    if value < 0.0 or value > 1.0:
        raise ValidationError(f"{name} must lie in [0, 1]; got {value}")
    return value


@dataclass(frozen=True)
class SectorAccounts:
    """Sector-level outcomes for a symmetric automation profile."""

    alpha: float
    alpha_bar: float
    worker_income: float
    demand: float
    total_output: float
    price: float
    revenue_per_firm: float
    gross_displaced_positions_per_firm: float
    gross_displaced_positions_aggregate: float
    integration_cost_per_firm: float
    production_cost_per_firm: float
    operating_profit_per_firm: float
    operating_profit_aggregate: float
    levy_payment_per_firm: float
    after_levy_profit_per_firm: float
    after_levy_profit_aggregate: float
    gross_levy_receipts: float


def worker_income(params: ModelParameters, alpha_bar: float) -> float:
    """W = w * N * L * (1 - (1 - eta) * alpha_bar)."""
    alpha_bar = validate_rate("alpha_bar", alpha_bar)
    value = params.w * params.N * params.L * (1.0 - (1.0 - params.eta) * alpha_bar)
    return _ensure_finite_result("worker_income", value)


def sector_demand(params: ModelParameters, alpha_bar: float) -> float:
    """D = A + lambda * worker_income."""
    return _ensure_finite_result(
        "demand", params.A + params.lambda_ * worker_income(params, alpha_bar)
    )


def market_price(params: ModelParameters, alpha_bar: float) -> float:
    """p = D / (N L) with fixed total output."""
    total_output = params.sector_positions
    demand = sector_demand(params, alpha_bar)
    return _ensure_finite_result("price", demand / total_output)


def revenue_per_firm(params: ModelParameters, alpha_bar: float) -> float:
    """Each firm earns D/N under competitive pricing."""
    return _ensure_finite_result(
        "revenue_per_firm", sector_demand(params, alpha_bar) / params.N
    )


def integration_cost(params: ModelParameters, alpha_i: float) -> float:
    alpha_i = validate_rate("alpha_i", alpha_i)
    value = 0.5 * params.k * params.L * alpha_i * alpha_i
    return _ensure_finite_result("integration_cost", value)


def production_cost(params: ModelParameters, alpha_i: float) -> float:
    """C_i = L * ((1 - alpha_i) * w + alpha_i * c) + (k/2) * L * alpha_i^2."""
    alpha_i = validate_rate("alpha_i", alpha_i)
    labour_and_ai = params.L * ((1.0 - alpha_i) * params.w + alpha_i * params.c)
    value = labour_and_ai + integration_cost(params, alpha_i)
    return _ensure_finite_result("production_cost", value)


def operating_profit_from_costs(
    params: ModelParameters, alpha_i: float, alpha_bar: float
) -> float:
    """Revenue minus production cost (before levy)."""
    value = revenue_per_firm(params, alpha_bar) - production_cost(params, alpha_i)
    return _ensure_finite_result("operating_profit", value)


def operating_profit_from_baseline(
    params: ModelParameters, alpha_i: float, alpha_bar: float
) -> float:
    """Paper equation (5): Pi_0 + L * (s * alpha_i - ell * alpha_bar - (k/2) * alpha_i^2)."""
    alpha_i = validate_rate("alpha_i", alpha_i)
    alpha_bar = validate_rate("alpha_bar", alpha_bar)
    value = params.baseline_profit_per_firm + params.L * (
        params.s * alpha_i
        - params.ell * alpha_bar
        - 0.5 * params.k * alpha_i * alpha_i
    )
    return _ensure_finite_result("operating_profit_baseline_form", value)


def levy_payment(params: ModelParameters, alpha_i: float, tau: float | None = None) -> float:
    alpha_i = validate_rate("alpha_i", alpha_i)
    levy = params.tau if tau is None else float(tau)
    if levy < 0:
        raise ValidationError(f"tau must be non-negative; got {levy}")
    value = levy * params.L * alpha_i
    return _ensure_finite_result("levy_payment", value)


def after_levy_profit(
    params: ModelParameters,
    alpha_i: float,
    alpha_bar: float,
    *,
    tau: float | None = None,
) -> float:
    op = operating_profit_from_costs(params, alpha_i, alpha_bar)
    return _ensure_finite_result(
        "after_levy_profit", op - levy_payment(params, alpha_i, tau=tau)
    )


def sector_accounts(
    params: ModelParameters,
    alpha: float,
    *,
    tau: float | None = None,
) -> SectorAccounts:
    """Symmetric accounting. Does not allocate an array of length N."""
    alpha = validate_rate("alpha", alpha)
    levy = params.tau if tau is None else float(tau)
    if levy < 0:
        raise ValidationError(f"tau must be non-negative; got {levy}")

    alpha_bar = alpha
    wi = worker_income(params, alpha_bar)
    demand = sector_demand(params, alpha_bar)
    total_output = params.sector_positions
    price = _ensure_finite_result("price", demand / total_output)
    rev = _ensure_finite_result("revenue_per_firm", demand / params.N)
    integ = integration_cost(params, alpha)
    prod = production_cost(params, alpha)
    op = _ensure_finite_result("operating_profit", rev - prod)
    displaced_firm = _ensure_finite_result(
        "gross_displaced_positions_per_firm", params.L * alpha
    )
    displaced_agg = _ensure_finite_result(
        "gross_displaced_positions_aggregate", params.N * displaced_firm
    )
    levy_firm = _ensure_finite_result("levy_payment", levy * displaced_firm)
    after = _ensure_finite_result("after_levy_profit", op - levy_firm)
    receipts = _ensure_finite_result("gross_levy_receipts", params.N * levy_firm)

    # Cross-check paper representation (5).
    alt = operating_profit_from_baseline(params, alpha, alpha_bar)
    if abs(op - alt) > 1e-9 * max(1.0, abs(op), abs(alt)):
        raise ValidationError(
            "profit representations disagree: cost-based vs equation (5)"
        )

    return SectorAccounts(
        alpha=alpha,
        alpha_bar=alpha_bar,
        worker_income=wi,
        demand=demand,
        total_output=total_output,
        price=price,
        revenue_per_firm=rev,
        gross_displaced_positions_per_firm=displaced_firm,
        gross_displaced_positions_aggregate=displaced_agg,
        integration_cost_per_firm=integ,
        production_cost_per_firm=prod,
        operating_profit_per_firm=op,
        operating_profit_aggregate=_ensure_finite_result(
            "operating_profit_aggregate", params.N * op
        ),
        levy_payment_per_firm=levy_firm,
        after_levy_profit_per_firm=after,
        after_levy_profit_aggregate=_ensure_finite_result(
            "after_levy_profit_aggregate", params.N * after
        ),
        gross_levy_receipts=receipts,
    )


def sector_operating_profit(params: ModelParameters, alpha: float) -> float:
    return sector_accounts(params, alpha, tau=0.0).operating_profit_aggregate


def unilateral_alpha_bar(params: ModelParameters, alpha_i: float, rival_rate: float) -> float:
    """Average rate when firm i chooses alpha_i and all rivals choose rival_rate."""
    alpha_i = validate_rate("alpha_i", alpha_i)
    rival_rate = validate_rate("rival_rate", rival_rate)
    if params.N == 1:
        return alpha_i
    value = (alpha_i + (params.N - 1) * rival_rate) / params.N
    return _ensure_finite_result("alpha_bar", value)


def unilateral_operating_profit(
    params: ModelParameters,
    *,
    alpha_i: float,
    rival_rate: float,
    tau: float | None = None,
) -> float:
    """Operating profit of a single firm with rivals fixed (before levy)."""
    alpha_bar = unilateral_alpha_bar(params, alpha_i, rival_rate)
    return operating_profit_from_costs(params, alpha_i, alpha_bar)


def own_demand_loss_share(
    params: ModelParameters, *, delta_alpha_i: float
) -> float:
    """Firm i's 1/N share of the demand loss from raising its own rate.

    Aggregate demand falls by ell * L * delta_alpha_i; firm i's revenue falls by
    that quantity divided by N.
    """
    value = (params.ell * params.L * float(delta_alpha_i)) / params.N
    return _ensure_finite_result("own_demand_loss_share", value)


def fixed_rebate_per_firm(gross_levy_receipts: float, n_firms: int) -> float:
    """Equilibrium levy receipts divided by N (held fixed under unilateral deviation)."""
    if n_firms < 1:
        raise ValidationError("N must be >= 1")
    return _ensure_finite_result("fixed_rebate_per_firm", gross_levy_receipts / n_firms)
