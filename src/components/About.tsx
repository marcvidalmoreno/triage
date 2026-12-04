import { useEffect } from 'react';

export function About({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  return (
    <div className="about__scrim" onClick={onClose}>
      <div className="about" role="dialog" aria-label="About Triage" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn about__close" onClick={onClose} aria-label="Close" title="Close (Esc)">✕</button>

        <span className="mono-label">About</span>
        <h2 className="about__title">Triage</h2>

        <p className="about__lead">
          <span className="lead">Which designs reach the lab? </span>
          <span className="cont">
            A generative model hands a scientist hundreds of candidate proteins and a wall of
            numbers. Triage is a calm workspace for the decision that follows — which ten or
            twenty to actually test, and why.
          </span>
        </p>

        <div className="about__section">
          <span className="mono-label">The loop</span>
          <p className="about__body">
            See the whole batch as a landscape of confidence against novelty, narrow it by cluster
            or by the priorities that matter this round, inspect a candidate in 3D, line a few up
            side by side, then shortlist with a reason per pick and export the list for the bench.
          </p>
        </div>

        <div className="about__section">
          <span className="mono-label">Honest about the data</span>
          <p className="about__body">
            The batch is ~200 mock candidates with realistic distributions. Metric names and
            directions are real (pLDDT, pTM/ipTM, self-consistency RMSD, model likelihood, novelty,
            developability flags); the 3D structures are small public proteins standing in for the
            designs. Nothing here is a real result — it's a design-engineering study.
          </p>
        </div>

        <p className="about__byline">
          A portfolio piece by <strong>Marc Vidal</strong> · React, TypeScript, D3, Mol*.
        </p>
      </div>
    </div>
  );
}
