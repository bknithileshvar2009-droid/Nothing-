import {
  Camera,
  CameraOff,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  Hand,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GESTURE_LABELS,
  type GestureSettings,
  type LiveTelemetry,
} from '../types/gesture';

interface ControlDashboardProps {
  open: boolean;
  onToggleOpen: () => void;
  telemetry: LiveTelemetry;
  settings: GestureSettings;
  onUpdateSettings: (patch: Partial<GestureSettings>) => void;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onSetGestureControl: (enabled: boolean) => void;
  onOpenCalibration: () => void;
  onOpenCustomization: () => void;
  onResetSettings: () => void;
}

export function ControlDashboard({
  open,
  onToggleOpen,
  telemetry,
  settings,
  onUpdateSettings,
  onStartCamera,
  onStopCamera,
  onSetGestureControl,
  onOpenCalibration,
  onOpenCustomization,
  onResetSettings,
}: ControlDashboardProps) {
  const isCamActive = telemetry.cameraStatus === 'active';
  const isCamBusy =
    telemetry.cameraStatus === 'requesting' || telemetry.cameraStatus === 'loading_model';

  const leftHand = telemetry.hands.find((h) => h.handedness === 'Left');
  const rightHand = telemetry.hands.find((h) => h.handedness === 'Right');

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Open Control Dashboard"
        className="fixed left-4 top-20 z-30 hud-glass px-3 py-2.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400/60 transition-colors cursor-pointer"
      >
        <Sliders className="w-4 h-4 text-cyan-400" />
        <span className="whitespace-nowrap">Controls</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
      </button>
    );
  }

  return (
    <aside
      aria-label="Air Motion Control Dashboard"
      className="fixed left-4 top-18 bottom-4 z-30 w-[300px] sm:w-[320px] hud-glass rounded-xl flex flex-col overflow-hidden"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-500/20">
        <div>
          <h2 className="font-display text-sm font-semibold tracking-wide text-cyan-200">
            Control Dashboard
          </h2>
          <p className="text-[11px] text-slate-400 font-mono-tabular">
            {isCamActive ? `${telemetry.cameraResolution} · ${telemetry.fps} FPS` : 'Local Vision Engine'}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Collapse Control Dashboard"
          className="p-1.5 rounded-md text-slate-400 hover:text-cyan-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Controls Body */}
      <div className="flex-1 overflow-y-auto hud-scroll p-4 space-y-5">
        {/* Camera Controls */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Camera Feed</span>
            <span className="text-[11px] font-mono-tabular text-cyan-300">
              {telemetry.cameraStatus === 'active'
                ? 'Active'
                : telemetry.cameraStatus === 'loading_model'
                  ? 'Loading Model'
                  : telemetry.cameraStatus === 'requesting'
                    ? 'Requesting'
                    : telemetry.cameraStatus === 'permission_denied'
                      ? 'Denied'
                      : telemetry.cameraStatus === 'not_found'
                        ? 'No Camera'
                        : 'Stopped'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onStartCamera}
              disabled={isCamActive || isCamBusy}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Start Camera</span>
            </button>
            <button
              type="button"
              onClick={onStopCamera}
              disabled={!isCamActive && !isCamBusy}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-slate-800/90 text-rose-200 border border-rose-500/35 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Stop Camera</span>
            </button>
          </div>
        </section>

        {/* Gesture Control Enable / Disable */}
        <section className="space-y-2.5 pt-3 border-t border-cyan-500/15">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Gesture Control</span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              {telemetry.gesturePausedByPalm
                ? 'Paused (Palm)'
                : telemetry.gestureControlEnabled
                  ? 'Enabled'
                  : 'Disabled'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSetGestureControl(true)}
              className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                telemetry.gestureControlEnabled && !telemetry.gesturePausedByPalm
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                  : 'bg-slate-900/60 text-slate-400 border-slate-700/70 hover:text-slate-200'
              }`}
            >
              Enable Control
            </button>
            <button
              type="button"
              onClick={() => onSetGestureControl(false)}
              className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                !telemetry.gestureControlEnabled
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                  : 'bg-slate-900/60 text-slate-400 border-slate-700/70 hover:text-slate-200'
              }`}
            >
              Disable Control
            </button>
          </div>
        </section>

        {/* Cursor Sensitivity & Smoothing */}
        <section className="space-y-3.5 pt-3 border-t border-cyan-500/15">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="sensitivity-slider" className="text-xs font-medium text-slate-300">
                Cursor Sensitivity
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {settings.sensitivity.toFixed(2)}x
              </span>
            </div>
            <input
              id="sensitivity-slider"
              type="range"
              min="0.6"
              max="2.8"
              step="0.05"
              value={settings.sensitivity}
              onChange={(e) =>
                onUpdateSettings({ sensitivity: parseFloat(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="smoothing-slider" className="text-xs font-medium text-slate-300">
                Cursor Smoothing
              </label>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {Math.round(settings.smoothing * 100)}%
              </span>
            </div>
            <input
              id="smoothing-slider"
              type="range"
              min="0.1"
              max="0.95"
              step="0.05"
              value={settings.smoothing}
              onChange={(e) =>
                onUpdateSettings({ smoothing: parseFloat(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
            />
          </div>
        </section>

        {/* Display & Audio Toggles */}
        <section className="space-y-2 pt-3 border-t border-cyan-500/15">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ showCameraPreview: !settings.showCameraPreview })
            }
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md bg-slate-900/60 border border-slate-700/70 hover:border-cyan-500/40 text-slate-200 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {settings.showCameraPreview ? (
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>Camera Preview</span>
            </span>
            <span className="font-mono-tabular text-cyan-300">
              {settings.showCameraPreview ? 'Visible' : 'Hidden'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showSkeleton: !settings.showSkeleton })}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md bg-slate-900/60 border border-slate-700/70 hover:border-cyan-500/40 text-slate-200 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Hand className="w-3.5 h-3.5 text-cyan-400" />
              <span>Hand Skeleton HUD</span>
            </span>
            <span className="font-mono-tabular text-cyan-300">
              {settings.showSkeleton ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md bg-slate-900/60 border border-slate-700/70 hover:border-cyan-500/40 text-slate-200 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {settings.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>Acoustic Feedback</span>
            </span>
            <span className="font-mono-tabular text-cyan-300">
              {settings.soundEnabled ? 'On' : 'Muted'}
            </span>
          </button>
        </section>

        {/* Calibration, Customization, Reset */}
        <section className="space-y-2 pt-3 border-t border-cyan-500/15">
          <button
            type="button"
            onClick={onOpenCalibration}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md bg-cyan-500/12 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 transition-colors cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Calibration</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomization}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md bg-slate-900/70 border border-slate-700/80 text-slate-200 hover:border-cyan-400/40 transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Gesture Customization</span>
          </button>

          <button
            type="button"
            onClick={onResetSettings}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md bg-slate-900/40 border border-slate-800 text-slate-300 hover:text-rose-200 hover:border-rose-500/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Settings</span>
          </button>
        </section>

        {/* Real-Time Hand Tracking Readout */}
        <section className="pt-3 border-t border-cyan-500/15 space-y-2">
          <div className="text-xs font-medium text-slate-300">Live Tracking Readout</div>
          <div className="space-y-1.5 text-[11px] font-mono-tabular bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Gesture</span>
              <span className="text-cyan-300">{GESTURE_LABELS[telemetry.activeGesture]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Right Hand</span>
              <span className="text-slate-200">
                {rightHand ? `${Math.round(rightHand.confidence * 100)}%` : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Left Hand</span>
              <span className="text-slate-200">
                {leftHand ? `${Math.round(leftHand.confidence * 100)}%` : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cursor Pos</span>
              <span className="text-slate-200">
                {telemetry.cursorX}px, {telemetry.cursorY}px
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Zoom Scale</span>
              <span className="text-slate-200">{Math.round(telemetry.zoomScale * 100)}%</span>
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
