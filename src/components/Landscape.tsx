import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { Candidate, ClusterDef } from '../data/mock';
import { useElementSize } from '../lib/useElementSize';

const CLUSTER_VARS = ['--c0', '--c1', '--c2', '--c3', '--c4', '--c5'];

interface Props {
  candidates: Candidate[];
  clusters: ClusterDef[];
  selected: Set<string>;
  onSelect: (ids: Set<string>) => void;
  highlight: number | null;
}

interface HoverState {
  cand: Candidate;
  x: number;
  y: number;
}

const M = { top: 18, right: 18, bottom: 44, left: 52 };

export function Landscape({ candidates, clusters, selected, onSelect, highlight }: Props) {
  const [wrapRef, { width, height }] = useElementSize<HTMLDivElement>();
  const brushRef = useRef<SVGGElement | null>(null);
  const [hover, setHover] = useState<HoverState | null>(null);

  const iw = Math.max(0, width - M.left - M.right);
  const ih = Math.max(0, height - M.top - M.bottom);

  const x = useMemo(
    () => d3.scaleLinear().domain([55, 98]).range([0, iw]).nice(),
    [iw],
  );
  const y = useMemo(
    () => d3.scaleLinear().domain([0, 1]).range([ih, 0]),
    [ih],
  );

  // pixel positions
  const pts = useMemo(
    () => candidates.map((c) => ({ c, px: x(c.pLDDT), py: y(c.novelty) })),
    [candidates, x, y],
  );

  // soft territory hull per cluster (padded, curved)
  const territories = useMemo(() => {
    if (iw <= 0) return [];
    return clusters.map((cl) => {
      const members = pts.filter((p) => p.c.cluster === cl.id).map((p) => [p.px, p.py] as [number, number]);
      if (members.length < 3) return { cl, path: '', cx: 0, cy: 0, n: members.length };
      const hull = d3.polygonHull(members);
      if (!hull) return { cl, path: '', cx: 0, cy: 0, n: members.length };
      const cx = d3.mean(hull, (d) => d[0])!;
      const cy = d3.mean(hull, (d) => d[1])!;
      // push each vertex outward from centroid for breathing room
      const pad = 16;
      const expanded = hull.map(([hx, hy]) => {
        const dx = hx - cx;
        const dy = hy - cy;
        const len = Math.hypot(dx, dy) || 1;
        return [hx + (dx / len) * pad, hy + (dy / len) * pad] as [number, number];
      });
      const line = d3.line().curve(d3.curveCatmullRomClosed.alpha(0.8));
      return { cl, path: line(expanded) ?? '', cx, cy, n: members.length };
    });
  }, [pts, clusters, iw]);

  // d3-brush for region selection
  useEffect(() => {
    if (!brushRef.current || iw <= 0 || ih <= 0) return;
    const brush = d3
      .brush()
      .extent([
        [0, 0],
        [iw, ih],
      ])
      .on('end', (ev) => {
        if (!ev.selection) {
          if (ev.sourceEvent) onSelect(new Set());
          return;
        }
        const [[x0, y0], [x1, y1]] = ev.selection as [[number, number], [number, number]];
        const ids = new Set<string>();
        for (const p of pts) {
          if (p.px >= x0 && p.px <= x1 && p.py >= y0 && p.py <= y1) ids.add(p.c.id);
        }
        onSelect(ids);
      });
    const g = d3.select(brushRef.current);
    g.call(brush);
    // style the brush overlay to match the quiet aesthetic
    g.select('.selection')
      .attr('fill', 'var(--accent)')
      .attr('fill-opacity', 0.06)
      .attr('stroke', 'var(--accent)')
      .attr('stroke-opacity', 0.5)
      .attr('shape-rendering', 'crispEdges');
    return () => {
      g.on('.brush', null);
      g.selectAll('*').remove();
    };
  }, [iw, ih, pts, onSelect]);

  const xTicks = x.ticks(6);
  const yTicks = y.ticks(5);

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Candidate landscape: confidence versus novelty">
          <g transform={`translate(${M.left},${M.top})`}>
            {/* gridlines, recessive */}
            {xTicks.map((t) => (
              <line key={`gx${t}`} x1={x(t)} x2={x(t)} y1={0} y2={ih} stroke="var(--line)" strokeOpacity={0.6} />
            ))}
            {yTicks.map((t) => (
              <line key={`gy${t}`} x1={0} x2={iw} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeOpacity={0.6} />
            ))}

            {/* cluster territories: outline-only by default (contour read),
                filled only for the focused cluster so colors never pile up */}
            {territories.map((t) => {
              if (!t.path) return null;
              const focused = highlight === t.cl.id;
              const dim = highlight !== null && !focused;
              const color = `var(${CLUSTER_VARS[t.cl.id % CLUSTER_VARS.length]})`;
              return (
                <path
                  key={t.cl.id}
                  d={t.path}
                  fill={color}
                  fillOpacity={focused ? 0.14 : 0}
                  stroke={color}
                  strokeOpacity={dim ? 0.12 : focused ? 0.7 : 0.4}
                  strokeWidth={focused ? 1.25 : 1}
                  style={{ transition: 'fill-opacity .2s, stroke-opacity .2s' }}
                />
              );
            })}

            {/* points */}
            {pts.map((p) => {
              const sel = selected.has(p.c.id);
              const dim = (highlight !== null && highlight !== p.c.cluster) || (selected.size > 0 && !sel);
              return (
                <circle
                  key={p.c.id}
                  cx={p.px}
                  cy={p.py}
                  r={sel ? 4 : 3}
                  fill={sel ? 'var(--accent)' : 'var(--dot)'}
                  fillOpacity={dim ? 0.18 : sel ? 1 : 0.72}
                  stroke={sel ? 'var(--surface-1)' : 'none'}
                  strokeWidth={sel ? 1.5 : 0}
                  style={{ transition: 'fill-opacity .15s' }}
                  onMouseEnter={() =>
                    setHover({ cand: p.c, x: p.px + M.left, y: p.py + M.top })
                  }
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}

            {/* territory labels, drawn above points */}
            {territories.map((t) => {
              if (!t.path) return null;
              const focused = highlight === t.cl.id;
              const dim = highlight !== null && !focused;
              return (
                <text
                  key={`lab${t.cl.id}`}
                  x={t.cx}
                  y={t.cy}
                  textAnchor="middle"
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    fill: focused ? 'var(--ink-1)' : 'var(--ink-3)',
                    opacity: dim ? 0.25 : focused ? 1 : 0.7,
                    pointerEvents: 'none',
                    paintOrder: 'stroke',
                    stroke: 'var(--surface-1)',
                    strokeWidth: 3,
                    transition: 'opacity .2s',
                  }}
                >
                  {t.cl.name}
                </text>
              );
            })}

            {/* brush layer on top */}
            <g ref={brushRef} />

            {/* axes */}
            <g transform={`translate(0,${ih})`}>
              <line x1={0} x2={iw} stroke="var(--line-strong)" />
              {xTicks.map((t) => (
                <text key={`xt${t}`} x={x(t)} y={18} textAnchor="middle" className="num" style={{ fontSize: 11, fill: 'var(--ink-3)' }}>
                  {t}
                </text>
              ))}
              <text x={iw} y={36} textAnchor="end" style={{ fontSize: 11, fill: 'var(--ink-2)' }}>
                confidence · mean pLDDT →
              </text>
            </g>
            <g>
              <line x1={0} x2={0} y1={0} y2={ih} stroke="var(--line-strong)" />
              {yTicks.map((t) => (
                <text key={`yt${t}`} x={-10} y={y(t)} textAnchor="end" dominantBaseline="middle" className="num" style={{ fontSize: 11, fill: 'var(--ink-3)' }}>
                  {t.toFixed(1)}
                </text>
              ))}
              <text transform={`translate(${-40},0) rotate(-90)`} x={-ih} textAnchor="start" style={{ fontSize: 11, fill: 'var(--ink-2)' }}>
                ← novelty vs known →
              </text>
            </g>
          </g>
        </svg>
      )}

      {hover && (
        <div
          role="tooltip"
          style={{
            position: 'absolute',
            left: Math.min(hover.x + 10, width - 170),
            top: Math.max(hover.y - 10, 8),
            pointerEvents: 'none',
            background: 'var(--surface-2)',
            border: '1px solid var(--line-strong)',
            borderRadius: 6,
            boxShadow: 'var(--shadow)',
            padding: '8px 10px',
            fontSize: 12,
            minWidth: 150,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{hover.cand.id}</div>
          <Row k="pLDDT" v={hover.cand.pLDDT.toFixed(1)} />
          <Row k="novelty" v={hover.cand.novelty.toFixed(2)} />
          <Row k="scRMSD" v={`${hover.cand.scRMSD.toFixed(2)} Å`} />
          <Row k="ipTM" v={hover.cand.ipTM.toFixed(2)} />
          {hover.cand.liabilities.length > 0 && (
            <div style={{ marginTop: 4, color: 'var(--warn)', fontSize: 11 }}>
              {hover.cand.liabilities.length} liability flag{hover.cand.liabilities.length > 1 ? 's' : ''}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
      <span style={{ color: 'var(--ink-3)' }}>{k}</span>
      <span className="num">{v}</span>
    </div>
  );
}
