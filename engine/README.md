# Phase 1 — Equilibrium engine

Deterministic, offline Python engine for the Pigouvian Intelligence Automation
Policy Simulator. It reproduces the symmetric single-sector baseline in
Falk & Tsoukalas, *The AI Layoff Trap*, arXiv:2603.20617v4.

Runtime dependency: **Python 3 standard library only**.

## Layout

```
engine/
  pigouvian_intelligence/   # importable package
  tests/                    # unittest suite
  examples/                 # worked synthetic benchmark
  METHODOLOGY.md            # equations, assumptions, source pointers
  README.md                 # this file
```

## Quick start

```bash
# From the repository root (ENGINE on PYTHONPATH for imports)
PYTHONPATH=engine python3 -m unittest discover -s engine/tests -v
PYTHONPATH=engine python3 engine/examples/synthetic_benchmark.py
```

Tests and the example also insert `engine/` onto `sys.path` themselves, so the
bare commands without `PYTHONPATH` work when launched as above from the repo root.

## Public entry points

```python
from pigouvian_intelligence import (
    ModelParameters,
    compare_allocations,
    evaluate_allocation,
    evaluate_unilateral_deviation,
    untaxed_nash_rate,
    cooperative_rate,
    corrective_levy,
)

params = ModelParameters(
    N=20, L=5_000, w=40_000, c=30_000, k=12_000,
    lambda_=0.20, eta=0.25, A=4_000_000_000,
)
report = compare_allocations(params, tau=corrective_levy(params))
```

`compare_allocations` returns four allocations: zero automation, untaxed Nash,
cooperation (before-levy operating profit), and Nash under the chosen levy.

## Out of scope (later phases)

Website JSON grid, simulator UI activation, API, Supabase, accounts, AI
features, and deployment. See `METHODOLOGY.md` for model assumptions and
flagged extensions.
