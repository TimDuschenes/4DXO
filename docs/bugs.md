# Bugs log

Known issues and environment problems. Add newest at the top.

| Date | Issue | Status | Notes |
|------|-------|--------|-------|
| 2026-12-14 | Mobile: page behind an open modal (rules, restart, cube) scrolls | Resolved 2026-12-14 | `Modal` now sets `data-modals` on `<html>` while open; CSS freezes page overflow and contains overscroll. Verified on a phone. Related fixes: hover styles now gated behind `(hover: hover)` (sticky touch hover), and the modal focuses the dialog, not the X (stray focus ring on first open). |
| 2026-12-14 | Mobile: users don't understand the timeline (turn strip) | Fix applied, unverified | Replaced by `TurnStatus`: large centre prompt, small 'Last turn: …' left, 'Layer move in N turns' right (hidden on layer steps). Old strip is in a Game history modal (header icon). User to verify. |
| 2026-12-14 | Mobile: users unclear whose turn it is, especially during layer selection | Fix applied, unverified | Prompt moved out of the player column into the centre status line. Player columns are now bordered panels (active one has a solid border) so each player's Declare button is clearly theirs. User to verify. |
| 2026-12-14 | Small screens: view cube and declare victory buttons are out of sight and need scrolling | Open (deferred to 2h design pass) | Idea: collapse the header further on mobile. Online games also need somewhere to show the opponent's name. |
| 2026-11-29 | Win / expired-win highlight styling still looks off | Open (design revisit) | Fill spilled past layer outlines and rounded corners; fixed by removing the cell-margin overshoot (borders now right/bottom only) and drawing the highlight as a rounded tile inset in each cell (`.cell.win::before`, now `inset: 6px`, radius 6px). Still doesn't look right. Come back to it: try a different radius/inset, ring plus bold marks (no fill), or squaring the layer corners. Expired-win tint has no border. |
| 2026-11-28 | Switching light/dark mid-game made marks vanish or turn invisible in some cells; toggling again restored them | Fix applied, unverified | Not reproduced (no browser per CLAUDE.md), so the cause is a guess: a stale repaint of the SVG marks, whose `currentColor` stroke depends on inherited colour. Marks now stroke from `var(--text)` directly, and the board remounts on every theme switch. User to verify; reopen if marks still vanish. |
| 2026-11-24 | Mobile: X and O marks flash grey for about a second before the placed move registers | Open | Seen on a touch device. Not yet investigated (possibly the hover ghost or tap highlight showing before the click settles). |
| 2026-11-19 | Updating Node in this project "crashes" | Resolved 2026-11-24 | Cause was a network 403, not Node. Gone on VPN. Project now pinned to Node 26 (`.nvmrc`, `engines`). |

## To check in 1f (layer move UI)
- Layer tags straddle each outline's top-left corner (`.layer-tag`, -0.65rem offset). Verify they aren't clipped or cramped when a layer is moved to the grid's top-left edge (col 0 / row 0).
