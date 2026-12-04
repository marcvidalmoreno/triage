// Ranking engine. A candidate's score is a weighted sum of six "goodness" axes,
// each normalised 0..1 across the batch and direction-aware so higher is always better.
// Contributions (weight × goodness) are kept so the UI can show *why* something ranks.

import type { Candidate } from '../data/mock';

export type AxisKey =
  | 'confidence'
  | 'interface'
  | 'consistency'
  | 'naturalness'
  | 'novelty'
  | 'developability';

export const AXES: { key: AxisKey; label: string; from: string }[] = [
  { key: 'confidence', label: 'Confidence', from: 'pLDDT' },
  { key: 'interface', label: 'Interface', from: 'ipTM' },
  { key: 'consistency', label: 'Self-consistency', from: 'scRMSD' },
  { key: 'naturalness', label: 'Naturalness', from: 'pll' },
  { key: 'novelty', label: 'Novelty', from: 'novelty' },
  { key: 'developability', label: 'Developability', from: 'liabilities' },
];

export type Weights = Record<AxisKey, number>;

export const PRESETS: { id: string; name: string; blurb: string; weights: Weights }[] = [
  {
    id: 'balanced',
    name: 'Balanced',
    blurb: 'A bit of everything.',
    weights: { confidence: 0.25, interface: 0.15, consistency: 0.2, naturalness: 0.1, novelty: 0.15, developability: 0.15 },
  },
  {
    id: 'safe',
    name: 'Safe bets',
    blurb: 'Confident, consistent, clean.',
    weights: { confidence: 0.3, interface: 0.1, consistency: 0.25, naturalness: 0.1, novelty: 0.05, developability: 0.2 },
  },
  {
    id: 'novel',
    name: 'Explore novel',
    blurb: 'Reward distance from known.',
    weights: { confidence: 0.15, interface: 0.1, consistency: 0.15, naturalness: 0.05, novelty: 0.35, developability: 0.2 },
  },
];

export interface Scored {
  id: string;
  score: number; // 0..100
  goodness: Record<AxisKey, number>; // 0..1 per axis
  contrib: Record<AxisKey, number>; // weight × goodness, sums to score/100
  rank: number; // 1-based within the scored set
}

function minmax(xs: number[]) {
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  const span = hi - lo || 1;
  return (x: number) => (x - lo) / span;
}

export function scoreBatch(batch: Candidate[], weights: Weights): Map<string, Scored> {
  const nPL = minmax(batch.map((c) => c.pLDDT));
  const nIP = minmax(batch.map((c) => c.ipTM));
  const nRM = minmax(batch.map((c) => c.scRMSD));
  const nPLL = minmax(batch.map((c) => c.pll));
  const nNOV = minmax(batch.map((c) => c.novelty));
  const nLIA = minmax(batch.map((c) => c.liabilities.length));

  const scored = batch.map((c) => {
    const goodness: Record<AxisKey, number> = {
      confidence: nPL(c.pLDDT),
      interface: nIP(c.ipTM),
      consistency: 1 - nRM(c.scRMSD),
      naturalness: nPLL(c.pll),
      novelty: nNOV(c.novelty),
      developability: 1 - nLIA(c.liabilities.length),
    };
    const contrib = {} as Record<AxisKey, number>;
    let s = 0;
    for (const { key } of AXES) {
      const c2 = (weights[key] ?? 0) * goodness[key];
      contrib[key] = c2;
      s += c2;
    }
    return { id: c.id, score: s * 100, goodness, contrib, rank: 0 };
  });

  scored.sort((a, b) => b.score - a.score);
  scored.forEach((s, i) => (s.rank = i + 1));

  const map = new Map<string, Scored>();
  for (const s of scored) map.set(s.id, s);
  return map;
}

// The single biggest reason a candidate scores where it does (largest contribution),
// and its biggest weakness (lowest goodness among weighted axes). Drives "why" copy.
export function explain(s: Scored, weights: Weights): { strength: AxisKey; weakness: AxisKey } {
  let strength: AxisKey = 'confidence';
  let best = -1;
  for (const { key } of AXES) {
    if (s.contrib[key] > best) {
      best = s.contrib[key];
      strength = key;
    }
  }
  let weakness: AxisKey = 'confidence';
  let worst = 2;
  for (const { key } of AXES) {
    if ((weights[key] ?? 0) > 0.05 && s.goodness[key] < worst) {
      worst = s.goodness[key];
      weakness = key;
    }
  }
  return { strength, weakness };
}
