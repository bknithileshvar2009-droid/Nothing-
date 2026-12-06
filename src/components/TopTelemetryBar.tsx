import { Camera, CameraOff, Hand } from 'lucide-react';
import {
  GESTURE_LABELS,
  type DemoPageId,
  type LiveTelemetry,
} from '../types/gesture';

interface TopTelemetryBarProps {
  activePage: DemoPageId;
  onSelectPage: (page: DemoPageId) => void;
  telemetry: LiveTelemetry;
  onToggleCamera: () => void;
}

const PAGES: ReadonlyArray<{ id: DemoPageId; label: string }> = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'media', label: 'Media & Docs' },
  { id: 'spatial', label: 'Spatial Canvas' },
  { id: 'lab', label: 'Gesture Lab' },
];

export function TopTelemetryBar({
  activePage,
  onSelectPage,
  telemetry,
  onToggleCamera,
}: TopTelemetryBarProps) {
  const isCamActive = telemetry.cameraStatus === 'active';
  const isCamBusy =
    telemetry.cameraStatus === 'requesting' || telemetry.cameraStatus === 'loading_model';

  const primaryHand = telemetry.hands[0];

  return (
    <header className="relative z-30 flex items-center justify-between gap-8 px-6 h-14 border-b border-cyan-500/20 bg-[#050912]/80 backdrop-blur-md">
      {/* Zone 1: Single-line Brand Wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <span className="font-display text-lg font-bold tracking-wider text-cyan-300 whitespace-nowrap shrink-0">
          AIR MOTION
        </span>
      </div>

      {/* Zone 2: Clean 4-Page Navigation Tabs */}
      <nav
        aria-label="Workspace Pages"
        className="hidden md:flex items-center gap-2 shrink-0"
      >
        {PAGES.map((page) => {
          const active = activePage === page.id;
          return (
            <button
              key={page.id}
              type="button"
              onClick={() => onSelectPage(page.id)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-cyan-500/18 text-cyan-200 border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.18)]'
                  : 'text-slate-300 hover:text-cyan-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              {page.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Real Live Telemetry + Primary Camera Action */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden xl:flex items-center gap-3 text-xs font-mono-tabular text-slate-300 whitespace-nowrap shrink-0">
          <span className="flex items-center gap-1.5">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                isCamActive
                  ? 'bg-emerald-400'
                  : isCamBusy
                    ? 'bg-amber-400'
                    : 'bg-slate-500'
              }`}
            />
            <span>
              {isCamActive
                ? `Live · ${telemetry.fps} FPS`
                : telemetry.cameraStatus === 'loading_model'
                  ? 'Loading Model'
                  : telemetry.cameraStatus === 'requesting'
                    ? 'Requesting Cam'
                    : 'Camera Off'}
            </span>
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="flex items-center gap-1.5 text-cyan-300">
            <Hand className="w-3.5 h-3.5" />
            <span>
              {primaryHand
                ? `${primaryHand.handedness} (${Math.round(primaryHand.confidence * 100)}%)`
                : 'No Hand'}
            </span>
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-200 min-w-[130px] truncate">
            {telemetry.gesturePausedByPalm
              ? 'Paused (Open Palm)'
              : GESTURE_LABELS[telemetry.activeGesture]}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-400">
            {String(telemetry.cursorX).padStart(4, '0')},{' '}
            {String(telemetry.cursorY).padStart(4, '0')}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleCamera}
          disabled={isCamBusy}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isCamActive
              ? 'bg-rose-500/20 text-rose-200 border border-rose-400/50 hover:bg-rose-500/30'
              : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
          } disabled:opacity-60`}
        >
          {isCamActive ? (
            <>
              <CameraOff className="w-3.5 h-3.5" />
              <span>Stop Camera</span>
            </>
          ) : (
            <>
              <Camera className="w-3.5 h-3.5" />
              <span>{isCamBusy ? 'Starting...' : 'Start Camera'}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
