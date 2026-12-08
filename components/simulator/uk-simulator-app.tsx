"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { PairedBarChart } from "@/components/simulator/paired-bar-chart";
import { OutcomeMetrics } from "@/components/simulator/outcome-metrics";
import { SimulatorControls } from "@/components/simulator/simulator-controls";
import {
  loadSimulatorExport,
  loadSimulatorManifest,
} from "@/lib/simulator/load-export";
import { buildComparison, snapToGrid } from "@/lib/simulator/lookup";
import type {
  ActiveComparison,
  UkSimulatorExport,
} from "@/lib/simulator/types";

type UkSimulatorAppProps = {
  contactHref?: string;
  contactEmail?: string;
};

type LoadState = "loading" | "pending" | "ready";

export function UkSimulatorApp({
  contactHref,
  contactEmail,
}: UkSimulatorAppProps) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [exportData, setExportData] = useState<UkSimulatorExport | null>(null);
  const [levyValue, setLevyValue] = useState(0);
  const [replacementValue, setReplacementValue] = useState(0);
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
    return buildComparison(exportData, levyValue, replacementValue);
  }, [exportData, levyValue, replacementValue]);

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
          This public comparison will let visitors set an annual automation levy
          and an income-replacement share, then review No new levy against With
          a levy for an illustrative UK sector — covering displaced positions,
          worker income, firm profit and levy receipts.
        </p>
        <div className="cta-row" style={{ marginTop: "1.75rem" }}>
          {contactHref ? (
            <a className="button button-accent" href={contactHref}>
              Discuss a pilot
              {contactEmail ? ` · ${contactEmail}` : null}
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

  function handleLevyChange(value: number) {
    startTransition(() => {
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
      setLevyValue(levyControl.default);
      setReplacementValue(replacementControl.default);
    });
  }

  return (
    <div className="sim-workbench">
      <div className="sim-banner-row">
        <p className="synthetic-banner" role="status">
          {exportData.assumptions.headline}
          <span>
            Illustrative UK sector · not a forecast of a named industry
          </span>
        </p>
        <p className="units-chip" aria-label="Units">
          Units: £ annual · gross positions
        </p>
      </div>

      <header className="sim-intro">
        <p className="section-kicker">Public comparison</p>
        <h1 id="simulator-heading" className="section-title section-title-wide">
          UK Automation Policy Simulator
        </h1>
        <p className="section-copy">
          Compare <strong>No new levy</strong> with <strong>With a levy</strong>{" "}
          for an illustrative UK sector. Set the annual levy per automated
          position and the share of displaced worker income replaced. Income
          replacement stays the same under both policies so the chart isolates
          the levy.
        </p>
        <p className="section-copy">
          Results for {exportData.sector.label}. Export{" "}
          <code>{exportData.version}</code>
          {exportData.validatedAt
            ? ` · validated ${new Date(exportData.validatedAt).toLocaleDateString("en-GB")}`
            : null}
          .
        </p>
      </header>

      <div className={`sim-layout${isPending ? " is-updating" : ""}`}>
        <aside className="sim-sidebar">
          <SimulatorControls
            levyControl={levyControl}
            replacementControl={replacementControl}
            levyValue={levyValue}
            replacementValue={replacementValue}
            onLevyChange={handleLevyChange}
            onReplacementChange={handleReplacementChange}
            onReset={handleReset}
          />

          <details className="methodology-disclosure">
            <summary>Methodology</summary>
            <p>{exportData.methodology.summary}</p>
            {exportData.methodology.details ? (
              <p>{exportData.methodology.details}</p>
            ) : null}
            {exportData.assumptions.items.length ? (
              <ul>
                {exportData.assumptions.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </details>

          {contactHref ? (
            <a className="button button-accent discuss-pilot" href={contactHref}>
              Discuss a pilot
              {contactEmail ? ` with ${contactEmail}` : null}
            </a>
          ) : null}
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

          <div className="scenario-strip" aria-hidden="true">
            <span className="scenario-pill scenario-pill-no">No new levy</span>
            <span className="scenario-pill scenario-pill-yes">With a levy</span>
          </div>

          <PairedBarChart
            noLevyValue={comparison?.noLevy.positionsDisplaced ?? null}
            withLevyValue={comparison?.withLevy.positionsDisplaced ?? null}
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
          <Link className="button button-ghost" href="/#request-access">
            Request access
          </Link>
          <Link className="button button-ghost" href="/">
            Back to home
          </Link>
        </div>
      </section>
    </div>
  );
}
