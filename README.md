# 4DXO

A minimalist web game for two players: noughts and crosses in four dimensions, played on a flat 11×11 grid with four sliding 4×4 layers that form a cube. Desktop and mobile.

**Status:** planning complete, no code yet. Next step is sub-phase 1a (geometry & layers).

## Docs
| File | Purpose |
|------|---------|
| [docs/rules.md](docs/rules.md) | Developer rules spec, the source of truth for the engine |
| [docs/design.md](docs/design.md) | Visual and UX spec |
| [docs/architecture.md](docs/architecture.md) | Stack, repo layout, engine API sketch |
| [docs/phases.md](docs/phases.md) | Roadmap and Phase 1 sub-phases, each with an acceptance test |
| [docs/decisions.md](docs/decisions.md) | Decision log and open questions |
| [content/rules.md](content/rules.md) | Player-facing text shown in the in-game rules modal |
| [docs/archive/original-brief.md](docs/archive/original-brief.md) | The original brief, kept unedited |

## Layout
- `packages/engine/`: pure TypeScript rules engine and tests
- `apps/web/`: Vite + React app
- `content/`: player-facing copy

## Workflow
Rule change: edit `docs/rules.md`, then the test, then the code, then `content/rules.md`. Log notable choices in `docs/decisions.md`.
