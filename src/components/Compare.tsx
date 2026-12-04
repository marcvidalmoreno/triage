import type { Candidate } from '../data/mock';
import type { Scored } from '../lib/scoring';
import { ClusterChip } from './viz';

interface Props {
  cands: Candidate[];
  scores: Map<string, Scored>;
  shortlist: Set<string>;
  onInspect: (id: string) => void;
  onRemove: (id: string) => void;
  onToggleShortlist: (id: string) => void;
}

interface Metric {
  label: string;
  get: (c: Candidate) => number;
  fmt: (c: Candidate) => string;
  higher: boolean;
}

const METRICS: Metric[] = [
  { label: 'Score', get: () => 0, fmt: () => '', higher: true }, // score handled separately
  { label: 'pLDDT', get: (c) => c.pLDDT, fmt: (c) => c.pLDDT.toFixed(1), higher: true },
  { label: 'pTM', get: (c) => c.pTM, fmt: (c) => c.pTM.toFixed(2), higher: true },
  { label: 'ipTM', get: (c) => c.ipTM, fmt: (c) => c.ipTM.toFixed(2), higher: true },
  { label: 'scRMSD', get: (c) => c.scRMSD, fmt: (c) => `${c.scRMSD.toFixed(2)} Å`, higher: false },
  { label: 'pll', get: (c) => c.pll, fmt: (c) => c.pll.toFixed(2), higher: true },
  { label: 'novelty', get: (c) => c.novelty, fmt: (c) => c.novelty.toFixed(2), higher: true },
  { label: 'length', get: (c) => c.length, fmt: (c) => `${c.length} aa`, higher: true },
  { label: 'liabilities', get: (c) => c.liabilities.length, fmt: (c) => (c.liabilities.length ? `${c.liabilities.length}` : '—'), higher: false },
];

export function Compare({ cands, scores, shortlist, onInspect, onRemove, onToggleShortlist }: Props) {
  if (cands.length === 0) {
    return (
      <div className="empty">
        <p className="serif empty__lead">Nothing to compare yet.</p>
        <p className="label">Add two or three candidates from the table (the ⊟ button) to line them up side by side.</p>
      </div>
    );
  }

  const bestFor = (m: Metric): string | null => {
    if (m.label === 'Score') {
      let id: string | null = null;
      let best = -Infinity;
      for (const c of cands) {
        const v = scores.get(c.id)?.score ?? 0;
        if (v > best) { best = v; id = c.id; }
      }
      return id;
    }
    let id: string | null = null;
    let best = m.higher ? -Infinity : Infinity;
    for (const c of cands) {
      const v = m.get(c);
      if (m.higher ? v > best : v < best) { best = v; id = c.id; }
    }
    return id;
  };

  return (
    <div className="compare">
      <div className="compare__grid" style={{ gridTemplateColumns: `140px repeat(${cands.length}, 1fr)` }}>
        {/* header row */}
        <div className="compare__corner" />
        {cands.map((c) => (
          <div key={c.id} className="compare__head">
            <button className="linklike" onClick={() => onInspect(c.id)} style={{ fontWeight: 600, fontSize: 15 }}>
              {c.id}
            </button>
            <ClusterChip cluster={c.cluster} />
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <button className={`btn btn--sm ${shortlist.has(c.id) ? 'btn--ink-on' : 'btn--ink'}`} onClick={() => onToggleShortlist(c.id)}>
                {shortlist.has(c.id) ? '★' : 'Shortlist'}
              </button>
              <button className="btn btn--sm btn--oat" onClick={() => onRemove(c.id)}>Remove</button>
            </div>
          </div>
        ))}

        {/* metric rows */}
        {METRICS.map((m) => {
          const best = bestFor(m);
          return (
            <div key={m.label} className="compare__rowlabelwrap" style={{ display: 'contents' }}>
              <div className="compare__rowlabel">{m.label}</div>
              {cands.map((c) => {
                const isBest = best === c.id && cands.length > 1;
                const text = m.label === 'Score' ? (scores.get(c.id)?.score ?? 0).toFixed(1) : m.fmt(c);
                const warn = m.label === 'liabilities' && c.liabilities.length > 0;
                return (
                  <div key={c.id} className={`compare__cell ${isBest ? 'compare__cell--best' : ''}`}>
                    <span className="num" style={{ color: warn ? 'var(--warn)' : 'var(--ink-1)', fontWeight: m.label === 'Score' ? 600 : 400 }}>
                      {text}
                    </span>
                    {isBest && <span className="compare__bestdot" aria-label="best in row" title="best in row" />}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="label" style={{ marginTop: 14, fontSize: 12.5 }}>
        <span className="compare__bestdot" style={{ position: 'static', display: 'inline-block', marginRight: 6 }} />
        best value in each row. scRMSD and liabilities are better low.
      </p>
    </div>
  );
}
