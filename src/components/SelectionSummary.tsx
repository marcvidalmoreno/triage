import type { Candidate } from '../data/mock';

interface Props {
  working: Candidate[];
  scope: string; // description of what's in view
  onClear: () => void;
  canClear: boolean;
}

function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function SelectionSummary({ working, scope, onClear, canClear }: Props) {
  const n = working.length;
  const medP = median(working.map((c) => c.pLDDT));
  const medN = median(working.map((c) => c.novelty));
  const medR = median(working.map((c) => c.scRMSD));
  const flagged = working.filter((c) => c.liabilities.length > 0).length;

  return (
    <div style={{ borderTop: '1px solid var(--line-strong)', paddingTop: 18, marginTop: 'auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 12,
        }}
      >
        <span className="mono-label">In view</span>
        {canClear && (
          <button
            onClick={onClear}
            style={{ border: 'none', background: 'none', color: 'var(--ink-1)', fontSize: 13, padding: 0, textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            reset
          </button>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 16 }}>
        <span
          className="serif num"
          style={{ fontSize: 44, fontWeight: 500, lineHeight: 0.9, letterSpacing: '-0.01em' }}
        >
          {n}
        </span>
        <span className="label" style={{ fontSize: 13 }}>{scope}</span>
      </div>

      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 16px' }}>
        <Stat label="median pLDDT" value={isNaN(medP) ? '—' : medP.toFixed(1)} />
        <Stat label="median novelty" value={isNaN(medN) ? '—' : medN.toFixed(2)} />
        <Stat label="median scRMSD" value={isNaN(medR) ? '—' : `${medR.toFixed(2)} Å`} />
        <Stat label="with liabilities" value={`${flagged}`} tone={flagged > 0 ? 'warn' : undefined} />
      </dl>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'warn' }) {
  return (
    <div>
      <div className="mono-label" style={{ marginBottom: 3, fontSize: 10 }}>
        {label}
      </div>
      <div
        className="num"
        style={{ fontSize: 19, fontWeight: 500, color: tone === 'warn' ? 'var(--warn)' : 'var(--ink-1)' }}
      >
        {value}
      </div>
    </div>
  );
}
