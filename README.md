# 4DXO

A minimalist web game for two players: noughts and crosses in four dimensions, played on a flat 11×11 grid with four sliding 4×4 layers that form a cube. Desktop and mobile.

**Status:** in development. Engine (1a–1c) is done with tests; web app through 1h (modals & cube view) is built and awaiting manual checks. Next: 1i (mobile layout & polish). See [docs/phases.md](docs/phases.md).

## Docs
| File | Purpose |
|------|---------|
| [docs/rules.md](docs/rules.md) | Developer rules spec, the source of truth for the engine |
| [docs/design.md](docs/design.md) | Visual and UX spec |
| [docs/architecture.md](docs/architecture.md) | Stack, repo layout, engine API sketch |
| [docs/phases.md](docs/phases.md) | Roadmap, Phase 1 sub-phases and the Phase 2 plan, each step with an acceptance test |
| [docs/deploy.md](docs/deploy.md) | Deploy checklist: personal GitHub repo, Pages, 4DXO.com, Supabase |
| [docs/decisions.md](docs/decisions.md) | Decision log and open questions |
| [content/rules.md](content/rules.md) | Player-facing text shown in the in-game rules modal |
| [docs/archive/original-brief.md](docs/archive/original-brief.md) | The original brief, kept unedited |
| [docs/archive/phase2-initial-thoughts.md](docs/archive/phase2-initial-thoughts.md) | Original Phase 2 write-up, kept unedited |

## Layout
- `packages/engine/`: pure TypeScript rules engine and tests
- `apps/web/`: Vite + React app
- `content/`: player-facing copy

## Workflow
Rule change: edit `docs/rules.md`, then the test, then the code, then `content/rules.md`. Log notable choices in `docs/decisions.md`.
