import { Crosshair, FlipHorizontal, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  type GestureSettings,
  type LiveTelemetry,
} from '../types/gesture';

interface CalibrationModalProps {
  open: boolean;
  onClose: () => void;
  settings: GestureSettings;
  telemetry: LiveTelemetry;
  onUpdateSettings: (patch: Partial<GestureSettings>) => void;
}

export function CalibrationModal({
  open,
  onClose,
  settings,
  telemetry,
  onUpdateSettings,
}: CalibrationModalProps) {
  if (!open) return null;

  const primaryHand = telemetry.hands[0];
  const cal = settings.calibration;

  const captureCorner = (corner: 'topLeft' | 'bottomRight') => {
    if (!primaryHand) return;
    const tip = primaryHand.landmarks[8];
    if (corner === 'topLeft') {
      const nextMinX = Math.min(Math.max(tip.x, 0.02), cal.maxX - 0.18);
      const nextMinY = Math.min(Math.max(tip.y, 0.02), cal.maxY - 0.18);
      onUpdateSettings({
        calibration: { ...cal, minX: Number(nextMinX.toFixed(2)), minY: Number(nextMinY.toFixed(2)) },
      });
    } else {
      const nextMaxX = Math.max(Math.min(tip.x, 0.98), cal.minX + 0.18);
      const nextMaxY = Math.max(Math.min(tip.y, 0.98), cal.minY + 0.18);
      onUpdateSettings({
        calibration: { ...cal, maxX: Number(nextMaxX.toFixed(2)), maxY: Number(nextMaxY.toFixed(2)) },
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="calibration-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg hud-glass-elevated rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="calibration-title"
              className="font-display text-lg font-semibold text-cyan-200 flex items-center gap-2"
            >
              <Crosshair className="w-5 h-5 text-cyan-400" />
              <span>Workspace Calibration</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Define the camera region mapped to your full screen. The dashed cyan frame on the live video shows your active zone.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Calibration"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Hand Corner Capture */}
        <div className="p-3.5 rounded-lg bg-slate-950/70 border border-cyan-500/20 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Live Index Tip Capture</span>
            <span className="font-mono-tabular text-cyan-300">
              {primaryHand
                ? `X: ${primaryHand.landmarks[8].x.toFixed(2)} · Y: ${primaryHand.landmarks[8].y.toFixed(2)}`
                : 'Show hand to camera'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => captureCorner('topLeft')}
              disabled={!primaryHand}
              className="px-3 py-2 text-xs font-semibold rounded-md bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Capture Top-Left
            </button>
            <button
              type="button"
              onClick={() => captureCorner('bottomRight')}
              disabled={!primaryHand}
              className="px-3 py-2 text-xs font-semibold rounded-md bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Capture Bottom-Right
            </button>
          </div>
        </div>

        {/* Manual Bounds Sliders */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300">Left Margin</span>
              <span className="font-mono-tabular text-cyan-300">{Math.round(cal.minX * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.02"
              max="0.4"
              step="0.02"
              value={cal.minX}
              onChange={(e) => {
                const v = Math.min(parseFloat(e.target.value), cal.maxX - 0.16);
                onUpdateSettings({ calibration: { ...cal, minX: Number(v.toFixed(2)) } });
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300">Right Margin</span>
              <span className="font-mono-tabular text-cyan-300">{Math.round(cal.maxX * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="0.98"
              step="0.02"
              value={cal.maxX}
              onChange={(e) => {
                const v = Math.max(parseFloat(e.target.value), cal.minX + 0.16);
                onUpdateSettings({ calibration: { ...cal, maxX: Number(v.toFixed(2)) } });
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300">Top Margin</span>
              <span className="font-mono-tabular text-cyan-300">{Math.round(cal.minY * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.02"
              max="0.4"
              step="0.02"
              value={cal.minY}
              onChange={(e) => {
                const v = Math.min(parseFloat(e.target.value), cal.maxY - 0.16);
                onUpdateSettings({ calibration: { ...cal, minY: Number(v.toFixed(2)) } });
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300">Bottom Margin</span>
              <span className="font-mono-tabular text-cyan-300">{Math.round(cal.maxY * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="0.98"
              step="0.02"
              value={cal.maxY}
              onChange={(e) => {
                const v = Math.max(parseFloat(e.target.value), cal.minY + 0.16);
                onUpdateSettings({ calibration: { ...cal, maxY: Number(v.toFixed(2)) } });
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Mirror Camera Toggle */}
        <button
          type="button"
          onClick={() => onUpdateSettings({ mirrorCamera: !settings.mirrorCamera })}
          className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-md bg-slate-900/70 border border-slate-700 hover:border-cyan-400/50 text-slate-200 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <FlipHorizontal className="w-4 h-4 text-cyan-400" />
            <span>Mirror Camera Feed (Selfie Mode)</span>
          </span>
          <span className="font-mono-tabular text-cyan-300">
            {settings.mirrorCamera ? 'Enabled' : 'Disabled'}
          </span>
        </button>

        <div className="flex items-center justify-between pt-2 border-t border-cyan-500/20">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                calibration: { ...DEFAULT_SETTINGS.calibration },
                mirrorCamera: true,
              })
            }
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Default Bounds</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
