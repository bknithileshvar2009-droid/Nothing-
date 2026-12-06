import { Sliders, X } from 'lucide-react';
import {
  PEACE_SHORTCUT_LABELS,
  type GestureSettings,
  type LiveTelemetry,
  type PeaceShortcutAction,
} from '../types/gesture';

interface GestureCustomizationModalProps {
  open: boolean;
  onClose: () => void;
  settings: GestureSettings;
  telemetry: LiveTelemetry;
  onUpdateSettings: (patch: Partial<GestureSettings>) => void;
}

const SHORTCUT_OPTIONS = Object.keys(PEACE_SHORTCUT_LABELS) as PeaceShortcutAction[];

export function GestureCustomizationModal({
  open,
  onClose,
  settings,
  telemetry,
  onUpdateSettings,
}: GestureCustomizationModalProps) {
  if (!open) return null;

  const primaryHand = telemetry.hands[0];
  const livePinch = primaryHand ? primaryHand.pinchRatio : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg hud-glass-elevated rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="custom-title"
              className="font-display text-lg font-semibold text-cyan-200 flex items-center gap-2"
            >
              <Sliders className="w-5 h-5 text-cyan-400" />
              <span>Gesture Customization</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Assign the Peace Sign shortcut action and fine-tune thumb-to-index pinch sensitivity.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gesture Customization"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Peace Sign Shortcut Assignment */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-300">
            Peace Sign Shortcut Action (Hold V-Sign ~0.5s)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SHORTCUT_OPTIONS.map((action) => {
              const selected = settings.peaceShortcut === action;
              return (
                <button
                  key={action}
                  type="button"
                  onClick={() => onUpdateSettings({ peaceShortcut: action })}
                  className={`text-left px-3 py-2.5 text-xs rounded-md border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 font-semibold'
                      : 'bg-slate-900/60 border-slate-700/80 text-slate-300 hover:border-cyan-500/40'
                  }`}
                >
                  {PEACE_SHORTCUT_LABELS[action]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pinch Sensitivity Threshold + Live Meter */}
        <div className="p-3.5 rounded-lg bg-slate-950/70 border border-cyan-500/20 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Pinch Click Threshold</span>
            <span className="font-mono-tabular text-cyan-300">
              {settings.pinchThreshold.toFixed(2)} (palm ratio)
            </span>
          </div>
          <input
            type="range"
            min="0.22"
            max="0.46"
            step="0.01"
            value={settings.pinchThreshold}
            onChange={(e) =>
              onUpdateSettings({ pinchThreshold: parseFloat(e.target.value) })
            }
            className="w-full accent-cyan-400 cursor-pointer"
          />
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono-tabular text-slate-400">
              <span>Live Pinch Distance</span>
              <span>{livePinch !== null ? livePinch.toFixed(2) : 'No hand'}</span>
            </div>
            <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden">
              {livePinch !== null && (
                <div
                  className={`h-full transition-all duration-75 ${
                    livePinch <= settings.pinchThreshold ? 'bg-amber-400' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.min(livePinch * 100, 100)}%` }}
                />
              )}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white"
                style={{ left: `${settings.pinchThreshold * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-cyan-500/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
}
