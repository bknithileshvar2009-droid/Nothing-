import type {
  GestureSettings,
  GestureType,
  HandednessLabel,
  LandmarkPoint,
  TrackedHand,
} from '../types/gesture';

function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Analyzes raw MediaPipe landmarks for a single hand and computes scale-invariant finger states.
 */
export function analyzeHand(
  rawLandmarks: LandmarkPoint[],
  rawHandedness: string,
  confidence: number,
  mirrorCamera: boolean
): TrackedHand {
  const landmarks = rawLandmarks.map((pt) => ({
    x: mirrorCamera ? 1 - pt.x : pt.x,
    y: pt.y,
    z: pt.z,
  }));

  // Flip MediaPipe handedness label when mirrored for front-facing webcam
  let handedness: HandednessLabel = rawHandedness === 'Left' ? 'Left' : 'Right';
  if (mirrorCamera) {
    handedness = handedness === 'Left' ? 'Right' : 'Left';
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const handScale = Math.max(dist2D(wrist, middleMcp), 0.04);

  const isFingerExtended = (mcpIdx: number, pipIdx: number, tipIdx: number): boolean => {
    const tipToWrist = dist2D(landmarks[tipIdx], wrist);
    const pipToWrist = dist2D(landmarks[pipIdx], wrist);
    const tipToMcp = dist2D(landmarks[tipIdx], landmarks[mcpIdx]);
    return tipToWrist > pipToWrist * 1.1 && tipToMcp > handScale * 0.42;
  };

  // Thumb extension measured against pinky knuckle and index knuckle
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const pinkyMcp = landmarks[17];
  const indexMcp = landmarks[5];
  const thumbExtended =
    dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.07 &&
    dist2D(thumbTip, indexMcp) > handScale * 0.44;

  const indexExtended = isFingerExtended(5, 6, 8);
  const middleExtended = isFingerExtended(9, 10, 12);
  const ringExtended = isFingerExtended(13, 14, 16);
  const pinkyExtended = isFingerExtended(17, 18, 20);

  const pinchRatio = dist2D(landmarks[4], landmarks[8]) / handScale;
  const twoFingerSpreadRatio = dist2D(landmarks[8], landmarks[12]) / handScale;

  return {
    handedness,
    confidence,
    landmarks,
    fingerStates: {
      thumb: thumbExtended,
      index: indexExtended,
      middle: middleExtended,
      ring: ringExtended,
      pinky: pinkyExtended,
    },
    pinchRatio,
    twoFingerSpreadRatio,
    handScale,
  };
}

export interface GestureFrameOutput {
  gesture: GestureType;
  progress: number; // 0..1 hold indicator
  primaryHand: TrackedHand | null;
  mappedCursorNorm: { x: number; y: number } | null;
  scrollDeltaY: number;
  zoomDelta: number;
  triggeredClick: boolean;
  triggeredSwipe: 'left' | 'right' | null;
  triggeredPalmToggle: boolean;
  triggeredPeaceShortcut: boolean;
  isPinching: boolean;
  isDragging: boolean;
}

interface SwipeSample {
  x: number;
  t: number;
}

/**
 * Stateful real-time gesture recognition engine with hysteresis, swipe velocity detection,
 * hold-progress timers, and two-hand zoom tracking.
 */
export class GestureEngine {
  private isPinching = false;
  private isDragging = false;
  private pinchStartTime = 0;
  private pinchStartCursor = { x: 0, y: 0 };

  private palmHoldStart: number | null = null;
  private lastPalmToggleTime = 0;

  private peaceHoldStart: number | null = null;
  private lastPeaceTriggerTime = 0;

  private lastScrollY: number | null = null;
  private lastTwoHandDist: number | null = null;

  private swipeHistory: SwipeSample[] = [];
  private lastSwipeTime = 0;

  private lastCursorNorm = { x: 0.5, y: 0.5 };

  public reset(): void {
    this.isPinching = false;
    this.isDragging = false;
    this.palmHoldStart = null;
    this.peaceHoldStart = null;
    this.lastScrollY = null;
    this.lastTwoHandDist = null;
    this.swipeHistory = [];
  }

  public processFrame(
    hands: TrackedHand[],
    nowMs: number,
    settings: GestureSettings,
    gestureControlEnabled: boolean,
    gesturePausedByPalm: boolean,
    viewportWidth: number,
    viewportHeight: number
  ): GestureFrameOutput {
    const out: GestureFrameOutput = {
      gesture: 'idle',
      progress: 0,
      primaryHand: null,
      mappedCursorNorm: null,
      scrollDeltaY: 0,
      zoomDelta: 0,
      triggeredClick: false,
      triggeredSwipe: null,
      triggeredPalmToggle: false,
      triggeredPeaceShortcut: false,
      isPinching: false,
      isDragging: false,
    };

    if (hands.length === 0) {
      this.isPinching = false;
      this.isDragging = false;
      this.palmHoldStart = null;
      this.peaceHoldStart = null;
      this.lastScrollY = null;
      this.lastTwoHandDist = null;
      this.swipeHistory = [];
      return out;
    }

    // Prefer Right hand as primary cursor hand when two hands are present
    const primary =
      hands.find((h) => h.handedness === 'Right') ?? hands[0];
    out.primaryHand = primary;

    const fs = primary.fingerStates;
    const isAllOpenPalm = fs.thumb && fs.index && fs.middle && fs.ring && fs.pinky;
    const isClosedFist = !fs.index && !fs.middle && !fs.ring && !fs.pinky;

    // 1. Open Palm Hold -> Toggle Pause/Resume (works even while paused!)
    if (hands.length === 1 && isAllOpenPalm && primary.pinchRatio > settings.pinchThreshold + 0.15) {
      if (nowMs - this.lastPalmToggleTime > 1400) {
        if (this.palmHoldStart === null) {
          this.palmHoldStart = nowMs;
        }
        const elapsed = nowMs - this.palmHoldStart;
        const holdDuration = 720;
        out.gesture = 'open_palm';
        out.progress = Math.min(elapsed / holdDuration, 1);

        if (elapsed >= holdDuration) {
          out.triggeredPalmToggle = true;
          this.lastPalmToggleTime = nowMs;
          this.palmHoldStart = null;
          out.progress = 1;
        }
      } else {
        out.gesture = 'open_palm';
      }
    } else {
      this.palmHoldStart = null;
    }

    // If gesture control is disabled or paused by palm, stop processing control gestures
    if (!gestureControlEnabled || gesturePausedByPalm) {
      this.isPinching = false;
      this.isDragging = false;
      this.lastTwoHandDist = null;
      this.lastScrollY = null;
      return out;
    }

    // 2. Two-Hand Zoom Gesture (when 2 hands visible and neither is a closed fist)
    if (hands.length >= 2) {
      const h1 = hands[0];
      const h2 = hands[1];
      const h1Fist =
        !h1.fingerStates.index &&
        !h1.fingerStates.middle &&
        !h1.fingerStates.ring &&
        !h1.fingerStates.pinky;
      const h2Fist =
        !h2.fingerStates.index &&
        !h2.fingerStates.middle &&
        !h2.fingerStates.ring &&
        !h2.fingerStates.pinky;

      if (!h1Fist && !h2Fist) {
        const dist = dist2D(h1.landmarks[9], h2.landmarks[9]);
        if (this.lastTwoHandDist !== null) {
          const delta = dist - this.lastTwoHandDist;
          if (Math.abs(delta) > 0.0025) {
            out.zoomDelta = delta * 1.45;
          }
        }
        this.lastTwoHandDist = dist;
        out.gesture = 'two_hand_zoom';
        this.isPinching = false;
        this.isDragging = false;
        this.lastScrollY = null;
        this.peaceHoldStart = null;
        return out;
      }
    }
    this.lastTwoHandDist = null;

    // 3. Closed Fist -> Stop / Hold Cursor Movement
    if (isClosedFist) {
      out.gesture = 'closed_fist';
      this.isPinching = false;
      this.isDragging = false;
      this.lastScrollY = null;
      this.peaceHoldStart = null;
      this.swipeHistory = [];
      return out;
    }

    // 4. Swipe Left / Right detection (using palm center X velocity)
    if (!this.isPinching && (fs.index || fs.middle)) {
      const palmX = primary.landmarks[9].x;
      this.swipeHistory.push({ x: palmX, t: nowMs });
      // Keep last 260ms
      this.swipeHistory = this.swipeHistory.filter((s) => nowMs - s.t <= 260);

      if (this.swipeHistory.length >= 4 && nowMs - this.lastSwipeTime > 950) {
        const oldest = this.swipeHistory[0];
        const dx = palmX - oldest.x;
        const dt = nowMs - oldest.t;
        if (dt >= 80 && Math.abs(dx) > 0.21) {
          out.triggeredSwipe = dx > 0 ? 'right' : 'left';
          out.gesture = dx > 0 ? 'swipe_right' : 'swipe_left';
          this.lastSwipeTime = nowMs;
          this.swipeHistory = [];
          this.lastScrollY = null;
          this.peaceHoldStart = null;
          return out;
        }
      }
    } else {
      this.swipeHistory = [];
    }

    // 5. Two-Finger Scroll vs Peace Sign (Index + Middle extended, Ring + Pinky curled)
    const isTwoFingerPose =
      fs.index && fs.middle && !fs.ring && !fs.pinky && !this.isPinching;

    if (isTwoFingerPose) {
      if (primary.twoFingerSpreadRatio > 0.42) {
        // V-shape Peace Sign -> Customizable Shortcut
        this.lastScrollY = null;
        if (nowMs - this.lastPeaceTriggerTime > 1200) {
          if (this.peaceHoldStart === null) {
            this.peaceHoldStart = nowMs;
          }
          const elapsed = nowMs - this.peaceHoldStart;
          const holdMs = 460;
          out.gesture = 'peace_sign';
          out.progress = Math.min(elapsed / holdMs, 1);
          if (elapsed >= holdMs) {
            out.triggeredPeaceShortcut = true;
            this.lastPeaceTriggerTime = nowMs;
            this.peaceHoldStart = null;
          }
        } else {
          out.gesture = 'peace_sign';
        }
        return out;
      } else {
        // Index + Middle held together -> Smooth Vertical Scroll
        this.peaceHoldStart = null;
        const midY = (primary.landmarks[8].y + primary.landmarks[12].y) * 0.5;
        if (this.lastScrollY !== null) {
          const dy = midY - this.lastScrollY;
          if (Math.abs(dy) > 0.002) {
            // Moving fingers up scrolls content down (or natural drag-scroll direction)
            out.scrollDeltaY = dy * 1450;
          }
        }
        this.lastScrollY = midY;
        out.gesture = 'two_finger_scroll';
        return out;
      }
    } else {
      this.lastScrollY = null;
      this.peaceHoldStart = null;
    }

    // 6. Map Index Fingertip (landmark 8) through Calibration + Sensitivity
    const tip = primary.landmarks[8];
    const cal = settings.calibration;
    const spanX = Math.max(cal.maxX - cal.minX, 0.15);
    const spanY = Math.max(cal.maxY - cal.minY, 0.15);

    const normX = (tip.x - cal.minX) / spanX;
    const normY = (tip.y - cal.minY) / spanY;

    // Apply sensitivity around center (0.5, 0.5)
    const sens = settings.sensitivity;
    const mappedX = Math.min(Math.max(0.5 + (normX - 0.5) * sens, 0.005), 0.995);
    const mappedY = Math.min(Math.max(0.5 + (normY - 0.5) * sens, 0.005), 0.995);

    out.mappedCursorNorm = { x: mappedX, y: mappedY };
    this.lastCursorNorm = { x: mappedX, y: mappedY };

    // 7. Pinch Click & Hold Pinch Drag (Hysteresis)
    const enterThresh = settings.pinchThreshold;
    const exitThresh = enterThresh + 0.11;

    if (!this.isPinching && primary.pinchRatio <= enterThresh) {
      this.isPinching = true;
      this.isDragging = false;
      this.pinchStartTime = nowMs;
      this.pinchStartCursor = {
        x: mappedX * viewportWidth,
        y: mappedY * viewportHeight,
      };
    } else if (this.isPinching && primary.pinchRatio >= exitThresh) {
      const pinchDuration = nowMs - this.pinchStartTime;
      const movedPx = Math.hypot(
        mappedX * viewportWidth - this.pinchStartCursor.x,
        mappedY * viewportHeight - this.pinchStartCursor.y
      );

      if (!this.isDragging && pinchDuration < 420 && movedPx < 24) {
        out.triggeredClick = true;
        out.gesture = 'pinch_click';
      }
      this.isPinching = false;
      this.isDragging = false;
    } else if (this.isPinching) {
      const pinchDuration = nowMs - this.pinchStartTime;
      const movedPx = Math.hypot(
        mappedX * viewportWidth - this.pinchStartCursor.x,
        mappedY * viewportHeight - this.pinchStartCursor.y
      );
      if (pinchDuration > 250 || movedPx > 14) {
        this.isDragging = true;
      }
    }

    out.isPinching = this.isPinching;
    out.isDragging = this.isDragging;

    if (out.gesture === 'idle') {
      if (this.isDragging) {
        out.gesture = 'pinch_drag';
      } else if (this.isPinching) {
        out.gesture = 'pinch_click';
      } else if (fs.index) {
        out.gesture = 'cursor_move';
      }
    }

    return out;
  }

  public getLastCursorNorm(): { x: number; y: number } {
    return this.lastCursorNorm;
  }
}
