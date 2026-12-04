import type { Candidate, ClusterDef } from '../data/mock';

const CLUSTER_VARS = ['--c0', '--c1', '--c2', '--c3', '--c4', '--c5'];

interface Props {
  clusters: ClusterDef[];
  candidates: Candidate[];
  highlight: number | null;
  onHighlight: (id: number | null) => void;
}

export function ClusterRail({ clusters, candidates, highlight, onHighlight }: Props) {
  const counts = new Map<number, number>();
  for (const c of candidates) counts.set(c.cluster, (counts.get(c.cluster) ?? 0) + 1);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: 4,
        }}
      >
        <span className="mono-label">Clusters</span>
        {highlight !== null && (
          <button
            onClick={() => onHighlight(null)}
            style={{ border: 'none', background: 'none', color: 'var(--ink-1)', fontSize: 13, padding: 0, textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            clear
          </button>
        )}
      </div>
      <p className="label" style={{ margin: '0 0 8px', fontSize: 13 }}>
        Groups of similar designs. Click one to focus it.
      </p>

      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {clusters.map((cl) => {
          const active = highlight === cl.id;
          const color = `var(${CLUSTER_VARS[cl.id % CLUSTER_VARS.length]})`;
          return (
            <li key={cl.id} style={{ borderTop: '1px solid var(--line)' }}>
              <button
                onClick={() => onHighlight(active ? null : cl.id)}
                aria-pressed={active}
                className="cluster-row"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  border: 'none',
                  background: active ? 'var(--surface-strong)' : 'transparent',
                  padding: '11px 10px',
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr auto',
                  gap: 10,
                  alignItems: 'baseline',
                  transition: 'background .12s',
                }}
              >
                <span
                  aria-hidden
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 2,
                    background: color,
                    transform: 'translateY(1px)',
                    boxShadow: 'inset 0 0 0 1px rgba(20,20,19,.12)',
                  }}
                />
                <span>
                  <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--ink-1)' }}>{cl.name}</span>
                  <span className="label" style={{ display: 'block', lineHeight: 1.35, marginTop: 2, fontSize: 12.5, color: 'var(--ink-2)' }}>
                    {cl.blurb}
                  </span>
                </span>
                <span className="num" style={{ fontSize: 14, color: 'var(--ink-1)', fontVariantNumeric: 'tabular-nums' }}>
                  {counts.get(cl.id) ?? 0}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
