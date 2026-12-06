import type { CalibrationBounds, GestureType, TrackedHand } from '../types/gesture';

const HAND_CONNECTIONS: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [0, 13], [13, 14], [14, 15], [15, 16],// Ring
  [0, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [5, 9], [9, 13], [13, 17],            // Palm arch
];

export interface SkeletonRenderOptions {
  hands: TrackedHand[];
  activeGesture: GestureType;
  gestureProgress: number;
  calibration: CalibrationBounds;
  showCalibrationBounds: boolean;
  isPinching: boolean;
  videoWidth: number;
  videoHeight: number;
}

function projectToCoverViewport(
  normX: number,
  normY: number,
  viewW: number,
  viewH: number,
  videoW: number,
  videoH: number
): { x: number; y: number } {
  if (!videoW || !videoH) {
    return { x: normX * viewW, y: normY * viewH };
  }
  const scale = Math.max(viewW / videoW, viewH / videoH);
  const drawnW = videoW * scale;
  const drawnH = videoH * scale;
  const offsetX = (viewW - drawnW) * 0.5;
  const offsetY = (viewH - drawnH) * 0.5;
  return {
    x: normX * drawnW + offsetX,
    y: normY * drawnH + offsetY,
  };
}

/**
 * Renders live MediaPipe hand skeletons, joint rings, fingertip indicators,
 * pinch tension lines, and two-hand zoom bridges at 60fps.
 */
export function renderHandSkeletonOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: SkeletonRenderOptions
): void {
  ctx.clearRect(0, 0, width, height);

  // Draw active calibration zone frame when calibrating or hovering
  if (options.showCalibrationBounds) {
    const { minX, maxX, minY, maxY } = options.calibration;
    const rx = minX * width;
    const ry = minY * height;
    const rw = (maxX - minX) * width;
    const rh = (maxY - minY) * height;

    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.setLineDash([]);

    // Corner brackets
    const b = 18;
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.5;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(rx, ry + b);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx + b, ry);
    // Top-right
    ctx.moveTo(rx + rw - b, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.lineTo(rx + rw, ry + b);
    // Bottom-right
    ctx.moveTo(rx + rw, ry + rh - b);
    ctx.lineTo(rx + rw, ry + rh);
    ctx.lineTo(rx + rw - b, ry + rh);
    // Bottom-left
    ctx.moveTo(rx + b, ry + rh);
    ctx.lineTo(rx, ry + rh);
    ctx.lineTo(rx, ry + rh - b);
    ctx.stroke();
    ctx.restore();
  }

  const { hands, activeGesture, gestureProgress, isPinching, videoWidth, videoHeight } = options;
  if (hands.length === 0) return;

  const proj = (nx: number, ny: number) =>
    projectToCoverViewport(nx, ny, width, height, videoWidth, videoHeight);

  // Two-hand zoom tether line
  if (hands.length >= 2 && activeGesture === 'two_hand_zoom') {
    const p1 = proj(hands[0].landmarks[9].x, hands[0].landmarks[9].y);
    const p2 = proj(hands[1].landmarks[9].x, hands[1].landmarks[9].y);
    const x1 = p1.x;
    const y1 = p1.y;
    const x2 = p2.x;
    const y2 = p2.y;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    ctx.fillStyle = 'rgba(6, 11, 20, 0.85)';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (const hand of hands) {
    const isRight = hand.handedness === 'Right';
    const primaryHex = isRight ? '#22D3EE' : '#3B82F6';
    const glowColor = isRight ? 'rgba(34, 211, 238, 0.55)' : 'rgba(59, 130, 246, 0.55)';
    const lineColor = isRight ? 'rgba(34, 211, 238, 0.65)' : 'rgba(96, 165, 250, 0.65)';
    const projected = hand.landmarks.map((lm) => proj(lm.x, lm.y));

    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;

    // 1. Bone connections
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [aIdx, bIdx] of HAND_CONNECTIONS) {
      const a = projected[aIdx];
      const b = projected[bIdx];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    // 2. Thumb-Index pinch link line
    const thumbTip = projected[4];
    const indexTip = projected[8];
    const tx = thumbTip.x;
    const ty = thumbTip.y;
    const ix = indexTip.x;
    const iy = indexTip.y;

    if (hand.pinchRatio < 0.72) {
      ctx.strokeStyle = isPinching ? '#F59E0B' : 'rgba(34, 211, 238, 0.5)';
      ctx.lineWidth = isPinching ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(ix, iy);
      ctx.stroke();
    }

    // 3. Landmark joint nodes
    for (let i = 0; i < projected.length; i++) {
      const pt = projected[i];
      const isFingertip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isFingertip ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = i === 8 ? '#FFFFFF' : isFingertip ? primaryHex : '#0B1220';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = primaryHex;
      ctx.stroke();
    }

    // 4. Dedicated visual halo around Index Fingertip (landmark 8)
    ctx.beginPath();
    ctx.arc(ix, iy, isPinching ? 11 : 15, 0, Math.PI * 2);
    ctx.strokeStyle = isPinching ? '#F59E0B' : primaryHex;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 5. Hold-gesture circular progress arc (Open Palm / Peace Sign)
    if (gestureProgress > 0 && (activeGesture === 'open_palm' || activeGesture === 'peace_sign')) {
      const palm = projected[9];
      ctx.beginPath();
      ctx.arc(
        palm.x,
        palm.y,
        34,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * gestureProgress
      );
      ctx.strokeStyle = activeGesture === 'open_palm' ? '#10B981' : '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // 6. Clean Hand Label Tag near Wrist
    const wrist = projected[0];
    const wx = Math.min(Math.max(wrist.x, 60), width - 90);
    const wy = Math.min(wrist.y + 26, height - 16);
    const label = `${hand.handedness.toUpperCase()} · ${Math.round(hand.confidence * 100)}%`;

    ctx.shadowBlur = 0;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const textWidth = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(4, 7, 13, 0.82)';
    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(wx - textWidth / 2 - 8, wy - 10, textWidth + 16, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, wx, wy);

    ctx.restore();
  }
}
