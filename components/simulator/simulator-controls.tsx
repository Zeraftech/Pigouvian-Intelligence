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
  disabled?: boolean;
  onLevyChange: (value: number) => void;
  onReplacementChange: (value: number) => void;
  onReset: () => void;
};

export function SimulatorControls({
  levyControl,
  replacementControl,
  levyValue,
  replacementValue,
  disabled = false,
  onLevyChange,
  onReplacementChange,
  onReset,
}: SimulatorControlsProps) {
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
              {formatLevyControl(levyValue)}
              <span className="control-unit"> / automated position / year</span>
            </span>
          </span>
          <input
            id="levy-control"
            type="range"
            min={levyControl.min}
            max={levyControl.max}
            step={levyControl.step}
            value={levyValue}
            disabled={disabled}
            aria-valuetext={`${formatLevyControl(levyValue)} per automated position per year`}
            onChange={(event) => onLevyChange(Number(event.target.value))}
          />
          <span className="control-range">
            <span>{formatLevyControl(levyControl.min)}</span>
            <span>{formatLevyControl(levyControl.max)}</span>
          </span>
        </label>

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
            aria-valuetext={`${formatShare(replacementValue)} of displaced worker income replaced`}
            onChange={(event) =>
              onReplacementChange(Number(event.target.value))
            }
          />
          <span className="control-range">
            <span>{formatShare(replacementControl.min)}</span>
            <span>{formatShare(replacementControl.max)}</span>
          </span>
          <span className="control-note">
            Held constant across both policies in the comparison.
          </span>
        </label>
      </div>
    </div>
  );
}
