# Triage — decisions log

Short, honest record of the calls made. "Design that survives engineering", so the
reasoning lives next to the code.

## Metric honesty (verified against the protein-design literature)

These are mock numbers, but the names and directions are real so the UI doesn't lie:

| Metric | Range | Better | Notes |
|---|---|---|---|
| pLDDT | 0–100 | higher | Per-residue predicted confidence (AlphaFold). We show the chain mean. |
| pTM | 0–1 | higher | Global fold confidence. |
| ipTM | 0–1 | higher | Interface pTM — confidence at a binding interface. |
| scRMSD | Å | lower | Self-consistency: refold the designed sequence, measure deviation from the intended backbone (RFdiffusion→ProteinMPNN→refold workflow). |
| pll | per-residue | higher (less negative) | Pseudo-log-likelihood from the design model; "how natural" the sequence looks. |
| novelty | 0–1 | context | 1 − (max sequence identity to nearest known protein). High = far from databases. |
| liabilities | flags | fewer | Developability: aggregation, deamidation, oxidation, low solubility, glycosylation. |

Flagged for review with a domain expert before any real use:
- **pll scale** is model-specific; the absolute numbers here are illustrative, not calibrated.
- **novelty** is modelled here as sequence-identity distance only; structural novelty (vs. known folds) is a different axis a real tool would likely add.
- Whether to show **pTM vs ipTM** depends on whether the target is a binder (interface) or a monomer.

## Hero screen: property landscape (direction A + C)

- **x = mean pLDDT (confidence), y = novelty.** The single most important decision a
  scientist makes — "safe and confident" vs "novel and risky" — is literally a diagonal
  on this plot. The trade-off is spatial, not buried in a table.
- **Clusters folded in as territories, not a separate view.** Each cluster is a soft
  contour over the same space. By default they're outline-only (a topographic read) so
  six translucent fills never pile into colour soup; the focused cluster alone gets a fill.
- **Points are neutral ink, not coloured by cluster.** A scatter coloured by 6–8 categories
  fails colourblind separation (dataviz `--pairs all` caps categorical hue at ~3). Identity
  is carried by the labelled territory and by the cluster rail, so colour never does the work
  alone. Selection brings in the one accent (indigo).
- **Brush to narrow.** Drag a region; the summary recomputes medians live. Low cognitive
  load — you're reasoning about a shape, not reading 200 rows.

## Palette / type — Anthropic flavor (VoltAgent awesome-design-md)

Visual direction is the Anthropic `DESIGN.md` from VoltAgent's awesome-design-md
(third-party analysis, not affiliated with Anthropic). Applied faithfully:

- **Ivory canvas `#faf9f5`, oat surfaces (`#f5f4ed` / `#e8e6dc`), ink text `#141413`.** Depth from tone steps + hairlines (`#dedcd1`), never shadows.
- **No brand hue in the chrome.** The DESIGN.md reserves colour for the "collage artwork". Here the *data is the artwork*: cluster hues live only on the landscape; everything else is ivory/oat/ink. Selection and interactive states are **ink**, not a hue.
- **Type:** Inter (sans, UI), Source Serif 4 (serif, reading), JetBrains Mono (uppercase index labels) — the DESIGN.md's named substitutes for Anthropic Sans/Serif/Mono. The signature move (bold sans lead phrase flowing into a serif sentence) is used on the landscape subtitle; section labels and the batch meta are mono uppercase; the big "in view" count is serif.
- **Cluster hues** are still dataviz categorical slots 1–6, validated (adjacent CVD ΔE ≥ 8, normal-vision ≥ 15). Identity is carried by labelled territories + the rail, so colour never does the work alone (satisfies the contrast-relief rule).
- One functional status hue (warm clay `#a3482a`) for liability flags only — a signal, never decoration.

## The full loop (built)

1. **Explore** — landscape (brush) + cluster rail + ranked table, stacked so brushing/focus re-filters the table live.
2. **Rank** — a weighted composite score (`lib/scoring.ts`): six goodness axes normalised across the batch, steered by three presets (Balanced / Safe bets / Explore novel). This is the Cradle "co-optimise what you care about" idea. Score shown as a single ink bar; the drawer shows per-axis contribution so the ranking is never a black box.
3. **Inspect** — right drawer: Mol* 3D cartoon, a plain-language "why it ranks here" (strength/weakness from the scorer), axis breakdown, raw metrics, add-to-compare / add-to-shortlist.
4. **Compare** — 2–3 side by side as an aligned matrix; best value per row is marked.
5. **Shortlist** — picks with an editable one-line rationale each; export **CSV** (data) and **Markdown** (rationale) for the lab.

### 3D structures (honest note)
The proxy blocks RCSB/PDBe/AlphaFold, so four small public structures (1A8O, 2BEG, 1LCD, 2XHE, via a GitHub mirror) are **bundled** in `public/structures` and mapped to candidates by size. They are **illustrative stand-ins** — the candidates are mock, so no real backbone corresponds to them. The inspector labels them as such.

## Open / next

- Dark mode (tokens ready; dark steps still to validate against the dark surface — the DESIGN.md also ships a dark/ink treatment).
- Keyboard: brush is mouse-only; add rubber-band via keyboard + roving focus on points, and arrow-key nav in the table.
- Code-split Mol* (it dominates the ~3.9 MB bundle) behind the Inspect drawer with `React.lazy`.
- Weighted score is illustrative; real weights/axes would be set with a domain expert, and novelty direction is a preference not a quality.

## Decided without being asked (with reasons)
- **IBM Plex Sans via Google Fonts CDN** — fast to wire; self-host before any real deploy.
- **Contour outlines instead of filled hulls by default** — filled overlaps were muddy.
- **Seeded batch (seed 42)** — stable view across reloads while developing.
- **Viewport-locked layout (no page scroll)** — an instrument panel, not a document.
