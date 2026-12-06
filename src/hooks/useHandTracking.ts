import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type {
  CameraStatus,
  GestureSettings,
  GestureType,
  LiveTelemetry,
  TrackedHand,
} from '../types/gesture';
import { OneEuroFilter2D } from '../utils/oneEuroFilter';
import { analyzeHand, GestureEngine } from '../utils/gestureRecognizer';
import { renderHandSkeletonOverlay } from '../utils/skeletonRenderer';
import { airPointer } from '../utils/airPointer';
import { soundFX } from '../utils/soundFx';

interface UseHandTrackingOptions {
  settings: GestureSettings;
  showCalibrationOverlay: boolean;
  onSwipe: (dir: 'left' | 'right') => void;
  onPeaceShortcut: () => void;
}

const INITIAL_UNLOCKED: Record<GestureType, boolean> = {
  idle: false,
  cursor_move: false,
  pinch_click: false,
  pinch_drag: false,
  open_palm: false,
  two_finger_scroll: false,
  closed_fist: false,
  two_hand_zoom: false,
  swipe_left: false,
  swipe_right: false,
  peace_sign: false,
};

export function useHandTracking({
  settings,
  showCalibrationOverlay,
  onSwipe,
  onPeaceShortcut,
}: UseHandTrackingOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const filterRef = useRef(new OneEuroFilter2D());
  const gestureEngineRef = useRef(new GestureEngine());

  // Mutable refs for 60fps loop without restarting effect on slider changes
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const showCalibrationRef = useRef(showCalibrationOverlay);
  showCalibrationRef.current = showCalibrationOverlay;

  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;

  const onPeaceShortcutRef = useRef(onPeaceShortcut);
  onPeaceShortcutRef.current = onPeaceShortcut;

  const gestureControlEnabledRef = useRef(true);
  const gesturePausedByPalmRef = useRef(false);

  const cursorPosRef = useRef({ x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 });
  const prevPinchDownRef = useRef(false);
  const prevDraggingRef = useRef(false);
  const zoomScaleRef = useRef(1);

  const lastVideoTimeRef = useRef(-1);
  const fpsCounterRef = useRef({ frames: 0, lastCheck: performance.now(), fps: 0 });
  const lastUiSyncRef = useRef(0);
  const unlockedRef = useRef<Record<GestureType, boolean>>({ ...INITIAL_UNLOCKED });
  const lastEventTimerRef = useRef<number | null>(null);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    cameraStatus: 'idle',
    cameraResolution: '—',
    cameraError: null,
    fps: 0,
    gestureControlEnabled: true,
    gesturePausedByPalm: false,
    hands: [],
    activeGesture: 'idle',
    gestureProgress: 0,
    cursorX: Math.round(window.innerWidth * 0.5),
    cursorY: Math.round(window.innerHeight * 0.5),
    isPinching: false,
    isDragging: false,
    zoomScale: 1,
    lastTriggeredEvent: null,
    unlockedGestures: { ...INITIAL_UNLOCKED },
  });

  useEffect(() => {
    soundFX.enabled = settings.soundEnabled;
  }, [settings.soundEnabled]);

  const pushEventBanner = useCallback((label: string) => {
    setTelemetry((prev) => ({ ...prev, lastTriggeredEvent: label }));
    if (lastEventTimerRef.current) {
      window.clearTimeout(lastEventTimerRef.current);
    }
    lastEventTimerRef.current = window.setTimeout(() => {
      setTelemetry((prev) => ({ ...prev, lastTriggeredEvent: null }));
    }, 2200);
  }, []);

  const ensureLandmarker = useCallback(async (): Promise<HandLandmarker> => {
    if (landmarkerRef.current) return landmarkerRef.current;

    const vision = await FilesetResolver.forVisionTasks('/wasm');
    try {
      const lm = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });
      landmarkerRef.current = lm;
      return lm;
    } catch {
      // Fallback to CPU delegate if WebGL delegate isn't available
      const lm = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/hand_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });
      landmarkerRef.current = lm;
      return lm;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if (prevPinchDownRef.current) {
      airPointer.pointerUp(cursorPosRef.current.x, cursorPosRef.current.y, false);
      prevPinchDownRef.current = false;
    }
    airPointer.clearHover();
    gestureEngineRef.current.reset();
    filterRef.current.reset();
    lastVideoTimeRef.current = -1;

    setTelemetry((prev) => ({
      ...prev,
      cameraStatus: 'idle',
      cameraResolution: '—',
      fps: 0,
      hands: [],
      activeGesture: 'idle',
      gestureProgress: 0,
      isPinching: false,
      isDragging: false,
    }));
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    const tick = (nowMs: number) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !streamRef.current || !landmarker) {
        return;
      }

      // Update real FPS counter
      fpsCounterRef.current.frames += 1;
      const elapsedFps = nowMs - fpsCounterRef.current.lastCheck;
      if (elapsedFps >= 500) {
        fpsCounterRef.current.fps = Math.round(
          (fpsCounterRef.current.frames * 1000) / elapsedFps
        );
        fpsCounterRef.current.frames = 0;
        fpsCounterRef.current.lastCheck = nowMs;
      }

      // Sync canvas dimensions to viewport
      if (canvas) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (canvas.width !== vw || canvas.height !== vh) {
          canvas.width = vw;
          canvas.height = vh;
        }
      }

      let trackedHands: TrackedHand[] = [];
      const curSettings = settingsRef.current;

      if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const results = landmarker.detectForVideo(video, nowMs);

        if (results.landmarks && results.landmarks.length > 0) {
          trackedHands = results.landmarks.map((lmList, idx) => {
            const handed = results.handedness?.[idx]?.[0];
            const category = handed?.categoryName ?? 'Right';
            const score = handed?.score ?? 0.9;
            return analyzeHand(lmList, category, score, curSettings.mirrorCamera);
          });
        }
      }

      // Process gesture recognition
      const frameOut = gestureEngineRef.current.processFrame(
        trackedHands,
        nowMs,
        curSettings,
        gestureControlEnabledRef.current,
        gesturePausedByPalmRef.current,
        window.innerWidth,
        window.innerHeight
      );

      if (frameOut.gesture !== 'idle') {
        unlockedRef.current[frameOut.gesture] = true;
      }

      // Open Palm pause/resume toggle
      if (frameOut.triggeredPalmToggle) {
        gesturePausedByPalmRef.current = !gesturePausedByPalmRef.current;
        soundFX.playToggle(!gesturePausedByPalmRef.current);
        pushEventBanner(
          gesturePausedByPalmRef.current
            ? 'Gesture Control Paused (Open Palm)'
            : 'Gesture Control Resumed (Open Palm)'
        );
        unlockedRef.current.open_palm = true;
      }

      // Swipe Left / Right page navigation
      if (frameOut.triggeredSwipe) {
        soundFX.playSwipe();
        pushEventBanner(
          frameOut.triggeredSwipe === 'left'
            ? 'Swipe Left · Previous Page'
            : 'Swipe Right · Next Page'
        );
        onSwipeRef.current(frameOut.triggeredSwipe);
      }

      // Peace Sign customizable shortcut
      if (frameOut.triggeredPeaceShortcut) {
        soundFX.playShortcut();
        unlockedRef.current.peace_sign = true;
        onPeaceShortcutRef.current();
      }

      // Two-Hand Zoom
      if (frameOut.zoomDelta !== 0) {
        zoomScaleRef.current = Math.min(
          Math.max(zoomScaleRef.current + frameOut.zoomDelta, 0.7),
          1.5
        );
        unlockedRef.current.two_hand_zoom = true;
      }

      // Two-Finger Scroll
      if (frameOut.scrollDeltaY !== 0) {
        airPointer.scrollAt(
          cursorPosRef.current.x,
          cursorPosRef.current.y,
          frameOut.scrollDeltaY
        );
        unlockedRef.current.two_finger_scroll = true;
      }

      // Update smoothed Air Cursor position
      if (
        gestureControlEnabledRef.current &&
        !gesturePausedByPalmRef.current &&
        frameOut.mappedCursorNorm
      ) {
        const targetX = frameOut.mappedCursorNorm.x * window.innerWidth;
        const targetY = frameOut.mappedCursorNorm.y * window.innerHeight;
        const smoothed = filterRef.current.filter(
          targetX,
          targetY,
          nowMs,
          curSettings.smoothing
        );

        cursorPosRef.current = { x: smoothed.x, y: smoothed.y };

        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${smoothed.x.toFixed(1)}px, ${smoothed.y.toFixed(1)}px, 0)`;
        }

        // Dispatch real DOM pointer & hover events
        airPointer.updateHover(smoothed.x, smoothed.y);

        if (frameOut.isPinching && !prevPinchDownRef.current) {
          airPointer.pointerDown(smoothed.x, smoothed.y);
          prevPinchDownRef.current = true;
        } else if (frameOut.isPinching && prevPinchDownRef.current) {
          airPointer.pointerMove(smoothed.x, smoothed.y);
        } else if (!frameOut.isPinching && prevPinchDownRef.current) {
          airPointer.pointerUp(smoothed.x, smoothed.y, frameOut.triggeredClick);
          if (frameOut.triggeredClick) {
            soundFX.playClick();
            pushEventBanner('Pinch Click');
            unlockedRef.current.pinch_click = true;
          }
          prevPinchDownRef.current = false;
        }

        if (frameOut.isDragging && !prevDraggingRef.current) {
          soundFX.playDragStart();
          prevDraggingRef.current = true;
        } else if (!frameOut.isDragging) {
          prevDraggingRef.current = false;
        }
      } else if (prevPinchDownRef.current) {
        airPointer.pointerUp(cursorPosRef.current.x, cursorPosRef.current.y, false);
        prevPinchDownRef.current = false;
        prevDraggingRef.current = false;
      }

      if (trackedHands.length === 0 || frameOut.gesture === 'closed_fist') {
        airPointer.clearHover();
      }

      // Draw 60fps Hand Skeleton Canvas
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (curSettings.showSkeleton) {
            renderHandSkeletonOverlay(ctx, canvas.width, canvas.height, {
              hands: trackedHands,
              activeGesture: frameOut.gesture,
              gestureProgress: frameOut.progress,
              calibration: curSettings.calibration,
              showCalibrationBounds: showCalibrationRef.current,
              isPinching: frameOut.isPinching,
              videoWidth: video.videoWidth,
              videoHeight: video.videoHeight,
            });
          } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
        }
      }

      // Sync React Telemetry UI at ~18Hz to keep React overhead minimal
      if (nowMs - lastUiSyncRef.current > 55) {
        lastUiSyncRef.current = nowMs;
        setTelemetry((prev) => ({
          ...prev,
          fps: fpsCounterRef.current.fps,
          gestureControlEnabled: gestureControlEnabledRef.current,
          gesturePausedByPalm: gesturePausedByPalmRef.current,
          hands: trackedHands,
          activeGesture: frameOut.gesture,
          gestureProgress: frameOut.progress,
          cursorX: Math.round(cursorPosRef.current.x),
          cursorY: Math.round(cursorPosRef.current.y),
          isPinching: frameOut.isPinching,
          isDragging: frameOut.isDragging,
          zoomScale: Number(zoomScaleRef.current.toFixed(2)),
          unlockedGestures: { ...unlockedRef.current },
        }));
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [pushEventBanner]);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setTelemetry((prev) => ({
        ...prev,
        cameraStatus: 'error',
        cameraError:
          'Camera API is unavailable in this browser context. Please open over HTTPS or localhost.',
      }));
      return;
    }

    setTelemetry((prev) => ({
      ...prev,
      cameraStatus: 'requesting',
      cameraError: null,
    }));

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      const track = stream.getVideoTracks()[0];
      const trackSettings = track?.getSettings();
      const resLabel =
        trackSettings?.width && trackSettings?.height
          ? `${trackSettings.width}×${trackSettings.height}`
          : 'Live Stream';

      setTelemetry((prev) => ({
        ...prev,
        cameraStatus: 'loading_model',
        cameraResolution: resLabel,
      }));

      await ensureLandmarker();

      setTelemetry((prev) => ({
        ...prev,
        cameraStatus: 'active',
        cameraError: null,
      }));

      soundFX.playToggle(true);
      startLoop();
    } catch (err) {
      let status: CameraStatus = 'error';
      let msg = 'Unable to access webcam. Check browser permissions and hardware connections.';

      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          status = 'permission_denied';
          msg =
            'Camera permission was denied. Allow webcam access in your browser site settings and click Retry.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          status = 'not_found';
          msg =
            'No webcam detected on this device. Connect a camera to enable air gesture tracking, or interact using mouse/touch.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          status = 'error';
          msg =
            'Your webcam is currently in use by another application. Close the other app and try again.';
        }
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      setTelemetry((prev) => ({
        ...prev,
        cameraStatus: status,
        cameraError: msg,
      }));
    }
  }, [ensureLandmarker, startLoop]);

  const setGestureControlEnabled = useCallback((enabled: boolean) => {
    gestureControlEnabledRef.current = enabled;
    if (enabled) {
      gesturePausedByPalmRef.current = false;
    } else if (prevPinchDownRef.current) {
      airPointer.pointerUp(cursorPosRef.current.x, cursorPosRef.current.y, false);
      prevPinchDownRef.current = false;
    }
    soundFX.playToggle(enabled);
    setTelemetry((prev) => ({
      ...prev,
      gestureControlEnabled: enabled,
      gesturePausedByPalm: gesturePausedByPalmRef.current,
    }));
  }, []);

  const setZoomScale = useCallback((nextScale: number) => {
    const clamped = Math.min(Math.max(nextScale, 0.7), 1.5);
    zoomScaleRef.current = clamped;
    setTelemetry((prev) => ({ ...prev, zoomScale: Number(clamped.toFixed(2)) }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [stopCamera]);

  return {
    videoRef,
    canvasRef,
    cursorRef,
    telemetry,
    startCamera,
    stopCamera,
    setGestureControlEnabled,
    setZoomScale,
    pushEventBanner,
  };
}
