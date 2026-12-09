# Phase 1 methodology — Automation Policy Simulator equilibrium engine

## Source verified

- **Paper:** Brett Hemenway Falk and Gerry Tsoukalas, *The AI Layoff Trap*,
  arXiv:2603.20617**v4** (econ.TH), dated 21 Nov 2026 on the PDF header
  (first version 2 March 2026; body date 20 November 2026).
- **Local copy used for this phase:** uploaded `2603.20617v4_926f.pdf`
  (canonical URL if re-fetched: `https://arxiv.org/pdf/2603.20617v4`).
- **Sections used:**
  - §2 Model, equations **(1)–(6)** (cost, demand, ℓ, revenue, profit, own-action form).
  - §3.1 **Proposition 1** (untaxed Nash, cooperative optimum, wedge).
  - §3.3 **Proposition 2** (weighted planner — documented for contrast only; not the Phase 1 objective).
  - §4.6 **Proposition 5** and **Appendix A** proof of Proposition 5 (Pigouvian tax and rebate).

## Units and period

The synthetic example uses **annual GBP in 2026 prices**. Positions are continuous
task-position equivalents. Income replacement `eta` is kept distinct from any
re-employment rate.

## Parameters

| Symbol | Code | Domain | Meaning |
|--------|------|--------|---------|
| \(N\) | `N` | integer ≥ 1 | Firm count. Paper baseline starts at \(N \ge 2\); \(N = 1\) is supported as the monopoly limit. |
| \(L\) | `L` | > 0 | Initial task positions per firm. Sector positions = \(N L\). |
| \(w\) | `w` | > 0 | Wage per human position per period. |
| \(c\) | `c` | \(0 \le c \le w\) | AI cost per automated position per period. |
| \(k\) | `k` | > 0 | Integration coefficient (currency per position per period). Phase 1 excludes the frictionless case \(k = 0\). |
| \(\lambda\) | `lambda` / `lambda_` | \(0 < \lambda \le 1\) | Share of worker income spent on the sector’s good. |
| \(\eta\) | `eta` | \(0 \le \eta \le 1\) | Exogenous share of displaced wage income replaced. |
| \(A\) | `A` | > 0 | Autonomous sector expenditure per period. |
| \(\tau\) | `tau` | ≥ 0 | Levy per automated position per period (default 0). |
| \(\alpha_i\) | `alpha_i` | \([0, 1]\) | Automation rate of firm \(i\). |
| \(\bar\alpha\) | `alpha_bar` | \([0, 1]\) | Arithmetic mean of the \(N\) rates. |

Derived:

- \(s = w - c\)
- \(\ell = \lambda(1-\eta)w\)

## Accounting (shared logic)

For an allocation with average rate \(\bar\alpha\):

\[
W = w N L \bigl(1 - (1-\eta)\bar\alpha\bigr), \quad
D = A + \lambda W, \quad
\text{total output} = N L, \quad
p = D/(N L), \quad
\text{revenue per firm} = D/N.
\]

For firm \(i\):

\[
\begin{aligned}
C_i &= L\bigl((1-\alpha_i)w + \alpha_i c\bigr) + \tfrac{k}{2} L \alpha_i^2, \\
\pi_i^{\mathrm{op}} &= D/N - C_i, \\
\text{levy}_i &= \tau L \alpha_i, \\
\pi_i^{\mathrm{after}} &= \pi_i^{\mathrm{op}} - \text{levy}_i.
\end{aligned}
\]

Equivalent paper representation (equation (5)):

\[
\Pi_0 = A/N + (\lambda-1)wL, \qquad
\pi_i^{\mathrm{op}} = \Pi_0 + L\bigl(s\alpha_i - \ell\bar\alpha - \tfrac{k}{2}\alpha_i^2\bigr).
\]

Symmetric execution uses scalar rates only (no length-\(N\) arrays).

## Solutions and derivatives

Private marginal profit (from (6), with levy \(\tau\)):

\[
\frac{\partial\pi_i}{\partial\alpha_i} = L\Bigl(s - \tau - \tfrac{\ell}{N} - k\alpha_i\Bigr).
\]

Rivals’ rates enter only through an additive term independent of \(\alpha_i\). Positive
\(k\) gives strict concavity. Boundary rule: if the derivative at 0 is ≤ 0 the solution
is 0; if the derivative at 1 is ≥ 0 the solution is 1; otherwise the interior root.

Cooperative objective is **aggregate firm profit** \(K = \sum_i \pi_i\) (before levy),
not Proposition 2’s weighted planner \(S(\mu)\). For a common rate \(\alpha\):

