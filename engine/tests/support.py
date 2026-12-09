"""Shared fixtures and tolerances for engine tests."""

from __future__ import annotations

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from pigouvian_intelligence import ModelParameters

# Independently derived synthetic benchmark (annual GBP, 2026 prices).
# Not a UK forecast or a proposed tax rate.
SYNTHETIC = ModelParameters(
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

# Exact expected values from the algebraic fixture.
EXPECTED = {
    "sector_positions": 100_000.0,
    "s": 10_000.0,
    "ell": 6_000.0,
    "untaxed_nash": 97.0 / 120.0,
    "cooperative": 1.0 / 3.0,
    "corrective_levy": 5_700.0,
    "taxed_nash": 1.0 / 3.0,
    "untaxed_gross_displacement": 100_000.0 * 97.0 / 120.0,
    "corrected_gross_displacement": 100_000.0 / 3.0,
    "gross_displacement_avoided": 47_500.0,
    "corrected_gross_levy_receipts": 190_000_000.0,
}


def assert_close(actual: float, expected: float, *, tol: float, msg: str = "") -> None:
    if not math.isfinite(actual):
        raise AssertionError(f"{msg}: actual is not finite: {actual!r}")
    if abs(actual - expected) > tol:
        raise AssertionError(
            f"{msg}: expected {expected!r}, got {actual!r} (tol={tol})"
        )


# Tolerances: rates are dimensionless; positions and GBP use absolute scales.
TOL_RATE = 1e-12
TOL_POSITIONS = 1e-9
TOL_GBP = 1e-4
