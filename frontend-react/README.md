# AI Market Intelligence Agent (AMIA) — Frontend

React 19 + Vite 8 Obsidian-Zinc client for **AI Market Intelligence Agent (AMIA)**.

## Scripts

```bash
npm install         # Install dependencies
npm run dev         # Start Vite dev server (proxies /api/v1 -> http://localhost:5000)
npm test            # Run 78 Node test suites (165 SSR, RBAC, contrast & geometry tests)
npm run lint        # Run oxlint across src/ (0 errors)
npm run build       # Build production bundle into dist/
npm run preview     # Preview production bundle locally
```

## Environment Variables

Copy `.env.example` to `.env` only when deploying the frontend on a separate origin (for example, Cloudflare Pages):

```env
VITE_API_BASE_URL=
```

Leave blank in local development to use the Vite `/api/v1` proxy.

## Architecture Highlights

- **Deterministic SSR & Zero-Flash Reveals:** Landing components and modals avoid unguarded time/random hydration mismatches.
- **WCAG AA Obsidian-Zinc Design System:** Centralized design tokens in `src/styles/variables.css` (`#09090b` canvas, `#111113` surfaces, `#9494a0` AA muted ink, `prefers-reduced-motion` support, and `360px+` mobile layouts).
- **Strict CSS Isolation:** Public landing page styles live exclusively under `.lp-*` in `src/styles/landing.css`.
