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
  // In corrective mode the displayed levy may fall between ticks; the range
  // input stays at the nearest snapped value until the user moves it.
  const sliderValue = Math.min(
    levyControl.max,
    Math.max(levyControl.min, levyValue),
  );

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
            aria-valuetext={`${formatLevyControl(selectedLevyDisplay)} per automated position per year${correctiveMode ? ", model-implied corrective levy" : ""}`}
            onChange={(event) => onLevyChange(Number(event.target.value))}
          />
          <span className="control-range">
            <span>{formatLevyControl(levyControl.min)}</span>
            <span>{formatLevyControl(levyControl.max)}</span>
          </span>
          {correctiveMode ? (
            <span className="control-note control-note-active" role="status">
              Using the exact model-implied corrective levy
              {correctiveLevy == null
                ? ""
                : ` (${formatLevyControl(correctiveLevy)})`}
              . Moving the slider returns to the regular grid.
            </span>
          ) : (
            <span className="control-note">
              Selected levy: {formatLevyControl(selectedLevyDisplay)} per
              automated position per year.
            </span>
          )}
        </label>

        <div className="control-actions">
          <button
            type="button"
            className={`button button-compact${correctiveMode ? " button-accent" : " button-ghost"}`}
            onClick={onUseCorrectiveLevy}
            disabled={disabled || correctiveLevy == null}
            aria-pressed={correctiveMode}
          >
            Use model-implied corrective levy
          </button>
          {correctiveLevy != null ? (
            <p className="control-note">
              Under the selected income-replacement assumption the model-implied
              corrective levy is {formatLevyControl(correctiveLevy)} per
              automated position per year
              {correctiveMode
                ? " (loaded exactly, including values between slider ticks)."
                : "."}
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
            Distinct from a re-employment rate.
          </span>
        </label>
      </div>
    </div>
  );
}
