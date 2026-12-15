# Architecture & stack

## Stack (Phase 1)
- **TypeScript** everywhere. **Vite + React** for the UI. **Vitest** for unit tests. No browser-test tooling: UI is verified manually by the user (see CLAUDE.md).
- Static build → GitHub Pages (`base` set in `vite.config.ts`).
- State: a reducer (`useReducer`) wrapping the engine; no state library.
- Styling: plain CSS with variables (no CSS framework) to keep the minimalist look controllable. Cube view: SVG isometric projection (decided in 1h; no three.js).

## Why this suits Phase 2
The **rules engine is a pure TypeScript package with no DOM/React dependency**: `reduce(state, action) → state`, serialisable state, no clocks or randomness inside (declaring needs no timer). In Phase 2 the same package can run on a small authoritative server (e.g. Cloudflare Workers + Durable Objects, or a tiny WebSocket service) so clients can't cheat; the UI only swaps its local dispatcher for a network one. Hosting/security choice is deferred to Phase 2 exploration.

## Layout
```
4DXO/
├─ README.md
├─ content/rules.md            # player-facing rules text (edit freely; rendered in modal)
├─ docs/
│  ├─ rules.md                 # dev spec of rules (source of truth for engine)
│  ├─ design.md                # visual/UX spec
│  ├─ architecture.md          # this file
│  ├─ phases.md                # roadmap, sub-phases + acceptance tests
│  ├─ decisions.md             # decision log (ADR-lite)
│  └─ archive/original-brief.md
├─ packages/engine/            # pure TS rules engine + tests
└─ apps/web/                   # Vite + React app
```
npm workspaces; the web app imports `@4dxo/engine`.

## Engine API sketch
- `types.ts` – `Player`, `Mark`, `Cell`, `LayerPos`, `GameState`, `Action`
- `geometry.ts` – cube↔grid mapping, the 76 lines
- `game.ts` – `newGame()`, `reduce()`, step schedule (`place | choose | move`), per-player claims, strikes and results
- `geometry.ts` also holds layer orientation (Hard mode): `LayerPos.orient` is an optional 2×2 matrix, absent = upright. `cubeToGrid` reads through it; `transformLayer` composes a turn or flip on top. `GameState.hard` and the `setHard` action gate the four transform moves (`rotcw`, `rotccw`, `flipx`, `flipy`).
- `game.ts` also holds `cubeUses` in state (`cube` action, `CUBE_USES`), and `replay(actions)` to rebuild a game from its action log. State and actions are plain JSON.
- `win.ts` – line completion, "includes mark", "newly formed" comparisons

## Docs policy
Rule change → edit `docs/rules.md` first, add/adjust test, then code, then `content/rules.md` wording. Log notable choices in `docs/decisions.md`.
