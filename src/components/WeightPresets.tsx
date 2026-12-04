import { PRESETS } from '../lib/scoring';

interface Props {
  active: string;
  onPick: (id: string) => void;
}

export function WeightPresets({ active, onPick }: Props) {
  return (
    <div style={{ marginTop: 20 }}>
      <span className="mono-label">Rank by</span>
      <p className="label" style={{ margin: '4px 0 10px', fontSize: 13 }}>
        What matters most for this round.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {PRESETS.map((p) => {
          const on = p.id === active;
          return (
            <button
              key={p.id}
              onClick={() => onPick(p.id)}
              aria-pressed={on}
              title={p.blurb}
              style={{
                border: '1px solid',
                borderColor: on ? 'var(--ink-1)' : 'var(--line-strong)',
                background: on ? 'var(--ink-1)' : 'transparent',
                color: on ? 'var(--canvas)' : 'var(--ink-1)',
                borderRadius: 9999,
                padding: '6px 13px',
                fontSize: 13,
                transition: 'background .12s, border-color .12s',
              }}
            >
              {p.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
