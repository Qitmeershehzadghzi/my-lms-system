# AGENTS.md

## Project conventions

- Plain JavaScript (ESM) with React 19 and Vite.
- Routing uses `react-router-dom` — all routes are defined in one place:
  `src/routes/AppRoutes.jsx`. Page components live in `src/pages/` and are
  organized by role (student / teacher / parent).
- Start the dev server with `npm run dev` — it runs on http://localhost:5173.
- The `@` import alias points to `./src` (configured in `vite.config.js`).
- Keep commit history linear and avoid force-pushing or rewriting published history.
