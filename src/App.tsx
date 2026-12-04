import { useMemo, useState, lazy, Suspense, type ReactNode } from 'react';
import './App.css';
import { CLUSTERS, generateBatch, type Candidate } from './data/mock';
import { PRESETS, scoreBatch } from './lib/scoring';
import { Landscape } from './components/Landscape';
import { ClusterRail } from './components/ClusterRail';
import { SelectionSummary } from './components/SelectionSummary';
import { WeightPresets } from './components/WeightPresets';
import { RankedTable } from './components/RankedTable';
import { Compare } from './components/Compare';
import { Shortlist } from './components/Shortlist';
import { About } from './components/About';

// Mol* is heavy — keep it out of the main bundle; it loads when the drawer opens.
const InspectDrawer = lazy(() =>
  import('./components/InspectDrawer').then((m) => ({ default: m.InspectDrawer })),
);

const BATCH = generateBatch(42);
const byId = new Map<string, Candidate>(BATCH.map((c) => [c.id, c]));

type View = 'explore' | 'compare' | 'shortlist';

export default function App() {
  const [view, setView] = useState<View>('explore');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [highlight, setHighlight] = useState<number | null>(null);
  const [presetId, setPresetId] = useState('balanced');

  const [shortlist, setShortlist] = useState<Set<string>>(new Set());
  const [rationales, setRationales] = useState<Map<string, string>>(new Map());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);

  const weights = useMemo(() => PRESETS.find((p) => p.id === presetId)!.weights, [presetId]);
  const scores = useMemo(() => scoreBatch(BATCH, weights), [weights]);

  const working = useMemo(() => {
    if (selected.size > 0) return BATCH.filter((c) => selected.has(c.id));
    if (highlight !== null) return BATCH.filter((c) => c.cluster === highlight);
    return BATCH;
  }, [selected, highlight]);

  const scope = selected.size > 0 ? 'brushed' : highlight !== null ? `in ${CLUSTERS[highlight].name}` : 'whole batch';

  const toggleShortlist = (id: string) =>
    setShortlist((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const toggleCompare = (id: string) =>
    setCompareIds((ids) => {
      if (ids.includes(id)) return ids.filter((x) => x !== id);
      const next = [...ids, id];
      return next.length > 3 ? next.slice(next.length - 3) : next;
    });

  const setRationale = (id: string, text: string) =>
    setRationales((m) => {
      const n = new Map(m);
      n.set(id, text);
      return n;
    });

  const inspectCand = inspectId ? byId.get(inspectId) ?? null : null;

  return (
    <div className="app">
      <header className="app__header">
        <div className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__name">Triage</span>
        </div>
        <nav className="nav">
          <Pill on={view === 'explore'} onClick={() => setView('explore')}>Explore</Pill>
          <Pill on={view === 'compare'} onClick={() => setView('compare')}>
            Compare{compareIds.length > 0 && <Count n={compareIds.length} />}
          </Pill>
          <Pill on={view === 'shortlist'} onClick={() => setView('shortlist')}>
            Shortlist{shortlist.size > 0 && <Count n={shortlist.size} />}
          </Pill>
        </nav>
      </header>

      {view === 'explore' && (
        <div className="app__body">
          <aside className="rail">
            <ClusterRail
              clusters={CLUSTERS}
              candidates={BATCH}
              highlight={highlight}
              onHighlight={(id) => { setHighlight(id); setSelected(new Set()); }}
            />
            <WeightPresets active={presetId} onPick={setPresetId} />
            <SelectionSummary
              working={working}
              scope={scope}
              canClear={selected.size > 0 || highlight !== null}
              onClear={() => { setSelected(new Set()); setHighlight(null); }}
            />
          </aside>

          <main className="stage">
            <div className="stage__head">
              <h1 className="stage__title">Property landscape</h1>
              <p className="stage__sub">
                <span className="lead">Confidence pulls against novelty. </span>
                <span className="cont">
                  Brush the field or focus a cluster; the table ranks what's in view by the priority you set.
                </span>
              </p>
            </div>
            <div className="stage__split">
              <div className="stage__plot">
                <Landscape
                  candidates={BATCH}
                  clusters={CLUSTERS}
                  selected={selected}
                  onSelect={(ids) => { setSelected(ids); if (ids.size > 0) setHighlight(null); }}
                  highlight={highlight}
                />
              </div>
              <div className="stage__table">
                <div className="stage__tablehead">
                  <span className="mono-label">Ranked · {working.length} in view · {PRESETS.find((p) => p.id === presetId)!.name.toLowerCase()}</span>
                </div>
                <RankedTable
                  rows={working}
                  scores={scores}
                  shortlist={shortlist}
                  compare={compareIds}
                  onInspect={setInspectId}
                  onToggleShortlist={toggleShortlist}
                  onToggleCompare={toggleCompare}
                />
              </div>
            </div>
          </main>
        </div>
      )}

      {view === 'compare' && (
        <main className="stage stage--full">
          <div className="stage__head">
            <h1 className="stage__title">Compare</h1>
            <p className="stage__sub">
              <span className="lead">Two or three, side by side. </span>
              <span className="cont">The best value in each row is marked, so the trade-offs show at a glance.</span>
            </p>
          </div>
          <Compare
            cands={compareIds.map((id) => byId.get(id)!).filter(Boolean)}
            scores={scores}
            shortlist={shortlist}
            onInspect={setInspectId}
            onRemove={(id) => toggleCompare(id)}
            onToggleShortlist={toggleShortlist}
          />
        </main>
      )}

      {view === 'shortlist' && (
        <main className="stage stage--full">
          <div className="stage__head">
            <h1 className="stage__title">Shortlist</h1>
            <p className="stage__sub">
              <span className="lead">The ones worth the bench. </span>
              <span className="cont">A reason per pick, then export the list for the lab.</span>
            </p>
          </div>
          <Shortlist
            items={[...shortlist].map((id) => ({ cand: byId.get(id)!, scored: scores.get(id)! })).filter((x) => x.cand)}
            rationales={rationales}
            onRationale={setRationale}
            onInspect={setInspectId}
            onRemove={toggleShortlist}
          />
        </main>
      )}

      <footer className="app__foot">
        <span className="app__foot-what">Deciding which AI-designed proteins reach the lab.</span>
        <span className="app__foot-right">
          <span className="mono-label">Mock data</span>
          <button className="linklike" onClick={() => setShowAbout(true)}>About</button>
        </span>
      </footer>

      {inspectCand && (
        <Suspense fallback={<div className="drawer__scrim" />}>
          <InspectDrawer
            cand={inspectCand}
            scored={scores.get(inspectCand.id)!}
            weights={weights}
            inShortlist={shortlist.has(inspectCand.id)}
            inCompare={compareIds.includes(inspectCand.id)}
            onToggleShortlist={() => toggleShortlist(inspectCand.id)}
            onToggleCompare={() => toggleCompare(inspectCand.id)}
            onClose={() => setInspectId(null)}
          />
        </Suspense>
      )}

      {showAbout && <About onClose={() => setShowAbout(false)} />}
    </div>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button className={`nav__pill ${on ? 'nav__pill--on' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

function Count({ n }: { n: number }) {
  return <span className="nav__count num">{n}</span>;
}
