# Architecture & stack

## Stack (Phase 1)
- **TypeScript** everywhere. **Vite + React** for the UI. **Vitest** for unit tests. No browser-test tooling: UI is verified manually by the user (see CLAUDE.md).
- Static build → GitHub Pages (`base` set in `vite.config.ts`).
- State: a reducer (`useReducer`) wrapping the engine; no state library.
- Styling: plain CSS with variables (no CSS framework) to keep the minimalist look controllable. 3D cube view: CSS 3D transforms or SVG isometric projection (decide in 1h; avoid three.js weight).

## Why this suits Phase 2
The **rules engine is a pure TypeScript package with no DOM/React dependency**: `reduce(state, action) → state`, serialisable state, no clocks or randomness inside. In Phase 2 the same package can run on a small authoritative server (e.g. Cloudflare Workers + Durable Objects, or a tiny WebSocket service) so clients can't cheat; the UI only swaps its local dispatcher for a network one. Hosting/security choice is deferred to Phase 2 exploration.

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
- `game.ts` – `newGame()`, `reduce()`, phase machine (`placing | choosingLayer | movingLayer | awaitingDeclaration | ended`)
- `win.ts` – line completion, "includes move", "newly formed" comparisons

## Docs policy
Rule change → edit `docs/rules.md` first, add/adjust test, then code, then `content/rules.md` wording. Log notable choices in `docs/decisions.md`.
