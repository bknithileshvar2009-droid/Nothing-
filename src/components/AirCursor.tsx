import type { RefObject } from 'react';
import { GESTURE_LABELS, type GestureType } from '../types/gesture';

interface AirCursorProps {
  cursorRef: RefObject<HTMLDivElement | null>;
  visible: boolean;
  activeGesture: GestureType;
  isPinching: boolean;
  isDragging: boolean;
  pausedByPalm: boolean;
  gestureProgress: number;
  zoomScale: number;
}

export function AirCursor({
  cursorRef,
  visible,
  activeGesture,
  isPinching,
  isDragging,
  pausedByPalm,
  gestureProgress,
  zoomScale,
}: AirCursorProps) {
  const isFist = activeGesture === 'closed_fist';
  const isScrolling = activeGesture === 'two_finger_scroll';
  const isZooming = activeGesture === 'two_hand_zoom';

  const ringColor = pausedByPalm
    ? 'border-amber-400/70 shadow-[0_0_16px_rgba(245,158,11,0.45)]'
    : isDragging
      ? 'border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.75)] scale-90'
      : isPinching
        ? 'border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.9)] scale-75'
        : isFist
          ? 'border-rose-400/80 shadow-[0_0_16px_rgba(244,63,94,0.5)]'
          : 'border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.65)]';

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`fixed top-0 left-0 z-50 pointer-events-none transition-opacity duration-150 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{
        transform: `translate3d(${Math.round(window.innerWidth * 0.5)}px, ${Math.round(
          window.innerHeight * 0.5
        )}px, 0)`,
      }}
    >
      <div className="-translate-x-1/2 -translate-y-1/2 relative flex items-center justify-center">
        {/* Outer precision reticle */}
        <div
          className={`w-9 h-9 rounded-full border-2 transition-transform duration-100 flex items-center justify-center ${ringColor}`}
        >
          {/* Inner core dot */}
          <div
            className={`w-2 h-2 rounded-full transition-colors ${
              isDragging || isPinching
                ? 'bg-amber-300'
                : isFist
                  ? 'bg-rose-400'
                  : 'bg-cyan-300'
            }`}
          />
        </div>

        {/* Crosshair ticks */}
        <span className="absolute -top-2 w-0.5 h-2 bg-cyan-400/80" />
        <span className="absolute -bottom-2 w-0.5 h-2 bg-cyan-400/80" />
        <span className="absolute -left-2 h-0.5 w-2 bg-cyan-400/80" />
        <span className="absolute -right-2 h-0.5 w-2 bg-cyan-400/80" />

        {/* Contextual micro-status beside cursor */}
        {(isDragging || isScrolling || isFist || isZooming || pausedByPalm || gestureProgress > 0.1) && (
          <div className="absolute left-7 top-1/2 -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#050A14]/90 border border-cyan-500/35 text-[10px] font-mono-tabular text-cyan-200 shadow-lg">
            {pausedByPalm
              ? 'PAUSED · HOLD PALM TO RESUME'
              : isZooming
                ? `ZOOM ${Math.round(zoomScale * 100)}%`
                : isDragging
                  ? 'DRAG LOCK'
                  : isScrolling
                    ? 'SCROLL ↕'
                    : isFist
                      ? 'CURSOR HOLD'
                      : GESTURE_LABELS[activeGesture]}
          </div>
        )}
      </div>
    </div>
  );
}
