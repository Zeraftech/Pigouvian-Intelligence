"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { PairedBarChart } from "@/components/simulator/paired-bar-chart";
import { OutcomeMetrics } from "@/components/simulator/outcome-metrics";
import { PerHundredInfographic } from "@/components/simulator/per-hundred-infographic";
import { SimulatorControls } from "@/components/simulator/simulator-controls";
import {
  automationRateFromPositions,
  formatGbp,
  formatLevyControl,
  formatPositions,
  formatShare,
  totalStartingPositions,
} from "@/lib/simulator/format";
import {
  loadSimulatorExport,
  loadSimulatorManifest,
} from "@/lib/simulator/load-export";
import {
  buildComparison,
  buildCorrectiveComparison,
  findReplacementBenchmark,
  snapToGrid,
} from "@/lib/simulator/lookup";
import type {
  ActiveComparison,
  UkSimulatorExport,
} from "@/lib/simulator/types";

type UkSimulatorAppProps = {
  contactHref?: string;
};

type LoadState = "loading" | "pending" | "ready";

export function UkSimulatorApp({ contactHref }: UkSimulatorAppProps) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [exportData, setExportData] = useState<UkSimulatorExport | null>(null);
  const [levyValue, setLevyValue] = useState(0);
  const [replacementValue, setReplacementValue] = useState(0);
  const [correctiveMode, setCorrectiveMode] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const nextManifest = await loadSimulatorManifest();
        if (cancelled) return;

        if (
          nextManifest.status !== "validated" ||
          !nextManifest.exportPath ||
          !nextManifest.currentVersion
        ) {
          setExportData(null);
          setLoadState("pending");
          return;
        }

        const nextExport = await loadSimulatorExport(nextManifest.exportPath);
        if (cancelled) return;

        if (
          nextExport.status !== "validated" ||
          !nextExport.engine?.checksPassed
        ) {
          setExportData(null);
          setLoadState("pending");
          return;
        }

        setExportData(nextExport);
        setLevyValue(nextExport.controls.levyPerAutomatedPosition.default);
        setReplacementValue(nextExport.controls.incomeReplacementShare.default);
        setCorrectiveMode(false);
        setLoadState("ready");
      } catch {
        if (cancelled) return;
        setExportData(null);
        setLoadState("pending");
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const comparison: ActiveComparison | null = useMemo(() => {
    if (!exportData) return null;
    if (correctiveMode) {
      return buildCorrectiveComparison(exportData, replacementValue);
    }
    return buildComparison(exportData, levyValue, replacementValue);
  }, [exportData, levyValue, replacementValue, correctiveMode]);

  if (loadState === "loading") {
    return (
      <div className="sim-workbench sim-pending-page" aria-busy="true">
        <p className="section-kicker">UK Simulator</p>
        <h1 id="simulator-heading" className="section-title section-title-wide">
          UK Automation Policy Simulator
        </h1>
        <p className="section-copy">Loading…</p>
      </div>
    );
  }

  if (loadState === "pending" || !exportData) {
    return (
      <div className="sim-workbench sim-pending-page">
        <p className="section-kicker">In development</p>
        <h1 id="simulator-heading" className="section-title section-title-wide">
          UK Automation Policy Simulator
        </h1>
        <p className="section-copy">
          The simulator will let you compare an illustrative UK sector with and
          without an automation levy. Explore how the levy could affect the
          number of jobs displaced, worker income, firm profits and levy
          receipts.
        </p>
        <div className="cta-row" style={{ marginTop: "1.75rem" }}>
          {contactHref ? (
            <a className="button button-accent" href={contactHref}>
              Discuss a pilot
            </a>
          ) : (
            <Link className="button button-ghost" href="/">
              Back to home
            </Link>
          )}
        </div>
      </div>
    );
  }

  const levyControl = exportData.controls.levyPerAutomatedPosition;
  const replacementControl = exportData.controls.incomeReplacementShare;
  const activeBenchmark = findReplacementBenchmark(
    exportData,
    snapToGrid(replacementValue, replacementControl),
  );
  const selectedLevy =
    comparison?.levyPerAutomatedPosition ??
    (correctiveMode
      ? (activeBenchmark?.correctiveLevyPerAutomatedPosition ?? levyValue)
      : levyValue);

  const displacementChange =
    comparison == null
      ? null
      : comparison.noLevy.positionsDisplaced -
        comparison.withLevy.positionsDisplaced;
  const startingPositions = totalStartingPositions(exportData.parameters);
  const noLevyRate =
    comparison == null || startingPositions == null
      ? null
      : automationRateFromPositions(
          comparison.noLevy.positionsDisplaced,
          startingPositions,
        );
  const withLevyRate =
    comparison == null || startingPositions == null
      ? null
      : automationRateFromPositions(
          comparison.withLevy.positionsDisplaced,
          startingPositions,
        );

  function handleLevyChange(value: number) {
    startTransition(() => {
      setCorrectiveMode(false);
      setLevyValue(snapToGrid(value, levyControl));
    });
  }

  function handleReplacementChange(value: number) {
    startTransition(() => {
      setReplacementValue(snapToGrid(value, replacementControl));
    });
  }

  function handleReset() {
    startTransition(() => {
      setCorrectiveMode(false);
      setLevyValue(levyControl.default);
      setReplacementValue(replacementControl.default);
    });
  }

  function handleUseCorrectiveLevy() {
    const data = exportData;
    if (!data) return;
    startTransition(() => {
      const benchmark = findReplacementBenchmark(
        data,
        snapToGrid(replacementValue, replacementControl),
      );
      if (benchmark) {
        setLevyValue(
          snapToGrid(
            benchmark.correctiveLevyPerAutomatedPosition,
            levyControl,
          ),
        );
      }
      setCorrectiveMode(true);
    });
  }

  return (
    <div className="sim-workbench">
      <div className="sim-banner-row">
        <p className="synthetic-banner" role="status">
          {exportData.assumptions.headline}
          <span>
            This scenario uses synthetic inputs · not a UK forecast or proposed
            tax rate
          </span>
        </p>
        <p className="units-chip" aria-label="Units">
          Units: £ annual · 2026 prices · gross positions
        </p>
      </div>

      <header className="sim-intro">
        <p className="section-kicker">Public comparison</p>
        <h1 id="simulator-heading" className="section-title section-title-wide">
          UK Automation Policy Simulator
        </h1>
        <p className="section-copy">
          Change the annual levy and compare how many positions firms would
          automate in an illustrative UK sector, with and without that levy.
          Income replacement stays the same under both policies so the chart
          isolates the levy effect.
        </p>
      </header>

      <div className={`sim-layout${isPending ? " is-updating" : ""}`}>
        <aside className="sim-sidebar">
          <SimulatorControls
            levyControl={levyControl}
            replacementControl={replacementControl}
            levyValue={levyValue}
            replacementValue={replacementValue}
            selectedLevyDisplay={selectedLevy}
            correctiveMode={correctiveMode}
            correctiveLevy={
              activeBenchmark?.correctiveLevyPerAutomatedPosition ?? null
            }
            onLevyChange={handleLevyChange}
            onReplacementChange={handleReplacementChange}
            onReset={handleReset}
            onUseCorrectiveLevy={handleUseCorrectiveLevy}
          />

          <details className="methodology-disclosure">
            <summary>How the model works</summary>
            <p>{exportData.methodology.summary}</p>
            <p>{exportData.methodology.details}</p>
            <p>
              Both policy outcomes are precomputed Nash equilibria from the
              Phase 1 offline engine. Export <code>{exportData.version}</code>
              {exportData.validatedAt
                ? ` · validated ${new Date(exportData.validatedAt).toLocaleDateString("en-GB")}`
                : null}
              .
            </p>
            <p>
              A corrective levy can match the cooperative allocation while firms
              still pay the levy. Matching cooperative displacement therefore
              does not by itself restore cooperative operating profit; a separate
              fixed rebate would be needed for that accounting identity
              {comparison?.cooperativeOperatingProfitAggregate == null
                ? "."
                : ` (cooperative operating profit here is ${formatGbp(comparison.cooperativeOperatingProfitAggregate)} aggregate before levy).`}
            </p>
            <p>
              Source:{" "}
              <a
                href={
                  exportData.source?.url ??
                  "https://arxiv.org/abs/2603.20617v4"
                }
                target="_blank"
                rel="noreferrer"
              >
                The AI Layoff Trap (
                {exportData.source?.arxiv ?? "arXiv:2603.20617v4"})
              </a>
              .
            </p>
            {exportData.assumptions.items.length ? (
              <ul>
                {exportData.assumptions.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </details>
        </aside>

        <section
          className="sim-results"
          aria-labelledby="comparison-heading"
          aria-busy={isPending}
        >
          <div className="sim-results-header">
            <h2 id="comparison-heading" className="sim-panel-title">
              Side-by-side policy comparison
            </h2>
            <p className="sim-sector-label">{exportData.sector.description}</p>
          </div>

          {correctiveMode && comparison && displacementChange != null ? (
            <p className="sim-corrective-summary" role="status">
              Corrective levy applied at{" "}
              {formatLevyControl(selectedLevy)} per automated position per year
              with {formatShare(replacementValue)} income replacement. Gross
              positions displaced fall by{" "}
              {formatPositions(Math.abs(displacementChange))}
              {displacementChange >= 0 ? "" : " (an increase)"} versus No new
              levy
              {comparison.cooperativePositionsDisplaced == null
                ? "."
                : `, matching the cooperative benchmark of ${formatPositions(comparison.cooperativePositionsDisplaced)}.`}
            </p>
          ) : (
            <p className="sim-active-settings" aria-live="polite">
              Income replacement {formatShare(replacementValue)} · selected levy{" "}
              {formatLevyControl(selectedLevy)}.
            </p>
          )}

          <div className="scenario-strip" aria-hidden="true">
            <span className="scenario-pill scenario-pill-no">No new levy</span>
            <span className="scenario-pill scenario-pill-yes">With a levy</span>
            <span className="scenario-pill scenario-pill-coop">
              Cooperative benchmark
            </span>
          </div>

          <PerHundredInfographic
            noLevyRate={noLevyRate}
            withLevyRate={withLevyRate}
            noLevyPositions={comparison?.noLevy.positionsDisplaced ?? null}
            withLevyPositions={comparison?.withLevy.positionsDisplaced ?? null}
            levyPerAutomatedPosition={
              comparison?.levyPerAutomatedPosition ?? null
            }
          />

          <PairedBarChart
            noLevyValue={comparison?.noLevy.positionsDisplaced ?? null}
            withLevyValue={comparison?.withLevy.positionsDisplaced ?? null}
            cooperativeValue={comparison?.cooperativePositionsDisplaced ?? null}
            unitLabel="gross positions"
          />

          <OutcomeMetrics
            noLevy={comparison?.noLevy ?? null}
            withLevy={comparison?.withLevy ?? null}
          />
        </section>
      </div>

      <section
        className="sim-footer-links"
        aria-labelledby="sim-next-heading"
      >
        <h2 id="sim-next-heading" className="sim-panel-title">
          After the public comparison
        </h2>
        <p className="section-copy">
          Configurable scenarios, saved comparisons and AI-assisted explanations
          belong in the planned private workspace. This public page stays
          browser-only.
        </p>
        <div className="cta-row" style={{ marginTop: "1.25rem" }}>
          <Link className="button button-ghost" href="/">
            Back to home
          </Link>
        </div>
      </section>
    </div>
  );
}
