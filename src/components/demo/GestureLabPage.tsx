import { Crosshair, Hand, Sliders } from 'lucide-react';
import {
  GESTURE_LABELS,
  PEACE_SHORTCUT_LABELS,
  type GestureSettings,
  type LiveTelemetry,
} from '../../types/gesture';

interface GestureLabPageProps {
  telemetry: LiveTelemetry;
  settings: GestureSettings;
  onOpenCalibration: () => void;
  onOpenCustomization: () => void;
}

const GESTURE_GUIDE = [
  { gesture: 'Index Extended', action: 'Move Air Cursor smoothly across screen' },
  { gesture: 'Thumb + Index Pinch', action: 'Left click buttons, menus, and tabs' },
  { gesture: 'Hold Pinch & Move', action: 'Drag floating cards, nodes, and sliders' },
  { gesture: 'Two Fingers Together', action: 'Move up/down to scroll content' },
  { gesture: 'Open Palm (Hold)', action: 'Pause or resume gesture control hands-free' },
  { gesture: 'Closed Fist', action: 'Lock & freeze cursor movement' },
  { gesture: 'Two Hands Open', action: 'Spread or pinch hands to zoom interface' },
  { gesture: 'Fast Horizontal Swipe', action: 'Navigate left/right between pages' },
  { gesture: 'Peace Sign (V-Spread)', action: 'Trigger customizable shortcut action' },
];

export function GestureLabPage({
  telemetry,
  settings,
  onOpenCalibration,
  onOpenCustomization,
}: GestureLabPageProps) {
  const primaryHand = telemetry.hands[0];

  return (
    <div className="h-full overflow-y-auto hud-scroll p-4 md:p-6 space-y-5" data-air-scroll-container="true">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            Gesture Lab & Landmark Inspector
          </h1>
          <p className="text-xs text-slate-400">
            Inspect real-time MediaPipe finger joint states, pinch ratios, and configure gesture mappings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCalibration}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Calibrate Bounds</span>
          </button>
          <button
            type="button"
            onClick={onOpenCustomization}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Customize Shortcuts</span>
          </button>
        </div>
      </div>

      {/* Live Finger Extension & Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="hud-glass rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-cyan-200 flex items-center gap-2">
              <Hand className="w-4 h-4 text-cyan-400" />
              <span>Real-Time Finger Telemetry</span>
            </h2>
            <span className="text-xs font-mono-tabular text-slate-400">
              {primaryHand
                ? `${primaryHand.handedness} Hand · ${Math.round(primaryHand.confidence * 100)}%`
                : 'Waiting for hand'}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {(['thumb', 'index', 'middle', 'ring', 'pinky'] as const).map((finger) => {
              const extended = primaryHand ? primaryHand.fingerStates[finger] : false;
              return (
                <div
                  key={finger}
                  className={`p-2.5 rounded-lg border text-center transition-colors ${
                    extended
                      ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="text-[11px] capitalize font-medium">{finger}</div>
                  <div className="text-[10px] font-mono-tabular mt-1">
                    {primaryHand ? (extended ? 'OPEN' : 'CURLED') : '—'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1 text-xs font-mono-tabular">
            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[10px] text-slate-400">Pinch Ratio</div>
              <div className="text-sm text-cyan-300 mt-0.5">
                {primaryHand ? primaryHand.pinchRatio.toFixed(2) : '—'}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[10px] text-slate-400">V-Spread</div>
              <div className="text-sm text-cyan-300 mt-0.5">
                {primaryHand ? primaryHand.twoFingerSpreadRatio.toFixed(2) : '—'}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-[10px] text-slate-400">Active Gesture</div>
              <div className="text-sm text-amber-300 mt-0.5 truncate">
                {GESTURE_LABELS[telemetry.activeGesture]}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-300 pt-1">
            Peace Sign Shortcut:{' '}
            <span className="text-cyan-300 font-medium">
              {PEACE_SHORTCUT_LABELS[settings.peaceShortcut]}
            </span>
          </div>
        </div>

        {/* Gesture Command Reference */}
        <div className="hud-glass rounded-xl p-4 space-y-3">
          <h2 className="font-display text-sm font-semibold text-cyan-200">
            Supported Gesture Dictionary
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {GESTURE_GUIDE.map((item) => (
              <div
                key={item.gesture}
                className="p-2.5 rounded-lg bg-slate-950/55 border border-slate-800/90"
              >
                <div className="text-xs font-semibold text-cyan-300">{item.gesture}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{item.action}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
