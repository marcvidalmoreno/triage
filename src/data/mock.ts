// Mock batch of AI-generated protein candidates.
//
// Metric names and meanings are kept honest against the protein-design
// literature (AlphaFold / RFdiffusion+ProteinMPNN self-consistency workflows):
//   pLDDT   0..100  per-residue predicted confidence (mean over the chain)
//   pTM     0..1    predicted TM-score, global fold confidence
//   ipTM    0..1    interface pTM, confidence at a binding interface
//   scRMSD  Angstrom  self-consistency RMSD: refold the designed sequence,
//                     measure deviation from the intended backbone. Lower = better.
//   pll     per-residue pseudo-log-likelihood from the design model.
//           Less negative = the model finds the sequence more "natural".
//   novelty 0..1    1 - (max sequence identity to nearest known protein).
//           High = far from anything in the databases.
//   liabilities     developability flags (aggregation, deamidation, etc.).
//
// Distributions are per-cluster so the batch has real structure: the classic
// tension between "confident but close to known" and "novel but less certain"
// falls out as a diagonal in (pLDDT, novelty) space.

export type Liability =
  | 'aggregation'
  | 'deamidation'
  | 'oxidation'
  | 'low-solubility'
  | 'glycosylation';

export interface Candidate {
  id: string;
  cluster: number;
  pLDDT: number; // 0..100
  pTM: number; // 0..1
  ipTM: number; // 0..1
  scRMSD: number; // Angstrom, lower better
  pll: number; // per-residue, less negative better
  novelty: number; // 0..1, higher more novel
  length: number; // residues
  liabilities: Liability[];
}

export interface ClusterDef {
  id: number;
  name: string;
  blurb: string;
}

export const CLUSTERS: ClusterDef[] = [
  { id: 0, name: 'Near-known', blurb: 'Close to natural sequences. Safe, well-predicted.' },
  { id: 1, name: 'Novel core', blurb: 'Reworked core, still confident. The interesting middle.' },
  { id: 2, name: 'High-novelty', blurb: 'Far from known proteins. Higher risk, higher reward.' },
  { id: 3, name: 'Compact', blurb: 'Short, tightly folded, low deviation.' },
  { id: 4, name: 'Long-loop', blurb: 'Extended loops. Watch aggregation.' },
  { id: 5, name: 'Fringe', blurb: 'Low confidence, many flags. Mostly rejects.' },
];

// --- seeded PRNG so the batch is stable across reloads ---
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Spec {
  count: number;
  pLDDT: [number, number]; // mean, sd
  novelty: [number, number];
  scRMSD: [number, number]; // median-ish, spread (log-normal)
  length: [number, number];
  liabilityRate: number; // expected flags per candidate-ish
}

// per-cluster specs: pLDDT and novelty intentionally anti-correlated across clusters
const SPECS: Record<number, Spec> = {
  0: { count: 52, pLDDT: [88, 5], novelty: [0.2, 0.1], scRMSD: [0.9, 0.35], length: [120, 25], liabilityRate: 0.3 },
  1: { count: 44, pLDDT: [81, 6], novelty: [0.74, 0.1], scRMSD: [1.5, 0.5], length: [140, 30], liabilityRate: 0.6 },
  2: { count: 28, pLDDT: [72, 8], novelty: [0.9, 0.06], scRMSD: [2.6, 0.9], length: [150, 35], liabilityRate: 1.2 },
  3: { count: 34, pLDDT: [86, 5], novelty: [0.5, 0.11], scRMSD: [0.8, 0.3], length: [78, 15], liabilityRate: 0.4 },
  4: { count: 26, pLDDT: [76, 7], novelty: [0.62, 0.11], scRMSD: [2.1, 0.7], length: [210, 40], liabilityRate: 1.0 },
  5: { count: 16, pLDDT: [61, 9], novelty: [0.85, 0.09], scRMSD: [3.6, 1.1], length: [160, 45], liabilityRate: 1.9 },
};

const ALL_LIABILITIES: Liability[] = [
  'aggregation',
  'deamidation',
  'oxidation',
  'low-solubility',
  'glycosylation',
];

function gaussian(rnd: () => number, mean: number, sd: number): number {
  // Box-Muller
  const u = 1 - rnd();
  const v = rnd();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return mean + z * sd;
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function generateBatch(seed = 42): Candidate[] {
  const rnd = mulberry32(seed);
  const out: Candidate[] = [];
  let n = 0;
  for (const def of CLUSTERS) {
    const s = SPECS[def.id];
    for (let i = 0; i < s.count; i++) {
      n += 1;
      const pLDDT = clamp(gaussian(rnd, s.pLDDT[0], s.pLDDT[1]), 30, 98);
      const novelty = clamp(gaussian(rnd, s.novelty[0], s.novelty[1]), 0.02, 0.99);

      // pTM / ipTM track pLDDT with noise
      const conf = pLDDT / 100;
      const pTM = clamp(conf - 0.03 + gaussian(rnd, 0, 0.05), 0.2, 0.98);
      const ipTM = clamp(conf - 0.12 + gaussian(rnd, 0, 0.08), 0.1, 0.95);

      // scRMSD log-normal, worse when confidence is low
      const base = s.scRMSD[0] * (1 + (0.85 - conf) * 1.4);
      const scRMSD = clamp(Math.exp(Math.log(Math.max(0.3, base)) + gaussian(rnd, 0, s.scRMSD[1] * 0.4)), 0.3, 9);

      // pseudo-log-likelihood: less negative when near-known / confident
      const pll = clamp(-2.6 + conf * 1.4 - novelty * 0.8 + gaussian(rnd, 0, 0.15), -3.2, -0.6);

      const length = Math.round(clamp(gaussian(rnd, s.length[0], s.length[1]), 40, 320));

      const liabilities: Liability[] = [];
      for (const l of ALL_LIABILITIES) {
        if (rnd() < s.liabilityRate / ALL_LIABILITIES.length) liabilities.push(l);
      }

      out.push({
        id: `DES_${String(n).padStart(4, '0')}`,
        cluster: def.id,
        pLDDT: round(pLDDT, 1),
        pTM: round(pTM, 2),
        ipTM: round(ipTM, 2),
        scRMSD: round(scRMSD, 2),
        pll: round(pll, 2),
        novelty: round(novelty, 2),
        length,
        liabilities,
      });
    }
  }
  return out;
}

function round(x: number, d: number) {
  const f = 10 ** d;
  return Math.round(x * f) / f;
}

// A few real public structures to wire into the Mol* inspect view later.
export const REFERENCE_PDB = ['1UBQ', '1CRN', '1LYZ', '4HHB', '6VXX'];
