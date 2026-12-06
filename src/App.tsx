import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Camera, RefreshCw, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  PEACE_SHORTCUT_LABELS,
  type DemoPageId,
  type GestureSettings,
} from './types/gesture';
import { useHandTracking } from './hooks/useHandTracking';
import { TopTelemetryBar } from './components/TopTelemetryBar';
import { ControlDashboard } from './components/ControlDashboard';
import { AirCursor } from './components/AirCursor';
import { CalibrationModal } from './components/CalibrationModal';
import { GestureCustomizationModal } from './components/GestureCustomizationModal';
import { WorkspacePage } from './components/demo/WorkspacePage';
import { MediaDocsPage } from './components/demo/MediaDocsPage';
import { SpatialCanvasPage } from './components/demo/SpatialCanvasPage';
import { GestureLabPage } from './components/demo/GestureLabPage';

const PAGE_ORDER: DemoPageId[] = ['workspace', 'media', 'spatial', 'lab'];

export default function App() {
  const [activePage, setActivePage] = useState<DemoPageId>('workspace');
  const [settings, setSettings] = useState<GestureSettings>(DEFAULT_SETTINGS);
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [customizationOpen, setCustomizationOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [beaconActive, setBeaconActive] = useState(false);
  const [dismissedWelcome, setDismissedWelcome] = useState(false);
  const [dismissedCamError, setDismissedCamError] = useState(false);

  const updateSettings = useCallback((patch: Partial<GestureSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const triggerBeacon = useCallback(() => {
    setBeaconActive(true);
    window.setTimeout(() => setBeaconActive(false), 1100);
  }, []);

  const handleSwipe = useCallback((dir: 'left' | 'right') => {
    setActivePage((prev) => {
      const idx = PAGE_ORDER.indexOf(prev);
      if (dir === 'right') {
        return PAGE_ORDER[(idx + 1) % PAGE_ORDER.length];
      }
      return PAGE_ORDER[(idx - 1 + PAGE_ORDER.length) % PAGE_ORDER.length];
    });
  }, []);

  const {
    videoRef,
    canvasRef,
    cursorRef,
    telemetry,
    startCamera,
    stopCamera,
    setGestureControlEnabled,
    setZoomScale,
    pushEventBanner,
  } = useHandTracking({
    settings,
    showCalibrationOverlay: calibrationOpen,
    onSwipe: handleSwipe,
    onPeaceShortcut: () => {
      const action = settings.peaceShortcut;
      pushEventBanner(`Peace Shortcut · ${PEACE_SHORTCUT_LABELS[action]}`);
      if (action === 'toggle_quick_menu') {
        setActivePage('workspace');
        setQuickMenuOpen((prev) => !prev);
      } else if (action === 'toggle_camera_preview') {
        setSettings((prev) => ({
          ...prev,
          showCameraPreview: !prev.showCameraPreview,
        }));
      } else if (action === 'reset_zoom') {
        setZoomScale(1);
      } else if (action === 'next_page') {
        handleSwipe('right');
      } else if (action === 'toggle_control_panel') {
        setDashboardOpen((prev) => !prev);
      } else if (action === 'play_beacon') {
        triggerBeacon();
      }
    },
  });

  const handleToggleCamera = useCallback(() => {
    setDismissedCamError(false);
    if (telemetry.cameraStatus === 'active') {
      stopCamera();
    } else {
      startCamera();
    }
  }, [telemetry.cameraStatus, startCamera, stopCamera]);

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setZoomScale(1);
    setGestureControlEnabled(true);
    pushEventBanner('Settings Reset to Defaults');
  }, [setZoomScale, setGestureControlEnabled, pushEventBanner]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCalibrationOpen(false);
        setCustomizationOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isCamActive = telemetry.cameraStatus === 'active';
  const showAirCursor =
    isCamActive &&
    telemetry.gestureControlEnabled &&
    telemetry.hands.length > 0;

  const hasCamError =
    !dismissedCamError &&
    (telemetry.cameraStatus === 'permission_denied' ||
      telemetry.cameraStatus === 'not_found' ||
      telemetry.cameraStatus === 'error');

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#04070D] text-slate-100 select-none">
      {/* 1. Full-Screen Live Webcam Background */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`fixed inset-0 w-full h-full object-cover transition-opacity duration-300 ${
          settings.mirrorCamera ? 'scale-x-[-1]' : ''
        } ${isCamActive && settings.showCameraPreview ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* 2. Dark Futuristic Transparent Overlay + Precision Coordinate Grid */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none transition-colors duration-300 hud-grid-bg ${
          isCamActive && settings.showCameraPreview
            ? 'bg-[#04070D]/62'
            : 'bg-[#04070D]/95'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(6, 182, 212, 0.08) 0%, rgba(4, 7, 13, 0.72) 75%)',
        }}
      />

      {/* 3. Live 60fps Hand Skeleton Overlay Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none z-20"
      />

      {/* 4. Top Telemetry Header */}
      <TopTelemetryBar
        activePage={activePage}
        onSelectPage={setActivePage}
        telemetry={telemetry}
        onToggleCamera={handleToggleCamera}
      />

      {/* 5. Floating Control Dashboard */}
      <ControlDashboard
        open={dashboardOpen}
        onToggleOpen={() => setDashboardOpen((o) => !o)}
        telemetry={telemetry}
        settings={settings}
        onUpdateSettings={updateSettings}
        onStartCamera={() => {
          setDismissedCamError(false);
          startCamera();
        }}
        onStopCamera={stopCamera}
        onSetGestureControl={setGestureControlEnabled}
        onOpenCalibration={() => setCalibrationOpen(true)}
        onOpenCustomization={() => setCustomizationOpen(true)}
        onResetSettings={handleResetSettings}
      />

      {/* 6. Interactive Demo Desktop Environment */}
      <main
        className={`relative z-10 h-[calc(100vh-3.5rem)] transition-all duration-200 ${
          dashboardOpen ? 'md:pl-[340px]' : 'pl-0'
        }`}
      >
        {/* Mobile Page Navigation Strip */}
        <div className="md:hidden flex items-center gap-1.5 px-4 pt-3 overflow-x-auto">
          {PAGE_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setActivePage(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === id
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'hud-glass text-slate-300'
              }`}
            >
              {id}
            </button>
          ))}
        </div>

        {/* Zoomable Interface Stage */}
        <div
          className="w-full h-full origin-center transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${telemetry.zoomScale})`,
          }}
        >
          {activePage === 'workspace' && (
            <WorkspacePage
              telemetry={telemetry}
              quickMenuOpen={quickMenuOpen}
              onToggleQuickMenu={() => setQuickMenuOpen((o) => !o)}
              beaconActive={beaconActive}
              onTriggerBeacon={triggerBeacon}
              onNavigatePage={setActivePage}
            />
          )}
          {activePage === 'media' && <MediaDocsPage />}
          {activePage === 'spatial' && (
            <SpatialCanvasPage
              zoomScale={telemetry.zoomScale}
              onSetZoomScale={setZoomScale}
            />
          )}
          {activePage === 'lab' && (
            <GestureLabPage
              telemetry={telemetry}
              settings={settings}
              onOpenCalibration={() => setCalibrationOpen(true)}
              onOpenCustomization={() => setCustomizationOpen(true)}
            />
          )}
        </div>
      </main>

      {/* 7. Live Event Toast Banner */}
      {telemetry.lastTriggeredEvent && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-18 right-5 z-40 hud-glass-elevated px-4 py-2 rounded-lg text-xs font-mono-tabular text-cyan-200 pointer-events-none"
        >
          {telemetry.lastTriggeredEvent}
        </div>
      )}

      {/* 8. First-Load Camera Activation Prompt (Non-Blocking) */}
      {telemetry.cameraStatus === 'idle' && !dismissedWelcome && (
        <div className="fixed bottom-5 right-5 z-40 max-w-sm hud-glass-elevated rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-cyan-200">
                Activate Touchless Hand Control
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Start your webcam to render the live camera background and control the screen with hand gestures. Everything runs locally in your browser.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissedWelcome(true)}
              aria-label="Dismiss prompt"
              className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startCamera}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Start Camera</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissedWelcome(true)}
              className="px-3 py-2 text-xs font-medium rounded-md text-slate-300 hover:text-white hover:bg-slate-800/70 cursor-pointer"
            >
              Explore with Mouse
            </button>
          </div>
        </div>
      )}

      {/* 9. Graceful Webcam Unavailable / Permission Error Card */}
      {hasCamError && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-40 max-w-md hud-glass-elevated border-rose-500/50 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h2 className="font-display text-sm font-semibold text-rose-200">
                Webcam Unavailable
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {telemetry.cameraError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissedCamError(true)}
              aria-label="Dismiss camera error"
              className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDismissedCamError(false);
                startCamera();
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Camera</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissedCamError(true)}
              className="px-3 py-2 text-xs font-medium rounded-md text-slate-300 hover:text-white hover:bg-slate-800/70 cursor-pointer"
            >
              Continue Without Camera
            </button>
          </div>
        </div>
      )}

      {/* 10. Calibration & Customization Modals */}
      <CalibrationModal
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
        settings={settings}
        telemetry={telemetry}
        onUpdateSettings={updateSettings}
      />

      <GestureCustomizationModal
        open={customizationOpen}
        onClose={() => setCustomizationOpen(false)}
        settings={settings}
        telemetry={telemetry}
        onUpdateSettings={updateSettings}
      />

      {/* 11. Glowing Futuristic Air Cursor */}
      <AirCursor
        cursorRef={cursorRef}
        visible={showAirCursor}
        activeGesture={telemetry.activeGesture}
        isPinching={telemetry.isPinching}
        isDragging={telemetry.isDragging}
        pausedByPalm={telemetry.gesturePausedByPalm}
        gestureProgress={telemetry.gestureProgress}
        zoomScale={telemetry.zoomScale}
      />
    </div>
  );
}
