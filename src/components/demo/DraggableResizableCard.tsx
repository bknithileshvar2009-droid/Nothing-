import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GripHorizontal, Maximize2 } from 'lucide-react';

interface DraggableResizableCardProps {
  title: string;
  subtitle?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  zoomScale?: number;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onResize: (w: number, h: number) => void;
  children: ReactNode;
}

export function DraggableResizableCard({
  title,
  subtitle,
  x,
  y,
  width,
  height,
  zIndex,
  zoomScale = 1,
  onFocus,
  onMove,
  onResize,
  children,
}: DraggableResizableCardProps) {
  const [mode, setMode] = useState<'idle' | 'drag' | 'resize'>('idle');
  const startRef = useRef({ ptrX: 0, ptrY: 0, x: 0, y: 0, w: 0, h: 0 });

  useEffect(() => {
    if (mode === 'idle') return;

    const handleMove = (e: PointerEvent) => {
      const dx = (e.clientX - startRef.current.ptrX) / zoomScale;
      const dy = (e.clientY - startRef.current.ptrY) / zoomScale;

      if (mode === 'drag') {
        onMove(
          Math.max(0, startRef.current.x + dx),
          Math.max(0, startRef.current.y + dy)
        );
      } else if (mode === 'resize') {
        onResize(
          Math.min(Math.max(240, startRef.current.w + dx), 680),
          Math.min(Math.max(190, startRef.current.h + dy), 560)
        );
      }
    };

    const handleUp = () => {
      setMode('idle');
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [mode, zoomScale, onMove, onResize]);

  return (
    <div
      onPointerDown={onFocus}
      style={{
        transform: `translate3d(${x}px, ${y}px, 0)`,
        width,
        height,
        zIndex,
      }}
      className={`absolute top-0 left-0 hud-glass rounded-xl flex flex-col overflow-hidden transition-shadow ${
        mode !== 'idle' ? 'border-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.28)]' : ''
      }`}
    >
      {/* Draggable Titlebar */}
      <div
        role="button"
        tabIndex={0}
        data-air-interactive="true"
        aria-label={`Drag ${title}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          onFocus();
          startRef.current = {
            ptrX: e.clientX,
            ptrY: e.clientY,
            x,
            y,
            w: width,
            h: height,
          };
          setMode('drag');
        }}
        className="flex items-center justify-between px-3.5 py-2.5 border-b border-cyan-500/20 bg-slate-900/55 cursor-grab active:cursor-grabbing select-none shrink-0"
      >
        <div className="min-w-0">
          <div className="font-display text-xs font-semibold text-cyan-200 truncate">
            {title}
          </div>
          {subtitle && (
            <div className="text-[10px] font-mono-tabular text-slate-400 truncate">
              {subtitle}
            </div>
          )}
        </div>
        <GripHorizontal className="w-4 h-4 text-cyan-400/70 shrink-0" />
      </div>

      {/* Card Body */}
      <div className="flex-1 overflow-y-auto hud-scroll p-3.5">{children}</div>

      {/* Bottom-Right Resize Grip */}
      <div
        role="button"
        tabIndex={0}
        data-air-interactive="true"
        aria-label={`Resize ${title}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          onFocus();
          startRef.current = {
            ptrX: e.clientX,
            ptrY: e.clientY,
            x,
            y,
            w: width,
            h: height,
          };
          setMode('resize');
        }}
        className="absolute bottom-0 right-0 w-7 h-7 flex items-end justify-end p-1.5 cursor-nwse-resize text-cyan-400/75 hover:text-cyan-200"
      >
        <Maximize2 className="w-3.5 h-3.5 rotate-90" />
      </div>
    </div>
  );
}
