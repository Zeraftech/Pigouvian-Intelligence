"""Phase 1 offline equilibrium engine for the Automation Policy Simulator.

Reproduces the symmetric single-sector baseline of Falk & Tsoukalas
(arXiv:2603.20617v4), Sections 2–4.6.
"""

from .parameters import ModelParameters, ValidationError, validate_levy
from .solutions import (
    automation_gap,
    cooperative_rate,
    corrective_levy,
    taxed_nash_rate,
    untaxed_nash_rate,
)
from .report import (
    AllocationReport,
    ComparisonReport,
    compare_allocations,
    evaluate_allocation,
    evaluate_unilateral_deviation,
)

__all__ = [
    "AllocationReport",
    "ComparisonReport",
    "ModelParameters",
    "ValidationError",
    "validate_levy",
    "automation_gap",
    "compare_allocations",
    "cooperative_rate",
    "corrective_levy",
    "evaluate_allocation",
    "evaluate_unilateral_deviation",
    "taxed_nash_rate",
    "untaxed_nash_rate",
]

__version__ = "0.1.0"
