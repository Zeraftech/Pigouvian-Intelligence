"use client";

import {
  formatLevyControl,
  formatShare,
} from "@/lib/simulator/format";
import type { ControlSpec } from "@/lib/simulator/types";

type SimulatorControlsProps = {
  levyControl: ControlSpec;
  replacementControl: ControlSpec;
  levyValue: number;
  replacementValue: number;
  selectedLevyDisplay: number;
  correctiveMode: boolean;
  correctiveLevy: number | null;
  disabled?: boolean;
  onLevyChange: (value: number) => void;
  onReplacementChange: (value: number) => void;
  onReset: () => void;
  onUseCorrectiveLevy: () => void;
};

export function SimulatorControls({
  levyControl,
  replacementControl,
  levyValue,
  replacementValue,
  selectedLevyDisplay,
  correctiveMode,
  correctiveLevy,
  disabled = false,
  onLevyChange,
  onReplacementChange,
  onReset,
  onUseCorrectiveLevy,
}: SimulatorControlsProps) {
  const sliderDisabled = disabled;
  const sliderValue = Math.min(
    levyControl.max,
    Math.max(levyControl.min, levyValue),
  );
  const showZeroLevyCue =
    !disabled && !correctiveMode && selectedLevyDisplay === 0;

  return (
    <div className="sim-controls">
      <div className="sim-controls-header">
        <h2 className="sim-panel-title">Policy controls</h2>
        <button
          type="button"
          className="button button-ghost button-compact"
          onClick={onReset}
          disabled={disabled}
        >
          Reset
        </button>
      </div>

      <p className="control-primer">
        When a firm automates a role, it saves on labour costs. If displaced
        workers have less to spend, the loss of sales can fall across many
        firms.
      </p>

      <div className="control-stack">
        <label className="control-field" htmlFor="levy-control">
          <span className="control-label-row">
            <span>{levyControl.label}</span>
            <span className="control-value" aria-live="polite">
              {formatLevyControl(selectedLevyDisplay)}
              <span className="control-unit"> / automated position / year</span>
            </span>
          </span>
          <input
            id="levy-control"
            type="range"
            min={levyControl.min}
            max={levyControl.max}
            step={levyControl.step}
            value={sliderValue}
            disabled={sliderDisabled}
            aria-valuetext={`${formatLevyControl(selectedLevyDisplay)} per automated position per year${correctiveMode ? ", corrective levy applied" : ""}`}
            onChange={(event) => onLevyChange(Number(event.target.value))}
          />
          <span className="control-range">
            <span>{formatLevyControl(levyControl.min)}</span>
            <span>{formatLevyControl(levyControl.max)}</span>
          </span>
          <span className="control-note">
            Selected levy: {formatLevyControl(selectedLevyDisplay)} per
            automated position per year.
            {correctiveMode
              ? " Move the slider to leave the corrective setting."
              : null}
          </span>
        </label>

        <div className="control-actions">
          <div className="control-action-row">
            <button
              type="button"
              className={`button button-accent${correctiveMode ? " is-applied" : ""}`}
              onClick={onUseCorrectiveLevy}
              disabled={disabled || correctiveLevy == null || correctiveMode}
              aria-pressed={correctiveMode}
            >
              {correctiveMode
                ? "Corrective levy applied"
                : "Apply corrective levy"}
            </button>
            {showZeroLevyCue ? (
              <p className="control-try-cue">
                Try the model’s corrective levy and see whether the “With a
                levy” bar reaches the dashed benchmark.
              </p>
            ) : null}
          </div>
          {correctiveLevy != null && !correctiveMode && !showZeroLevyCue ? (
            <p className="control-note">
              Model-implied corrective levy for this income-replacement setting:{" "}
              {formatLevyControl(correctiveLevy)} per automated position per
              year.
            </p>
          ) : null}
        </div>

        <label className="control-field" htmlFor="replacement-control">
          <span className="control-label-row">
            <span>{replacementControl.label}</span>
            <span className="control-value" aria-live="polite">
              {formatShare(replacementValue)}
            </span>
          </span>
          <input
            id="replacement-control"
            type="range"
            min={replacementControl.min}
            max={replacementControl.max}
            step={replacementControl.step}
            value={replacementValue}
            disabled={disabled}
            aria-valuetext={`${formatShare(replacementValue)} of displaced wage income replaced`}
            onChange={(event) =>
              onReplacementChange(Number(event.target.value))
            }
          />
          <span className="control-range">
            <span>{formatShare(replacementControl.min)}</span>
            <span>{formatShare(replacementControl.max)}</span>
          </span>
          <span className="control-note">
            Share of displaced wage income replaced through new earnings,
            transfers or other sources. Held constant across both policies.
          </span>
        </label>
      </div>
    </div>
  );
}
