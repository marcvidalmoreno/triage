import { useEffect, useRef } from 'react';
import 'molstar/lib/mol-plugin-ui/skin/light.scss';
import type { PluginUIContext } from 'molstar/lib/mol-plugin-ui/context';
import type { Candidate } from '../data/mock';
import { CLUSTERS } from '../data/mock';
import { AXES, explain, type Scored, type Weights } from '../lib/scoring';
import { initViewer, loadStructure, structureFor, pdbIdFor } from '../lib/molstarViewer';
import { AxisBars, ClusterChip } from './viz';

interface Props {
  cand: Candidate;
  scored: Scored;
  weights: Weights;
  inShortlist: boolean;
  inCompare: boolean;
  onToggleShortlist: () => void;
  onToggleCompare: () => void;
  onClose: () => void;
}

const axisLabel = (k: string) => AXES.find((a) => a.key === k)?.label ?? k;

export function InspectDrawer({ cand, scored, weights, inShortlist, inCompare, onToggleShortlist, onToggleCompare, onClose }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pluginRef = useRef<PluginUIContext | null>(null);

  // init once
  useEffect(() => {
    let disposed = false;
    (async () => {
      if (!mountRef.current) return;
      const plugin = await initViewer(mountRef.current);
      if (disposed) {
        plugin.dispose();
        return;
      }
      pluginRef.current = plugin;
      await loadStructure(plugin, structureFor(cand.length));
    })();
    return () => {
      disposed = true;
      pluginRef.current?.dispose();
      pluginRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // reload on candidate change
  useEffect(() => {
    const p = pluginRef.current;
    if (p) loadStructure(p, structureFor(cand.length));
  }, [cand.length]);

  // esc to close
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const { strength, weakness } = explain(scored, weights);

  return (
    <>
      <div className="drawer__scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={`Inspect ${cand.id}`}>
        <header className="drawer__head">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{cand.id}</h2>
              <ClusterChip cluster={cand.cluster} />
            </div>
            <p className="label" style={{ margin: '4px 0 0', fontSize: 13 }}>
              rank <span className="num">{scored.rank}</span> · score <span className="num">{scored.score.toFixed(1)}</span>
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close" title="Close (Esc)">✕</button>
        </header>

        <div className="drawer__body">
          <div className="drawer__viewer">
            <div ref={mountRef} className="drawer__canvas" />
            <p className="mono-label drawer__pdbnote">
              structure {pdbIdFor(cand.length)} · illustrative stand-in
            </p>
          </div>

          <section className="drawer__section">
            <span className="mono-label">Why it ranks here</span>
            <p className="serif" style={{ fontSize: 16, lineHeight: 1.55, margin: '8px 0 0', color: 'var(--ink-1)' }}>
              Carried by its <strong>{axisLabel(strength).toLowerCase()}</strong>; held back by{' '}
              <strong>{axisLabel(weakness).toLowerCase()}</strong>.{' '}
              {CLUSTERS[cand.cluster].blurb}
            </p>
          </section>

          <section className="drawer__section">
            <span className="mono-label">Axis breakdown</span>
            <p className="label" style={{ margin: '4px 0 12px', fontSize: 12.5 }}>
              Each axis normalised across the batch. Bold = counts toward the current ranking.
            </p>
            <AxisBars scored={scored} weights={weights} />
          </section>

          <section className="drawer__section">
            <span className="mono-label">Raw metrics</span>
            <dl className="drawer__metrics">
              <Metric k="pLDDT" v={cand.pLDDT.toFixed(1)} />
              <Metric k="pTM" v={cand.pTM.toFixed(2)} />
              <Metric k="ipTM" v={cand.ipTM.toFixed(2)} />
              <Metric k="scRMSD" v={`${cand.scRMSD.toFixed(2)} Å`} />
              <Metric k="pll" v={cand.pll.toFixed(2)} />
              <Metric k="novelty" v={cand.novelty.toFixed(2)} />
              <Metric k="length" v={`${cand.length} aa`} />
              <Metric
                k="liabilities"
                v={cand.liabilities.length ? cand.liabilities.join(', ') : 'none'}
                tone={cand.liabilities.length ? 'warn' : undefined}
              />
            </dl>
          </section>
        </div>

        <footer className="drawer__foot">
          <button className={`btn ${inCompare ? 'btn--oat-on' : 'btn--oat'}`} onClick={onToggleCompare}>
            {inCompare ? 'In compare' : 'Add to compare'}
          </button>
          <button className={`btn ${inShortlist ? 'btn--ink-on' : 'btn--ink'}`} onClick={onToggleShortlist}>
            {inShortlist ? '★ Shortlisted' : 'Add to shortlist'}
          </button>
        </footer>
      </aside>
    </>
  );
}

function Metric({ k, v, tone }: { k: string; v: string; tone?: 'warn' }) {
  return (
    <>
      <dt className="label" style={{ fontSize: 13 }}>{k}</dt>
      <dd className="num" style={{ margin: 0, fontSize: 13, color: tone === 'warn' ? 'var(--warn)' : 'var(--ink-1)', textAlign: 'right' }}>
        {v}
      </dd>
    </>
  );
}
