import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

type DocCategory = 'all' | 'kinematics' | 'optics' | 'calibration';

interface DocSection {
  id: string;
  category: Exclude<DocCategory, 'all'>;
  title: string;
  summary: string;
  detail: string;
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: 'doc-1',
    category: 'kinematics',
    title: '01. Index Fingertip Mapping & One-Euro Filtering',
    summary:
      'Landmark 8 coordinates pass through calibration margin normalization and velocity-adaptive smoothing.',
    detail:
      'When your hand pauses over a target button, the One-Euro low-pass cutoff drops automatically to suppress sub-millimeter camera sensor noise. During rapid sweeping motions, the cutoff rises so cursor latency stays minimal.',
  },
  {
    id: 'doc-2',
    category: 'kinematics',
    title: '02. Pinch Click & Hold Drag Hysteresis',
    summary:
      'Thumb-to-index tip distance is normalized against palm length (wrist to middle knuckle) for depth invariance.',
    detail:
      'Using an enter threshold (0.34) and a higher exit threshold (0.45) prevents rapid double-triggers as your fingertips touch. Quick release triggers a synthetic click; holding or moving past 14px locks into continuous drag.',
  },
  {
    id: 'doc-3',
    category: 'optics',
    title: '03. Two-Finger Scroll vs Peace Sign Separation',
    summary:
      'Index + Middle fingers held parallel engage vertical scrolling; spreading them into a V triggers the Peace shortcut.',
    detail:
      'Measuring the normalized Euclidean gap between landmarks 8 and 12 allows reliable disambiguation between vertical scroll gestures and V-sign shortcut commands.',
  },
  {
    id: 'doc-4',
    category: 'optics',
    title: '04. Two-Hand Spatial Zoom Kinematics',
    summary:
      'Presenting both hands simultaneously measures inter-palm distance deltas to scale the desktop viewport from 70% to 150%.',
    detail:
      'Each frame computes the Euclidean distance between Left Hand landmark 9 and Right Hand landmark 9. Moving your hands apart enlarges the workspace; bringing them closer zooms out smoothly.',
  },
  {
    id: 'doc-5',
    category: 'calibration',
    title: '05. Swipe Velocity Page Navigation',
    summary:
      'A rolling 260ms palm velocity buffer detects crisp horizontal swipes to cycle between interface pages.',
    detail:
      'Swipes require at least 21% horizontal frame travel within 260ms while fingers are open and unpinched, followed by a 950ms cooldown to prevent accidental multi-page jumps.',
  },
  {
    id: 'doc-6',
    category: 'calibration',
    title: '06. Local-Only Privacy Architecture',
    summary:
      'Video frames are processed exclusively in browser memory via WebAssembly and WebGL—zero footage is recorded or transmitted.',
    detail:
      'MediaPipe HandLandmarker executes locally inside your browser tab. Toggling Camera Preview hides the background video layer while keeping real-time landmark inference active.',
  },
];

export function MediaDocsPage() {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState<DocCategory>('all');
  const [expandedId, setExpandedId] = useState<string>('doc-1');
  const [scrollPct, setScrollPct] = useState(0);

  const visibleDocs =
    filter === 'all'
      ? DOC_SECTIONS
      : DOC_SECTIONS.filter((d) => d.category === filter);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    setScrollPct(maxScroll > 0 ? Math.round((el.scrollTop / maxScroll) * 100) : 0);
  };

  return (
    <div className="h-full flex flex-col p-4 md:p-6 gap-4">
      {/* Header + Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            Touchless Scroll & Dossier Feed
          </h1>
          <p className="text-xs text-slate-400">
            Hold Index + Middle fingers together and move vertically to scroll this feed.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900/80 border border-cyan-500/20">
            {(['all', 'kinematics', 'optics', 'calibration'] as DocCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    filter === cat
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-cyan-200'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="text-xs font-mono-tabular text-cyan-300 px-3 py-1.5 rounded-md hud-glass whitespace-nowrap">
            Scroll {scrollPct}%
          </div>
        </div>
      </div>

      {/* Scrollable Content Feed */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        data-air-scroll-container="true"
        className="flex-1 overflow-y-auto hud-scroll pr-2 space-y-3"
      >
        {visibleDocs.map((doc) => {
          const isOpen = expandedId === doc.id;
          return (
            <div
              key={doc.id}
              className="hud-glass rounded-xl p-4 transition-colors hover:border-cyan-400/45"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : doc.id)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <div>
                  <div className="text-[11px] font-mono-tabular text-cyan-300 capitalize mb-1">
                    {doc.category}
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-100">
                    {doc.title}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">{doc.summary}</p>
                </div>
                <span className="p-2 rounded-md bg-slate-900/70 text-cyan-300 shrink-0">
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="mt-3 pt-3 border-t border-cyan-500/15 text-xs leading-relaxed text-slate-300">
                  {doc.detail}
                </div>
              )}
            </div>
          );
        })}

        {/* Extra Scrollable Testing Block */}
        <div className="hud-glass rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-cyan-200">
            Scroll Momentum Verification Zone
          </h3>
          <p className="text-xs text-slate-400">
            Continue moving your two extended fingers upward or downward to verify smooth scrolling to the bottom of the container.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {[
              { label: 'Landmark Count', value: '21 Joints / Hand' },
              { label: 'Max Tracked Hands', value: '2 Simultaneous' },
              { label: 'Processing Mode', value: '100% Browser Local' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-lg bg-slate-950/60 border border-slate-800"
              >
                <div className="text-[11px] text-slate-400">{item.label}</div>
                <div className="text-sm font-mono-tabular text-cyan-200 mt-0.5">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
