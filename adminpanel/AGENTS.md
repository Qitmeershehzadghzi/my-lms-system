# AGENTS.md

## Project conventions

- Plain JavaScript (ESM) with React 19 and TanStack Start.
- Start the dev server with `npm run dev` — it runs on http://localhost:5173.
- The generated route tree lives at `src/routeTree.gen.js`. Do not edit it by
  hand — the router plugin regenerates it from `src/routes/`.
- The `@` import alias points to `./src` (configured in `vite.config.js`).
- Keep commit history linear and avoid force-pushing or rewriting published history.
