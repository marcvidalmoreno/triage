# Triage

A calm review workspace for AI-designed proteins. A design model proposes hundreds of candidates; a scientist must decide which few go to the lab. Triage turns that decision into a picture: confidence against novelty, with clusters as territories and a ranked table underneath.

![The property landscape: clusters, brushing and the ranked table](docs/screenshot.png)

**Live:** https://triage-kappa-dusky.vercel.app (mock data: metric names and directions are real, the numbers are illustrative)

## What's in it
- **Explore:** the property landscape (x = mean pLDDT, y = novelty), cluster rail, rank-by presets, live summary of what is in view.
- **Compare** and **Shortlist** views, with the 3D structure in Mol\*.
- `DECISIONS.md` explains every call: metric honesty, why points are neutral ink, the palette.

## Run it
```bash
npm install
npm run dev
```
`npm run build` type-checks and builds into `dist/`.

## Stack
React 19, TypeScript, Vite, D3, Mol\* (code-split), Sass.

Made with Claude Code. Author: Marc Vidal Moreno, UX designer and frontend developer.
