import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  GESTURE_LABELS,
  type DemoPageId,
  type GestureType,
  type LiveTelemetry,
} from '../../types/gesture';
import { DraggableResizableCard } from './DraggableResizableCard';
import { soundFX } from '../../utils/soundFx';

interface WorkspacePageProps {
  telemetry: LiveTelemetry;
  quickMenuOpen: boolean;
  onToggleQuickMenu: () => void;
  beaconActive: boolean;
  onTriggerBeacon: () => void;
  onNavigatePage: (page: DemoPageId) => void;
}

interface CardWindowState {
  id: 'actions' | 'checklist' | 'notes';
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
}

const DEFAULT_CARDS: CardWindowState[] = [
  { id: 'actions', x: 16, y: 16, width: 320, height: 340, z: 3 },
  { id: 'checklist', x: 356, y: 16, width: 335, height: 380, z: 2 },
  { id: 'notes', x: 712, y: 16, width: 295, height: 300, z: 1 },
];

const CHECKLIST_GESTURES: GestureType[] = [
  'cursor_move',
  'pinch_click',
  'pinch_drag',
  'two_finger_scroll',
  'closed_fist',
  'open_palm',
  'two_hand_zoom',
  'swipe_right',
  'peace_sign',
];

export function WorkspacePage({
  telemetry,
  quickMenuOpen,
  onToggleQuickMenu,
  beaconActive,
  onTriggerBeacon,
  onNavigatePage,
}: WorkspacePageProps) {
  const [cards, setCards] = useState<CardWindowState[]>(DEFAULT_CARDS);
  const [topZ, setTopZ] = useState(4);
  const [pinchCount, setPinchCount] = useState(0);
  const [notes, setNotes] = useState<string[]>([
    'Pinch header bar & hold to drag cards',
    'Grab bottom-right handle to resize window',
    'Spread two hands apart to zoom stage',
  ]);

  const bringToFront = (id: CardWindowState['id']) => {
    setTopZ((prev) => {
      const next = prev + 1;
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, z: next } : c)));
      return next;
    });
  };

  const updateCard = (
    id: CardWindowState['id'],
    patch: Partial<Pick<CardWindowState, 'x' | 'y' | 'width' | 'height'>>
  ) => {
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const addNote = () => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setNotes((prev) => [`Air Note captured · ${timestamp}`, ...prev]);
  };

  const actionsCard = cards.find((c) => c.id === 'actions')!;
  const checklistCard = cards.find((c) => c.id === 'checklist')!;
  const notesCard = cards.find((c) => c.id === 'notes')!;

  return (
    <div className="relative w-full h-full min-h-[560px]">
      {/* Visual Beacon Pulse Feedback */}
      {beaconActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center"
        >
          <div className="w-72 h-72 rounded-full border-2 border-cyan-400/70 animate-ping" />
        </div>
      )}

      {/* Desktop Toolbar Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3 pb-2">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            Interactive Air Desktop
          </h1>
          <p className="text-xs text-slate-400">
            Test pinching buttons, opening menus, dragging windows, and resizing panels in mid-air.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCards(DEFAULT_CARDS)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md hud-glass text-slate-200 hover:border-cyan-400/60 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Reset Layout</span>
          </button>
        </div>
      </div>

      {/* Floating Window Canvas */}
      <div className="relative w-full h-[calc(100%-68px)] overflow-auto hud-scroll">
        <div className="relative min-w-[1040px] min-h-[460px] h-full">
          {/* Card 1: Interactive Buttons & Dropdown Menu */}
          <DraggableResizableCard
            title="Touchless Actions & Menu"
            subtitle={`${actionsCard.width}×${actionsCard.height} px`}
            x={actionsCard.x}
            y={actionsCard.y}
            width={actionsCard.width}
            height={actionsCard.height}
            zIndex={actionsCard.z}
            zoomScale={telemetry.zoomScale}
            onFocus={() => bringToFront('actions')}
            onMove={(x, y) => updateCard('actions', { x, y })}
            onResize={(width, height) => updateCard('actions', { width, height })}
          >
            <div className="space-y-3">
              {/* Click Test Counter */}
              <div className="p-3 rounded-lg bg-slate-950/65 border border-cyan-500/20 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-300 font-medium">Pinch Click Test</div>
                  <div className="text-[11px] font-mono-tabular text-cyan-300">
                    {pinchCount} activations
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPinchCount((c) => c + 1);
                    soundFX.playClick();
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
                >
                  Trigger Click
                </button>
              </div>

              {/* Open / Close Menu Test */}
              <div className="relative">
                <button
                  type="button"
                  onClick={onToggleQuickMenu}
                  aria-expanded={quickMenuOpen}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold rounded-md bg-slate-900/80 border border-cyan-500/35 text-cyan-100 hover:border-cyan-400 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{quickMenuOpen ? 'Close Quick Menu' : 'Open Quick Menu'}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${quickMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {quickMenuOpen && (
                  <div className="mt-2 p-1.5 rounded-lg bg-slate-950/95 border border-cyan-400/45 space-y-1 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerBeacon();
                        onToggleQuickMenu();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left rounded text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Pulse Visual Beacon</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addNote();
                        onToggleQuickMenu();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left rounded text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Append Air Note</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playShortcut();
                        onToggleQuickMenu();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left rounded text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Test Audio Synth Chord</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigatePage('spatial');
                        onToggleQuickMenu();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left rounded text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Jump to Spatial Canvas</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </DraggableResizableCard>

          {/* Card 2: Live Gesture Verification Matrix */}
          <DraggableResizableCard
            title="Live Gesture Verification"
            subtitle="Updates as gestures are detected"
            x={checklistCard.x}
            y={checklistCard.y}
            width={checklistCard.width}
            height={checklistCard.height}
            zIndex={checklistCard.z}
            zoomScale={telemetry.zoomScale}
            onFocus={() => bringToFront('checklist')}
            onMove={(x, y) => updateCard('checklist', { x, y })}
            onResize={(width, height) => updateCard('checklist', { width, height })}
          >
            <ul className="space-y-2">
              {CHECKLIST_GESTURES.map((g) => {
                const done = telemetry.unlockedGestures[g];
                const current = telemetry.activeGesture === g;
                return (
                  <li
                    key={g}
                    className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition-colors ${
                      current
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : done
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                          : 'bg-slate-950/50 border-slate-800 text-slate-400'
                    }`}
                  >
                    <span className="font-medium">{GESTURE_LABELS[g]}</span>
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                  </li>
                );
              })}
            </ul>
          </DraggableResizableCard>

          {/* Card 3: Resizable Holographic Notes */}
          <DraggableResizableCard
            title="Resizable Event Log"
            subtitle={`${notesCard.width}×${notesCard.height} px`}
            x={notesCard.x}
            y={notesCard.y}
            width={notesCard.width}
            height={notesCard.height}
            zIndex={notesCard.z}
            zoomScale={telemetry.zoomScale}
            onFocus={() => bringToFront('notes')}
            onMove={(x, y) => updateCard('notes', { x, y })}
            onResize={(width, height) => updateCard('notes', { width, height })}
          >
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={addNote}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Timestamp Note</span>
              </button>
              <ul className="space-y-1.5 text-xs">
                {notes.map((note, idx) => (
                  <li
                    key={idx}
                    className="px-2.5 py-2 rounded bg-slate-950/60 border border-slate-800/90 text-slate-300"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </DraggableResizableCard>
        </div>
      </div>
    </div>
  );
}
