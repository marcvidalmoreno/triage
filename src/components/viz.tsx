import { AXES, type Scored, type Weights } from '../lib/scoring';
import { CLUSTERS } from '../data/mock';

const CLUSTER_VARS = ['--c0', '--c1', '--c2', '--c3', '--c4', '--c5'];
export const clusterColor = (id: number) => `var(${CLUSTER_VARS[id % CLUSTER_VARS.length]})`;

export function ClusterChip({ cluster, withLabel = true }: { cluster: number; withLabel?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <span
        aria-hidden
        style={{
          width: 8,
          height: 8,
          borderRadius: 2,
          background: clusterColor(cluster),
          boxShadow: 'inset 0 0 0 1px rgba(20,20,19,.12)',
        }}
      />
      {withLabel && <span style={{ fontSize: 13, color: 'var(--ink-2)' }}>{CLUSTERS[cluster].name}</span>}
    </span>
  );
}

// Single ink bar — magnitude only, no hue.
export function ScoreBar({ score, width = 56 }: { score: number; width?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span
        aria-hidden
        style={{ width, height: 6, background: 'var(--surface-strong)', borderRadius: 3, overflow: 'hidden' }}
      >
        <span style={{ display: 'block', height: '100%', width: `${Math.max(2, score)}%`, background: 'var(--ink-1)' }} />
      </span>
      <span className="num" style={{ fontSize: 13, color: 'var(--ink-1)', minWidth: 30 }}>
        {score.toFixed(1)}
      </span>
    </span>
  );
}

// Per-axis goodness as labelled ink bars. Weighted axes are emphasised; the rest recede.
export function AxisBars({ scored, weights }: { scored: Scored; weights: Weights }) {
  return (
    <div style={{ display: 'grid', gap: 7 }}>
      {AXES.map((a) => {
        const g = scored.goodness[a.key];
        const w = weights[a.key] ?? 0;
        const active = w > 0.05;
        return (
          <div key={a.key} style={{ display: 'grid', gridTemplateColumns: '116px 1fr auto', gap: 10, alignItems: 'center' }}>
            <span
              style={{
                fontSize: 12.5,
                color: active ? 'var(--ink-1)' : 'var(--ink-3)',
                fontWeight: active ? 500 : 400,
              }}
            >
              {a.label}
              <span className="mono-label" style={{ fontSize: 9, marginLeft: 6, letterSpacing: '0.04em' }}>
                {a.from}
              </span>
            </span>
            <span style={{ height: 6, background: 'var(--surface-strong)', borderRadius: 3, overflow: 'hidden' }}>
              <span
                style={{
                  display: 'block',
                  height: '100%',
                  width: `${Math.max(1, g * 100)}%`,
                  background: active ? 'var(--ink-1)' : 'var(--ink-faint)',
                }}
              />
            </span>
            <span className="num" style={{ fontSize: 12, color: 'var(--ink-2)', minWidth: 26, textAlign: 'right' }}>
              {(g * 100).toFixed(0)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
