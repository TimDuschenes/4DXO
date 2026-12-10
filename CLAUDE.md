# 4DXO

Two-player 4D noughts and crosses on an 11×11 grid with four sliding 4×4 layers. See [README.md](README.md) for the doc map.

## Working rules (token-light build)
- **No screenshots, no browser automation, no dev servers or builds-for-preview unless the user asks.** The user verifies all UI work themselves via a live link.
- Verification by Claude is limited to engine unit tests (Vitest, no browser), run only when relevant, with quiet output. Type-checking is fine.
- After UI changes, say briefly what to look at; don't try to confirm it visually.
- Keep replies short. Don't re-read docs already in context.

## Stack
TypeScript, Vite + React, Vitest. Plain CSS variables. Static build for GitHub Pages. npm workspaces: `packages/engine` (pure TS rules engine, no DOM) and `apps/web`. Details in [docs/architecture.md](docs/architecture.md).

## Docs policy
Known issues: `docs/bugs.md`. Rules spec is `docs/rules.md` (source of truth). Rule change: spec, then test, then code, then `content/rules.md`. Log decisions in `docs/decisions.md`.
