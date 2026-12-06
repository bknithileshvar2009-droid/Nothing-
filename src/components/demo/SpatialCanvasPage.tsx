import { useEffect, useRef, useState } from 'react';
import { Crosshair, Minus, Plus, RotateCcw, Target } from 'lucide-react';
import { soundFX } from '../../utils/soundFx';

interface SpatialCanvasPageProps {
  zoomScale: number;
  onSetZoomScale: (scale: number) => void;
}

interface SpatialNode {
  id: string;
  label: string;
  metric: string;
  x: number;
  y: number;
}

const INITIAL_NODES: SpatialNode[] = [
  { id: 'n1', label: 'Webcam Stream', metric: 'getUserMedia()', x: 80, y: 70 },
  { id: 'n2', label: 'MediaPipe Landmarks', metric: '21-pt Inference', x: 340, y: 50 },
  { id: 'n3', label: 'One-Euro Filter', metric: 'Adaptive Smooth', x: 340, y: 230 },
  { id: 'n4', label: 'DOM Air Pointer', metric: 'PointerEvents', x: 610, y: 140 },
];

const EDGES: ReadonlyArray<[string, string]> = [
  ['n1', 'n2'],
  ['n2', 'n3'],
  ['n2', 'n4'],
  ['n3', 'n4'],
];

export function SpatialCanvasPage({
  zoomScale,
  onSetZoomScale,
}: SpatialCanvasPageProps) {
  const [nodes, setNodes] = useState<SpatialNode[]>(INITIAL_NODES);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragStartRef = useRef({ ptrX: 0, ptrY: 0, nodeX: 0, nodeY: 0 });

  // Precision Air Target Drill state
  const [drillActive, setDrillActive] = useState(false);
  const [targetPos, setTargetPos] = useState({ x: 52, y: 55 }); // percentages
  const [hits, setHits] = useState(0);
  const [lastReactionMs, setLastReactionMs] = useState<number | null>(null);
  const spawnTimeRef = useRef<number>(performance.now());

  useEffect(() => {
    if (!draggingId) return;
    const handleMove = (e: PointerEvent) => {
      const dx = (e.clientX - dragStartRef.current.ptrX) / zoomScale;
      const dy = (e.clientY - dragStartRef.current.ptrY) / zoomScale;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === draggingId
            ? {
                ...n,
                x: Math.max(12, dragStartRef.current.nodeX + dx),
                y: Math.max(12, dragStartRef.current.nodeY + dy),
              }
            : n
        )
      );
    };
    const handleUp = () => setDraggingId(null);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draggingId, zoomScale]);

  const spawnTarget = () => {
    setTargetPos({
      x: 18 + Math.random() * 64,
      y: 22 + Math.random() * 58,
    });
    spawnTimeRef.current = performance.now();
  };

  const handleHitTarget = () => {
    const reaction = Math.round(performance.now() - spawnTimeRef.current);
    setLastReactionMs(reaction);
    setHits((h) => h + 1);
    soundFX.playClick();
    spawnTarget();
  };

  return (
    <div className="h-full flex flex-col p-4 md:p-6 gap-4">
      {/* Header & Zoom Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            Spatial Node Canvas & Target Drill
          </h1>
          <p className="text-xs text-slate-400">
            Drag connected pipeline nodes with Hold Pinch, or use Two-Hand Zoom to scale the canvas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg hud-glass">
            <button
              type="button"
              onClick={() => onSetZoomScale(zoomScale - 0.1)}
              aria-label="Zoom Out"
              className="p-1.5 rounded text-slate-300 hover:text-cyan-200 hover:bg-slate-800 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono-tabular text-cyan-200 min-w-[52px] text-center">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onSetZoomScale(zoomScale + 0.1)}
              aria-label="Zoom In"
              className="p-1.5 rounded text-slate-300 hover:text-cyan-200 hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setNodes(INITIAL_NODES);
              onSetZoomScale(1);
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md hud-glass text-slate-200 hover:border-cyan-400/50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Reset Canvas</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !drillActive;
              setDrillActive(next);
              if (next) {
                setHits(0);
                setLastReactionMs(null);
                spawnTarget();
              }
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              drillActive
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>{drillActive ? 'Stop Target Drill' : 'Start Target Drill'}</span>
          </button>
        </div>
      </div>

      {/* Main Spatial Viewport */}
      <div className="relative flex-1 rounded-xl hud-glass overflow-hidden">
        {drillActive ? (
          <div className="relative w-full h-full">
            <div className="absolute top-3 left-4 flex items-center gap-4 text-xs font-mono-tabular text-cyan-200">
              <span>Hits: {hits}</span>
              <span>·</span>
              <span>
                Last Reaction: {lastReactionMs !== null ? `${lastReactionMs} ms` : '—'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleHitTarget}
              style={{
                left: `${targetPos.x}%`,
                top: `${targetPos.y}%`,
              }}
              aria-label="Pinch Target"
              className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border-2 border-cyan-300 bg-cyan-500/20 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.55)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Crosshair className="w-7 h-7 text-cyan-200" />
            </button>
          </div>
        ) : (
          <div className="relative w-full h-full overflow-auto hud-scroll">
            <div className="relative min-w-[820px] min-h-[380px] h-full">
              {/* SVG Connection Wires */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {EDGES.map(([aId, bId]) => {
                  const a = nodes.find((n) => n.id === aId);
                  const b = nodes.find((n) => n.id === bId);
                  if (!a || !b) return null;
                  const x1 = a.x + 170;
                  const y1 = a.y + 36;
                  const x2 = b.x;
                  const y2 = b.y + 36;
                  const cx = (x1 + x2) * 0.5;
                  return (
                    <path
                      key={`${aId}-${bId}`}
                      d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke="rgba(34, 211, 238, 0.48)"
                      strokeWidth="2"
                    />
                  );
                })}
              </svg>

              {/* Draggable Nodes */}
              {nodes.map((node) => (
                <div
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  data-air-interactive="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragStartRef.current = {
                      ptrX: e.clientX,
                      ptrY: e.clientY,
                      nodeX: node.x,
                      nodeY: node.y,
                    };
                    setDraggingId(node.id);
                  }}
                  style={{
                    transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
                  }}
                  className={`absolute top-0 left-0 w-[170px] p-3 rounded-lg hud-glass cursor-grab active:cursor-grabbing select-none ${
                    draggingId === node.id
                      ? 'border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                      : 'hover:border-cyan-400/60'
                  }`}
                >
                  <div className="font-display text-xs font-semibold text-cyan-200">
                    {node.label}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                    {node.metric}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
