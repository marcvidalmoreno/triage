import { useMemo, useState } from 'react';
import type { Candidate } from '../data/mock';
import type { Scored } from '../lib/scoring';
import { ClusterChip, ScoreBar } from './viz';

type SortKey = 'score' | 'pLDDT' | 'novelty' | 'scRMSD' | 'ipTM' | 'liabilities';

interface Props {
  rows: Candidate[];
  scores: Map<string, Scored>;
  shortlist: Set<string>;
  compare: string[];
  onInspect: (id: string) => void;
  onToggleShortlist: (id: string) => void;
  onToggleCompare: (id: string) => void;
}

const COLS: { key: SortKey; label: string; desc: boolean }[] = [
  { key: 'score', label: 'Score', desc: true },
  { key: 'pLDDT', label: 'pLDDT', desc: true },
  { key: 'ipTM', label: 'ipTM', desc: true },
  { key: 'scRMSD', label: 'scRMSD', desc: false },
  { key: 'novelty', label: 'Novelty', desc: true },
  { key: 'liabilities', label: 'Flags', desc: false },
];

export function RankedTable({ rows, scores, shortlist, compare, onInspect, onToggleShortlist, onToggleCompare }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: -1 });

  const sorted = useMemo(() => {
    const val = (c: Candidate): number =>
      sort.key === 'score' ? scores.get(c.id)?.score ?? 0 : sort.key === 'liabilities' ? c.liabilities.length : (c[sort.key] as number);
    return [...rows].sort((a, b) => (val(a) - val(b)) * sort.dir);
  }, [rows, scores, sort]);

  const click = (k: SortKey) => {
    const def = COLS.find((c) => c.key === k)!;
    setSort((s) => (s.key === k ? { key: k, dir: (s.dir * -1) as 1 | -1 } : { key: k, dir: def.desc ? -1 : 1 }));
  };

  return (
    <div className="rtable">
      <table>
        <thead>
          <tr>
            <th className="rtable__rank">#</th>
            <th>Candidate</th>
            {COLS.map((c) => (
              <th key={c.key} className="rtable__num">
                <button className="rtable__sort" onClick={() => click(c.key)} aria-label={`Sort by ${c.label}`}>
                  {c.label}
                  <span className="rtable__caret">{sort.key === c.key ? (sort.dir === -1 ? '↓' : '↑') : ''}</span>
                </button>
              </th>
            ))}
            <th className="rtable__act" aria-label="actions" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((c) => {
            const s = scores.get(c.id)!;
            const inShort = shortlist.has(c.id);
            const inCmp = compare.includes(c.id);
            return (
              <tr key={c.id} onClick={() => onInspect(c.id)} className="rtable__row">
                <td className="rtable__rank num">{s.rank}</td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 500 }}>{c.id}</span>
                    <ClusterChip cluster={c.cluster} />
                  </div>
                </td>
                <td className="rtable__num"><ScoreBar score={s.score} /></td>
                <td className="rtable__num num">{c.pLDDT.toFixed(1)}</td>
                <td className="rtable__num num">{c.ipTM.toFixed(2)}</td>
                <td className="rtable__num num">{c.scRMSD.toFixed(2)}</td>
                <td className="rtable__num num">{c.novelty.toFixed(2)}</td>
                <td className="rtable__num num" style={{ color: c.liabilities.length ? 'var(--warn)' : 'var(--ink-3)' }}>
                  {c.liabilities.length || '—'}
                </td>
                <td className="rtable__act" onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                    <button
                      className={`icon-btn ${inCmp ? 'icon-btn--on' : ''}`}
                      title={inCmp ? 'Remove from compare' : 'Add to compare'}
                      aria-pressed={inCmp}
                      onClick={() => onToggleCompare(c.id)}
                    >
                      ⊟
                    </button>
                    <button
                      className={`icon-btn ${inShort ? 'icon-btn--on' : ''}`}
                      title={inShort ? 'Remove from shortlist' : 'Add to shortlist'}
                      aria-pressed={inShort}
                      onClick={() => onToggleShortlist(c.id)}
                    >
                      {inShort ? '★' : '☆'}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
