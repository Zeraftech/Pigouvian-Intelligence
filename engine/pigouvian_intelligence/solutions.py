"""Closed-form automation rates and corrective levy (Prop. 1 and 5)."""

from __future__ import annotations

import math
from typing import Iterable, Sequence

from .parameters import ModelParameters, ValidationError, _ensure_finite_result


def clip01(value: float) -> float:
    """Project a real rate onto the feasible interval [0, 1]."""
    if math.isnan(value) or math.isinf(value):
        raise ValidationError(
            "automation rate is outside the representable numeric range"
        )
    if value <= 0.0:
        return 0.0
    if value >= 1.0:
        return 1.0
    return value


def private_marginal_at(
    params: ModelParameters, alpha_i: float, *, tau: float | None = None
) -> float:
    """Private derivative d pi_i / d alpha_i = L * (s - tau - ell/N - k * alpha_i).

    Rival rates enter private profit only through an additive term that does not
    depend on alpha_i, so the derivative is independent of rivals' actions.
    Positive k makes profit strictly concave in alpha_i.
    """
    levy = params.tau if tau is None else float(tau)
    return params.L * (
        params.s - levy - params.ell / params.N - params.k * alpha_i
    )


def cooperative_marginal_at(params: ModelParameters, alpha: float) -> float:
    """Symmetric cooperative derivative of aggregate firm profit K.

    For a common rate alpha, dK/d alpha = N * L * (s - ell - k * alpha).
    The cooperative planner faces the full demand loss ell, not ell/N.
    """
    return params.N * params.L * (params.s - params.ell - params.k * alpha)


def _clipped_root(numerator: float, k: float) -> float:
    """Return clip(numerator / k, 0, 1) with explicit overflow checks."""
    root = numerator / k
    return clip01(_ensure_finite_result("automation_root", root))


def untaxed_nash_rate(params: ModelParameters) -> float:
    """Symmetric untaxed Nash rate: clip((s - ell/N) / k, 0, 1)."""
    return _clipped_root(params.s - params.ell / params.N, params.k)


def _validate_tau(tau: float) -> float:
    if isinstance(tau, bool) or not isinstance(tau, (int, float)):
        raise ValidationError("tau must be a non-negative real number")
    value = float(tau)
    if math.isnan(value) or math.isinf(value):
        raise ValidationError("tau must be finite")
    if value < 0:
        raise ValidationError(f"tau must be non-negative; got {value}")
    return value


def taxed_nash_rate(params: ModelParameters, tau: float | None = None) -> float:
    """Symmetric Nash under levy tau: clip((s - tau - ell/N) / k, 0, 1)."""
    levy = params.tau if tau is None else _validate_tau(tau)
    return _clipped_root(params.s - levy - params.ell / params.N, params.k)


def cooperative_rate(params: ModelParameters) -> float:
    """Cooperative (aggregate firm-profit) rate: clip((s - ell) / k, 0, 1)."""
    return _clipped_root(params.s - params.ell, params.k)


def corrective_levy(params: ModelParameters) -> float:
    """Pigouvian levy tau* = ell * (1 - 1/N) from Proposition 5."""
    return _ensure_finite_result(
        "corrective_levy", params.ell * (1.0 - 1.0 / params.N)
    )


def automation_gap(params: ModelParameters) -> float:
    """Observed gap alpha_NE - alpha_CO. Can be zero while the marginal wedge is positive."""
    return _ensure_finite_result(
        "automation_gap", untaxed_nash_rate(params) - cooperative_rate(params)
    )


def marginal_wedge(params: ModelParameters) -> float:
    """Uninternalized demand loss per task, ell * (1 - 1/N)."""
    return corrective_levy(params)


def best_response_from_margins(
    params: ModelParameters, *, tau: float | None = None
) -> float:
    """Solve the private FOC using boundary marginal signs.

    - If derivative at 0 is <= 0, the optimum is 0.
    - If derivative at 1 is >= 0, the optimum is 1.
    - Otherwise the unique interior root (s - tau - ell/N) / k.
    """
    d0 = private_marginal_at(params, 0.0, tau=tau)
    if d0 <= 0.0:
        return 0.0
    d1 = private_marginal_at(params, 1.0, tau=tau)
    if d1 >= 0.0:
        return 1.0
    levy = params.tau if tau is None else float(tau)
    return _clipped_root(params.s - levy - params.ell / params.N, params.k)


def cooperative_from_margins(params: ModelParameters) -> float:
    """Solve the cooperative FOC using boundary marginal signs."""
    d0 = cooperative_marginal_at(params, 0.0)
    if d0 <= 0.0:
        return 0.0
    d1 = cooperative_marginal_at(params, 1.0)
    if d1 >= 0.0:
        return 1.0
    return _clipped_root(params.s - params.ell, params.k)


def implementing_levy_interval(
    params: ModelParameters,
) -> tuple[float, float]:
    """Closed interval of levies that implement the clipped cooperative rate.

    Aligning private and cooperative marginal incentives at tau* always
    implements the clipped cooperative allocation. At a corner, several
    levy rates may work; this returns the closed implementing interval.
    Interior solutions pin a unique rate equal to tau*.
    """
    alpha_co = cooperative_rate(params)
    # Private FOC under tau: s - tau - ell/N - k alpha = 0 at interior.
    # For alpha_co in (0, 1): unique tau = s - ell/N - k alpha_co = ell(1-1/N).
    # For alpha_co = 0: need s - tau - ell/N <= 0 => tau >= s - ell/N.
    # For alpha_co = 1: need s - tau - ell/N - k >= 0 => tau <= s - ell/N - k.
    if alpha_co <= 0.0:
        lower = params.s - params.ell / params.N
        return (max(0.0, lower), math.inf)
    if alpha_co >= 1.0:
        upper = params.s - params.ell / params.N - params.k
        return (0.0, max(0.0, upper))
    tau_star = corrective_levy(params)
    return (tau_star, tau_star)


def evaluate_private_payoff_grid(
    params: ModelParameters,
    rival_rate: float,
    candidates: Sequence[float],
    *,
    tau: float | None = None,
) -> list[tuple[float, float]]:
    """Evaluate a unilateral private payoff grid with rivals fixed."""
    from .accounting import unilateral_operating_profit

    levy = params.tau if tau is None else float(tau)
    out: list[tuple[float, float]] = []
    for alpha in candidates:
        a = clip01(float(alpha))
        profit = unilateral_operating_profit(
            params, alpha_i=a, rival_rate=rival_rate, tau=levy
        )
        after = profit - levy * params.L * a
        out.append((a, after))
    return out


def evaluate_cooperative_objective_grid(
    params: ModelParameters, candidates: Iterable[float]
) -> list[tuple[float, float]]:
    """Evaluate aggregate operating profit K over a common-rate grid."""
    from .accounting import sector_operating_profit

    out: list[tuple[float, float]] = []
    for alpha in candidates:
        a = clip01(float(alpha))
        out.append((a, sector_operating_profit(params, a)))
    return out
