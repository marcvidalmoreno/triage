import { useEffect } from 'react';

const LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/marcvidalmoreno' },
  { label: 'GitHub', href: 'https://github.com/marcvidalmoreno' },
  { label: 'Source code', href: 'https://github.com/marcvidalmoreno/triage' },
];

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
          <span className="mono-label">Why it exists</span>
          <p className="about__body">
            AI can now propose proteins faster than anyone can judge them, so the hard part moves
            to the person who has to choose. I built Triage to explore that moment as a UX
            designer: show the model's confidence honestly instead of hiding it in one score, keep
            the scientist's judgement in charge, and make a high-stakes choice feel calm rather than
            overwhelming. I always stand on the side of the human, even when the user is a lab.
          </p>
        </div>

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
          A portfolio piece by <strong>Marc Vidal Moreno</strong> · React, TypeScript, D3, Mol*.
        </p>
        <nav className="about__links" aria-label="Marc Vidal Moreno elsewhere">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label}<span aria-hidden="true"> ↗</span>
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
