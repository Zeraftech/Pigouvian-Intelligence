"use client";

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
  ControlSpec,
  SimulatorManifest,
  UkSimulatorExport,
} from "@/lib/simulator/types";

type UkSimulatorAppProps = {
  contactHref?: string;
  contactEmail?: string;
};

const pendingLevyControl: ControlSpec = {
  id: "levy",
  label: "Annual levy per automated position",
  unit: "GBP",
  min: 0,
  max: 20000,
  step: 1000,
  default: 5000,
};

const pendingReplacementControl: ControlSpec = {
  id: "replacement",
  label: "Share of displaced worker income replaced",
  unit: "share",
  min: 0,
  max: 1,
  step: 0.05,
  default: 0.3,
};

export function UkSimulatorApp({
  contactHref,
  contactEmail,
}: UkSimulatorAppProps) {
  const [manifest, setManifest] = useState<SimulatorManifest | null>(null);
  const [exportData, setExportData] = useState<UkSimulatorExport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [levyValue, setLevyValue] = useState(pendingLevyControl.default);
  const [replacementValue, setReplacementValue] = useState(
    pendingReplacementControl.default,
  );
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const nextManifest = await loadSimulatorManifest();
        if (cancelled) return;
        setManifest(nextManifest);

        if (
          nextManifest.status !== "validated" ||
          !nextManifest.exportPath ||
          !nextManifest.currentVersion
        ) {
          setExportData(null);
          return;
        }

        const nextExport = await loadSimulatorExport(nextManifest.exportPath);
        if (cancelled) return;

        if (nextExport.status !== "validated" || !nextExport.engine?.checksPassed) {
          setExportData(null);
          setError(
            "Export is present but not marked validated. Keeping the in-development shell.",
          );
          return;
        }

        setExportData(nextExport);
        setLevyValue(nextExport.controls.levyPerAutomatedPosition.default);
        setReplacementValue(nextExport.controls.incomeReplacementShare.default);
      } catch (bootError) {
        if (cancelled) return;
        setError(
          bootError instanceof Error
            ? bootError.message
            : "Unable to load simulator data.",
        );
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = Boolean(exportData);
  const levyControl =
    exportData?.controls.levyPerAutomatedPosition ?? pendingLevyControl;
  const replacementControl =
    exportData?.controls.incomeReplacementShare ?? pendingReplacementControl;

  const comparison: ActiveComparison | null = useMemo(() => {
    if (!exportData) return null;
    return buildComparison(exportData, levyValue, replacementValue);
  }, [exportData, levyValue, replacementValue]);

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
          Synthetic assumptions
          <span>
            Illustrative UK sector · not a forecast of a named industry
          </span>
        </p>
        <p className="units-chip" aria-label="Units">
          Units: £ annual · gross positions
        </p>
      </div>

      <header className="sim-intro">
        <p className="section-kicker">
          {ready ? "Public comparison" : "In development"}
        </p>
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
        {!ready ? (
          <p className="section-copy">
            Live result values load from a versioned static JSON export after
            the Python engine passes validation. This page does not invent
            figures or run a browser-side model.
            {manifest?.note ? ` ${manifest.note}` : null}
          </p>
        ) : (
          <p className="section-copy">
            Results for {exportData?.sector.label}. Export{" "}
            <code>{exportData?.version}</code>
            {exportData?.validatedAt
              ? ` · validated ${new Date(exportData.validatedAt).toLocaleDateString("en-GB")}`
              : null}
            .
          </p>
        )}
        {error ? (
          <p className="sim-error" role="alert">
            {error}
          </p>
        ) : null}
      </header>

      <div className={`sim-layout${isPending ? " is-updating" : ""}`}>
        <aside className="sim-sidebar">
          <SimulatorControls
            levyControl={levyControl}
            replacementControl={replacementControl}
            levyValue={levyValue}
            replacementValue={replacementValue}
            disabled={!ready}
            onLevyChange={handleLevyChange}
            onReplacementChange={handleReplacementChange}
            onReset={handleReset}
          />

          <details className="methodology-disclosure">
            <summary>Methodology</summary>
            <p>
              {exportData?.methodology.summary ??
                "The comparison will read precomputed grid points from a validated Python-engine export. Control values snap to that grid. No new levy always uses a £0 levy; With a levy uses the selected levy. Income replacement is applied equally to both columns."}
            </p>
            {exportData?.methodology.details ? (
              <p>{exportData.methodology.details}</p>
            ) : (
              <p>
                Until the export is published, controls stay visible but inactive
                so the public layout can be reviewed without provisional numbers.
              </p>
            )}
            {exportData?.assumptions.items?.length ? (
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
          aria-busy={!ready || isPending}
        >
          <div className="sim-results-header">
            <h2 id="comparison-heading" className="sim-panel-title">
              Side-by-side policy comparison
            </h2>
            <p className="sim-sector-label">
              {exportData?.sector.description ??
                "Illustrative UK sector reserved for the validated export."}
            </p>
          </div>

          <div className="scenario-strip" aria-hidden="true">
            <span className="scenario-pill scenario-pill-no">No new levy</span>
            <span className="scenario-pill scenario-pill-yes">With a levy</span>
          </div>

          <PairedBarChart
            noLevyValue={comparison?.noLevy.positionsDisplaced ?? null}
            withLevyValue={comparison?.withLevy.positionsDisplaced ?? null}
            unitLabel="gross positions"
            pending={!ready}
          />

          <OutcomeMetrics
            noLevy={comparison?.noLevy ?? null}
            withLevy={comparison?.withLevy ?? null}
            pending={!ready}
          />

          {!ready ? (
            <div className="results-placeholder sim-inline-placeholder">
              <p className="placeholder-title">
                Awaiting validated model export
              </p>
              <p className="placeholder-copy">
                When the engine export is attached, these panels update from
                grid-snapped static results for both scenarios. A zero levy must
                produce identical outcomes across columns.
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
