import type { Candidate } from '../data/mock';
import type { Scored } from '../lib/scoring';
import { toCSV, toMarkdown, download, type Pick } from '../lib/exporters';
import { ClusterChip, ScoreBar } from './viz';

interface Props {
  items: { cand: Candidate; scored: Scored }[];
  rationales: Map<string, string>;
  onRationale: (id: string, text: string) => void;
  onInspect: (id: string) => void;
  onRemove: (id: string) => void;
}

export function Shortlist({ items, rationales, onRationale, onInspect, onRemove }: Props) {
  if (items.length === 0) {
    return (
      <div className="empty">
        <p className="serif empty__lead">Your shortlist is empty.</p>
        <p className="label">Star candidates from the table or the inspector. When you have your ~10–20, write a line of reasoning per pick and export the list for the lab.</p>
      </div>
    );
  }

  const picks: Pick[] = items.map((it) => ({ cand: it.cand, scored: it.scored, rationale: rationales.get(it.cand.id) ?? '' }));

  return (
    <div className="shortlist">
      <div className="shortlist__bar">
        <p className="label" style={{ margin: 0 }}>
          <span className="num" style={{ color: 'var(--ink-1)', fontWeight: 600 }}>{items.length}</span> picked ·
          a short reason per candidate travels with the export.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--oat" onClick={() => download('send-to-lab.csv', toCSV(picks), 'text/csv')}>
            Export CSV
          </button>
          <button className="btn btn--ink" onClick={() => download('send-to-lab.md', toMarkdown(picks), 'text/markdown')}>
            Export rationale
          </button>
        </div>
      </div>

      <ol className="shortlist__list">
        {items.map((it, i) => (
          <li key={it.cand.id} className="shortlist__item">
            <div className="shortlist__rank num">{i + 1}</div>
            <div className="shortlist__main">
              <div className="shortlist__row1">
                <button className="linklike" onClick={() => onInspect(it.cand.id)} style={{ fontWeight: 600, fontSize: 15 }}>
                  {it.cand.id}
                </button>
                <ClusterChip cluster={it.cand.cluster} />
                <ScoreBar score={it.scored.score} />
                {it.cand.liabilities.length > 0 && (
                  <span className="label" style={{ color: 'var(--warn)', fontSize: 12.5 }}>
                    {it.cand.liabilities.join(', ')}
                  </span>
                )}
                <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={() => onRemove(it.cand.id)} title="Remove" aria-label="Remove">✕</button>
              </div>
              <textarea
                className="shortlist__why"
                placeholder="Why this one? e.g. best confidence in a novel cluster; worth a stability assay."
                value={rationales.get(it.cand.id) ?? ''}
                onChange={(e) => onRationale(it.cand.id, e.target.value)}
                rows={2}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
