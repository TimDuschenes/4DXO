# Design spec

## Feel
Clean, elegant, minimal — NYT Games. Uncluttered.

## Themes
- **Dark (default).**
- **Light:** warm tonal background, never glaring white.
- Theme tokens live in `apps/web/src/styles/tokens.css` (CSS variables); toggle sets `data-theme` on `<html>`.

## Grid
Faint, thin, low-contrast lines. Tiny coordinate labels (A–K, 1–11). Hover shows a ghost X/O for the current player.

## Layers
Thick outline, one refined colour each, small tag (1–4) on the outline edge. Hover state: thicker + brighter. Colours must pass contrast on both themes (to be tuned in sub-phase 1d).

Starter palette (muted, distinct, also separable by hue for colour-blind players; tags carry the number as a backup):

| Layer | Name | Dark theme | Light theme |
|-------|------|-----------|-------------|
| 1 | Coral | `#F28B82` | `#C8553D` |
| 2 | Amber | `#F2C265` | `#B7791F` |
| 3 | Teal | `#5FBFB0` | `#2A8C7F` |
| 4 | Periwinkle | `#8AA4F0` | `#4A62C2` |

Keys: `A` declares for Player 1, `L` for Player 2; the buttons can also be clicked with the mouse.

## Layout rules
- Grid and buttons **never move**. Prompts, victory text and strike notices occupy reserved space or overlay (no inline insertion).
- Turn strip: compact, horizontal. Shows past moves with grid refs, the current actor highlighted, and upcoming steps including layer choose/move.
- It must always be obvious whose turn it is and what they must do.

## Mobile
- Grid fills the width. Explore (to prototype in 1i): grid centred, a victory button on each side, as if the phone lies between two players (each side's controls oriented to that player).
- Layer selection on mobile needs a confirm step.

## Components (Phase 1)
Board · LayerOverlay · TurnStrip · DeclareButton (+ countdown, strikes) · ActionPrompt · DirectionArrows · CubeViewModal (isometric, layers spread, labels as on grid, 3 uses/player) · RulesModal (renders `content/rules.md`) · RestartModal · ThemeToggle · VictoryBanner (non-blocking).

## Open design questions
- Phone-on-table orientation of controls.
- Winning-line highlight style when the line spans several layers.