\[
\frac{dK}{d\alpha} = N L (s - \ell - k\alpha).
\]

Closed forms (with \(\mathrm{clip}(x)=\max(0,\min(1,x))\)):

\[
\begin{aligned}
\alpha^{\mathrm{NE}} &= \mathrm{clip}\bigl((s-\ell/N)/k\bigr), \\
\alpha^{\mathrm{NE}}(\tau) &= \mathrm{clip}\bigl((s-\tau-\ell/N)/k\bigr), \\
\alpha^{\mathrm{CO}} &= \mathrm{clip}\bigl((s-\ell)/k\bigr), \\
\tau^* &= \ell(1-1/N), \\
\text{gap} &= \alpha^{\mathrm{NE}} - \alpha^{\mathrm{CO}}.
\end{aligned}
\]

### Proposition 5 and bounded implementation

Proposition 5 states the tax result for **interior** solutions. Aligning private and
cooperative marginal incentives with \(\tau^*=\ell(1-1/N)\) yields

\[
s - \tau^* - \ell/N = s - \ell,
\]

so the clipped private root equals the clipped cooperative root in the **bounded**
model as well. At a corner, a closed interval of levies can implement the same
allocation. A zero observed automation gap can coexist with a positive marginal
wedge \(\ell(1-1/N)\) when both rates are pinned at full automation.

Proposition 5(ii): at the corrective allocation, a **fixed** rebate equal to
equilibrium levy receipts divided by \(N\) restores cooperative operating profit.
Under unilateral deviation the rebate is held fixed. Endogenous recycling is out of
scope for Phase 1.

## Reference allocations reported

1. **Zero automation** — accounting reference (\(\alpha=0\), \(\tau=0\)).
2. **Untaxed Nash** — no-new-policy equilibrium.
3. **Cooperation** — cooperative rate, evaluated at before-levy operating profit.
4. **Taxed Nash** — Nash under the chosen levy.

Each report includes automation, gross displaced positions (per firm and aggregate),
worker income including replacement, sector demand, price, operating and after-levy
profit (per firm and aggregate), and gross levy receipts. The cooperative operating-
profit gain versus untaxed Nash is also reported.

## Maintained assumptions (baseline)

- Fixed firm count \(N\).
- Common output \(Y_i = L\) per firm; total output fixed; price adjusts to clear demand.
- Exogenous wages and exogenous replacement income share \(\eta\).
- One-to-one task displacement (each automated position displaces one human position).
- Symmetric firms; single sector; offline deterministic arithmetic.

## Excluded / future extensions

- **Excluded in Phase 1:** frictionless case \(k = 0\) (Corollary 1 / Prisoner's Dilemma).
- **Flagged for later:** firm heterogeneity, exposure limits, labour transitions, fiscal
  modelling, endogenous recycling of levy revenue, welfare / Proposition 2 planner,
  uncertainty, and UK calibration / website JSON export.

## Discrepancies: paper vs this brief

| Topic | Paper (v4) | This Phase 1 brief / engine |
|-------|------------|-----------------------------|
| Firm count | Baseline \(N \ge 2\) | Also supports \(N = 1\) as monopoly limit (paper notes monopoly internalizes the externality). |
| Integration \(k\) | Allows \(k \ge 0\); frictionless treated in Corollary 1 | Requires \(k > 0\); frictionless excluded. |
| Cooperative objective | Prop. 1 uses aggregate owner surplus \(K\); Prop. 2 adds weighted planner | Phase 1 implements \(K\) only; Prop. 2 documented, not solved. |
| Prop. 5 statement | Written for interior untaxed rates | Engine applies \(\tau^*\) with clipping for corners; methodology explains why. |
| Levy rebate | Prop. 5(ii) exogenous lump-sum rebate | Implemented as fixed receipts/\(N\); endogenous recycling deferred. |
| Illustrative interior numbers | Text uses \(c/w=0.30\), \(\lambda=0.5\), \(\eta=0.30\), \(N\to\infty\), wedge \(\ell/k=\alpha^{\mathrm{CO}}\) | Tests use the brief’s fixture \(k=1\) so \(\alpha^{\mathrm{NE}}=0.70-0.35/N\), \(\alpha^{\mathrm{CO}}=0.35\), ratio \(2-1/N\). |

No source-access limitation: the attached v4 PDF was read successfully.

## Reproducible commands

From the repository root:

```bash
# Full Phase 1 test suite (stdlib unittest)
PYTHONPATH=engine python3 -m unittest discover -s engine/tests -v

# Worked synthetic example
PYTHONPATH=engine python3 engine/examples/synthetic_benchmark.py
```

Round only for presentation; engine arithmetic uses full float precision.
