"""Validated model parameters for the symmetric single-sector baseline."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Mapping, Union

Number = Union[int, float]


class ValidationError(ValueError):
    """Raised when a parameter or derived quantity is outside its domain."""


def _reject_bool(name: str, value: Any) -> None:
    if isinstance(value, bool):
        raise ValidationError(
            f"{name} must be a real number; booleans are not accepted"
        )


def _require_finite_number(name: str, value: Any) -> float:
    _reject_bool(name, value)
    if isinstance(value, int):
        # Plain ints are accepted; convert for uniform float arithmetic.
        try:
            return float(value)
        except OverflowError as exc:
            raise ValidationError(
                f"{name} is outside the representable numeric range"
            ) from exc
    if isinstance(value, float):
        if math.isnan(value):
            raise ValidationError(f"{name} must be finite; got NaN")
        if math.isinf(value):
            raise ValidationError(f"{name} must be finite; got infinity")
        return value
    raise ValidationError(f"{name} must be an int or float; got {type(value).__name__}")


def validate_levy(tau: Any, *, name: str = "tau") -> float:
    """Validate a non-negative finite levy rate.

    Rejects booleans, non-numeric types, negatives, NaN/infinity, and values
    that overflow float conversion. Shared by accounting and solver entry points.
    """
    _reject_bool(name, tau)
    if not isinstance(tau, (int, float)):
        raise ValidationError(
            f"{name} must be an int or float; got {type(tau).__name__}"
        )
    try:
        value = float(tau)
    except OverflowError as exc:
        raise ValidationError(
            f"{name} is outside the representable numeric range"
        ) from exc
    if math.isnan(value):
        raise ValidationError(f"{name} must be finite; got NaN")
    if math.isinf(value):
        raise ValidationError(f"{name} must be finite; got infinity")
    if value < 0.0:
        raise ValidationError(f"{name} must be non-negative; got {value}")
    return value


def resolve_levy(params: "ModelParameters", tau: Any | None) -> float:
    """Return ``params.tau`` when ``tau`` is None; otherwise validate the override."""
    if tau is None:
        return params.tau
    return validate_levy(tau)


def _require_positive_int(name: str, value: Any) -> int:
    _reject_bool(name, value)
    if isinstance(value, float):
        if not value.is_integer():
            raise ValidationError(f"{name} must be a positive integer; got {value!r}")
        if math.isnan(value) or math.isinf(value):
            raise ValidationError(f"{name} must be a positive integer; got {value!r}")
        value = int(value)
    if not isinstance(value, int):
        raise ValidationError(f"{name} must be a positive integer; got {type(value).__name__}")
    if value < 1:
        raise ValidationError(f"{name} must be >= 1; got {value}")
    return value


def _ensure_finite_result(name: str, value: float) -> float:
    if math.isnan(value) or math.isinf(value):
        raise ValidationError(
            f"derived value {name} is outside the representable numeric range"
        )
    return value


@dataclass(frozen=True)
class ModelParameters:
    """Inputs for the Falk–Tsoukalas symmetric baseline.

    Units for the synthetic benchmark are annual GBP in 2026 prices.
    Positions are continuous task-position equivalents. ``eta`` is the
    exogenous share of displaced wage income replaced, not a re-employment
    rate.
    """

    N: int
    L: float
    w: float
    c: float
    k: float
    lambda_: float
    eta: float
    A: float
    tau: float = 0.0

    # Public alias used in paper notation.
    @property
    def lambda_mpc(self) -> float:
        return self.lambda_

    @classmethod
    def from_mapping(cls, raw: Mapping[str, Any]) -> "ModelParameters":
        data = dict(raw)
        if "lambda" in data and "lambda_" not in data:
            data["lambda_"] = data.pop("lambda")
        required = ("N", "L", "w", "c", "k", "lambda_", "eta", "A")
        missing = [name for name in required if name not in data]
        if missing:
            raise ValidationError(f"missing required parameters: {', '.join(missing)}")
        return cls(
            N=data["N"],
            L=data["L"],
            w=data["w"],
            c=data["c"],
            k=data["k"],
            lambda_=data["lambda_"],
            eta=data["eta"],
            A=data["A"],
            tau=data.get("tau", 0.0),
        )

    def __post_init__(self) -> None:
        object.__setattr__(self, "N", _require_positive_int("N", self.N))
        object.__setattr__(self, "L", _require_finite_number("L", self.L))
        object.__setattr__(self, "w", _require_finite_number("w", self.w))
        object.__setattr__(self, "c", _require_finite_number("c", self.c))
        object.__setattr__(self, "k", _require_finite_number("k", self.k))
        object.__setattr__(
            self, "lambda_", _require_finite_number("lambda", self.lambda_)
        )
        object.__setattr__(self, "eta", _require_finite_number("eta", self.eta))
        object.__setattr__(self, "A", _require_finite_number("A", self.A))
        object.__setattr__(self, "tau", _require_finite_number("tau", self.tau))

        if self.L <= 0:
            raise ValidationError(f"L must be strictly positive; got {self.L}")
        if self.w <= 0:
            raise ValidationError(f"w must be strictly positive; got {self.w}")
        if not (0.0 <= self.c <= self.w):
            raise ValidationError(
                f"c must satisfy 0 <= c <= w; got c={self.c}, w={self.w}"
            )
        if self.k <= 0:
            raise ValidationError(
                "k must be strictly positive in Phase 1 "
                f"(frictionless k = 0 is excluded); got {self.k}"
            )
        if not (0.0 < self.lambda_ <= 1.0):
            raise ValidationError(
                f"lambda must satisfy 0 < lambda <= 1; got {self.lambda_}"
            )
        if not (0.0 <= self.eta <= 1.0):
            raise ValidationError(f"eta must satisfy 0 <= eta <= 1; got {self.eta}")
        if self.A <= 0:
            raise ValidationError(f"A must be strictly positive; got {self.A}")
        if self.tau < 0:
            raise ValidationError(f"tau must be non-negative; got {self.tau}")

    def with_tau(self, tau: Number) -> "ModelParameters":
        return ModelParameters(
            N=self.N,
            L=self.L,
            w=self.w,
            c=self.c,
            k=self.k,
            lambda_=self.lambda_,
            eta=self.eta,
            A=self.A,
            tau=tau,
        )

    @property
    def s(self) -> float:
        """Per-task labour cost saving from automation, s = w - c."""
        return _ensure_finite_result("s", self.w - self.c)

    @property
    def ell(self) -> float:
        """Effective demand loss per automated task, ell = lambda * (1 - eta) * w."""
        return _ensure_finite_result("ell", self.lambda_ * (1.0 - self.eta) * self.w)

    @property
    def sector_positions(self) -> float:
        return _ensure_finite_result("sector_positions", self.N * self.L)

    @property
    def baseline_profit_per_firm(self) -> float:
        """Pi_0 = A/N + (lambda - 1) * w * L when no firm automates."""
        value = self.A / self.N + (self.lambda_ - 1.0) * self.w * self.L
        return _ensure_finite_result("baseline_profit_per_firm", value)
