# Alpine Architect

Single-player ski resort builder in the browser: pick one of five mountains, build pistes, lifts, snow cannons, services and utility networks, then run the season day by day.

Static SPA (React, Vite, TypeScript, Zustand, raw WebGL). No backend, no analytics, no network requests after load.

## Run

```
pnpm install
pnpm dev        # local dev server
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Node 22+. Runs on tablets, laptops and desktops; phones are not supported. Game rules live in `src/lib/` (pure, tested); see `docs/METHOD.md`.

## Deploy

Static build (`pnpm build` → `dist/`), configured in `vercel.json`. Live: https://alpine-architect.vercel.app (`vercel deploy --prod`).

## Status

Release 1 in progress: the logic core (`src/lib/`) is done and tested; UI and renderer come next. See `docs/DECISIONS.md`.
