import type { Candidate } from '../data/mock';
import { CLUSTERS } from '../data/mock';
import type { Scored } from './scoring';

export interface Pick {
  cand: Candidate;
  scored: Scored;
  rationale: string;
}

export function toCSV(picks: Pick[]): string {
  const head = [
    'rank_in_shortlist',
    'id',
    'cluster',
    'score',
    'pLDDT',
    'pTM',
    'ipTM',
    'scRMSD',
    'pll',
    'novelty',
    'length',
    'liabilities',
    'rationale',
  ];
  const rows = picks.map((p, i) =>
    [
      i + 1,
      p.cand.id,
      CLUSTERS[p.cand.cluster].name,
      p.scored.score.toFixed(1),
      p.cand.pLDDT,
      p.cand.pTM,
      p.cand.ipTM,
      p.cand.scRMSD,
      p.cand.pll,
      p.cand.novelty,
      p.cand.length,
      p.cand.liabilities.join('|'),
      csvCell(p.rationale),
    ].join(','),
  );
  return [head.join(','), ...rows].join('\n');
}

function csvCell(s: string): string {
  const needs = /[",\n]/.test(s);
  const e = s.replace(/"/g, '""');
  return needs ? `"${e}"` : e;
}

export function toMarkdown(picks: Pick[]): string {
  const date = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# Send to lab — ${picks.length} candidate${picks.length === 1 ? '' : 's'}`,
    ``,
    `Batch: diffusion-run / 2026-12-01 · exported ${date}`,
    ``,
  ];
  picks.forEach((p, i) => {
    const c = p.cand;
    lines.push(`## ${i + 1}. ${c.id} — ${CLUSTERS[c.cluster].name}`);
    lines.push(
      `score ${p.scored.score.toFixed(1)} · pLDDT ${c.pLDDT} · ipTM ${c.ipTM} · scRMSD ${c.scRMSD} Å · novelty ${c.novelty}` +
        (c.liabilities.length ? ` · liabilities: ${c.liabilities.join(', ')}` : ' · no liability flags'),
    );
    if (p.rationale.trim()) lines.push(``, p.rationale.trim());
    lines.push(``);
  });
  return lines.join('\n');
}

export function download(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
