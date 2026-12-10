# Phases & sub-phases

## Project phases
1. **Phase 1** – local two-player, in-browser, static hosting.
2. **Phase 2** – two remote players, join code, names, cheap secure hosting, possibly expandable grid.
3. **Phase 3** – lobby / matchmaking.

## Phase 1 sub-phases
Each sub-phase is done only when its acceptance test passes.
- **1a–1c:** automated Vitest unit tests (no browser). Claude runs these.
- **1d–1i:** manual checklists, run by the user in the browser via the live link. Claude does not screenshot, automate a browser or start servers; it ends each UI sub-phase by listing the checks to do.

| # | Sub-phase | Acceptance test |
|---|-----------|-----------------|
| 1a | **Geometry & layers** – coordinates (A–K/1–11), layer start positions, cube↔grid mapping, 76 lines | Unit tests: exactly 76 lines; each has 4 distinct cube cells; initial layer origins correct; mapping round-trips after moving a layer |
| 1b | **Win detection** – complete-line check, "includes this move", "newly formed after layer move" | Unit tests: hand-built boards for a row, pillar, face diagonal, space diagonal each win; line not including the move is rejected; pre-existing line not counted after a move; overlap case: a line counts even when two of its cells read the same grid cell |
| 1c | **Game state machine** – 14-step turn cycle, blocked directions, strikes, 5 s window as events, draw, restart | Unit tests: scripted 28-step game follows the table in rules.md; chooser/mover alternate; edge-blocked moves rejected; 3rd strike forfeits; opponent mark voided on valid declaration; full board = draw |
| 1d | **Static UI shell** – app scaffold, tokens, dark/light, grid + labels + layer outlines rendered from state | Manual: page loads; 121 cells with A–K / 1–11 labels; 4 coloured layers at the correct cells (L1 top-left, L2 top-right, L3 bottom-left, L4 bottom-right); theme toggle works and persists on reload; dark is default; no horizontal scroll at desktop width or a ~390 px window |
| 1e | **Placement & turn strip** – click to place, ghost hover, turn strip with history and upcoming steps | Manual: 7 alternating clicks place X/O correctly; ghost mark shows on hover; occupied cell rejects; strip shows refs and highlights the current player; grid and buttons never shift position |
| 1f | **Layer choose/move UI** – prompt, layer hover, direction arrows, mobile confirm | Manual: after mark 7 the right player is prompted; clicking a layer then an arrow moves it; edge layers show only legal arrows; narrow/mobile window asks for confirmation; grid does not shift; chooser and mover swap on the next cycle |
| 1g | **Declaration & end states** – buttons, countdown, keyboard keys, strikes, win highlight, non-blocking banner | Manual: valid declare wins and highlights the line; wrong declare adds a strike; 3 strikes forfeits; after 5 s the button disables; `A` and `L` keys work; opponent's quick move is voided on a valid declare; banner doesn't block or shift the grid |
| 1h | **Modals & cube view** – isometric cube (3 uses/player), rules (from `content/rules.md`), restart confirm | Manual: cube opens 3× per player then disables, closes by X and outside click, labels match the grid; rules modal shows `content/rules.md` text; restart resets only after confirming |
| 1i | **Mobile layout & polish** – phone-on-table layout exploration, a11y, GitHub Pages deploy | Manual: two people playtest on a real phone; Lighthouse a11y ≥ 90 (run by user); Pages URL loads and a full game completes |

1a–1c need no browser and can be built and tested first, which keeps the rules honest before any UI exists.
