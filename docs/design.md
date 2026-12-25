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
Thick outline, one refined colour each, small tag (1–4, sized so the number reads easily) on the outline edge. Hover state: thicker + brighter. Colours must pass contrast on both themes (to be tuned in sub-phase 1d).

Starter palette (muted, distinct, also separable by hue for colour-blind players; tags carry the number as a backup):

| Layer | Name | Dark theme | Light theme |
|-------|------|-----------|-------------|
| 1 | Coral | `#F28B82` | `#C8553D` |
| 2 | Amber | `#F2C265` | `#B7791F` |
| 3 | Teal | `#5FBFB0` | `#2A8C7F` |
| 4 | Periwinkle | `#8AA4F0` | `#4A62C2` |

Keys: while a layer is being chosen, either player may press `1`–`4`; while it is being moved, either player may use the arrow keys.

## End of game
- **Win:** the winning line is shown in reverse (each winning cell gets a rounded solid tile in the text colour, inset 6px so it never touches a layer outline, with the mark in the background colour); every other mark dims to about 25%. In each side panel a compact banner replaces everything under the player label: **WIN** (solid, reversed) or **LOSS** (muted). On a forfeit the loser's banner says **FORFEIT**; a draw shows **DRAW** on both.
- **Old (expired) line:** soft tint on the line's cells, plus a note in the declarer's panel. Clears on the next play.
- **Wrong challenge:** "Not a win. N declarations remaining." in the challenger's own panel, fading or clearing on the next play.
- **Declare button:** quiet. Active = gentle solid fill, no heavy outline; inactive = transparent with a hairline border. It must not compete with the board.
- Win-highlight cells sit behind the grid lines and layer outlines.

## Header, modals and cube view
- Header (top-right): **Rules**, **Restart**, **Light/Dark** as small quiet text buttons.
- Modals: centred over a dimmed backdrop; close with X, Esc or a click outside. While one is open the game behind it is inert (clicks and keys blocked).
- **Cube view:** a button near the top of each player's panel ("View cube · 3 left"), available to either player at any time while the game is live; it goes inactive only when that player has no uses left. Opening it uses one of that player's 3 uses; closing does not refund it. The modal draws the four layers in 2:1 isometric projection, spread so they never overlap, layer 1 on top. Each layer has its coloured outline and its tag on the top vertex (the layer's top-left corner, as on the grid), and every cube cell shows the mark the layer reads there.
- **Rules:** renders `content/rules.md`. **Restart:** confirm dialog (Cancel / Restart); restarting also refills both players' cube uses.

## Layout rules
- Grid and buttons **never move**. Prompts and messages occupy reserved space or overlay (no inline insertion).
- Each player's side is one compact block, top to bottom: label, View cube button, Declare victory button ("N left" = declarations remaining; same size as View cube), message (wrong-challenge pop-up or the old-line note; shown directly under the buttons, above the prompt), prompt, layer picker (only while choosing, directly under the prompt). Spacing: 2 units under the label, 1 between the buttons, 2 under the buttons, 1 between prompt and layer picker (1 unit = 0.4rem). Prompts are the same size on both sides; the active side is just brighter. On a forfeit (3 wrong declarations) the winner's panel says "WIN" and the loser's says "FORFEIT". There is no strike counter and no top banner.
- Turn strip: compact, horizontal. Shows past moves with grid refs, the current actor highlighted, and upcoming steps including layer choose/move.
- It must always be obvious whose turn it is and what they must do.

## Mobile
- Grid fills the width. Explore (to prototype in 1i): grid centred, a victory button on each side, as if the phone lies between two players (each side's controls oriented to that player).
- Layer selection on mobile needs a confirm step.

## Components (Phase 1)
Board · LayerOverlay · TurnStrip · DeclareButton · SidePanel (prompt, layer picker, message, cube button, end label) · DirectionArrows · CubeView (isometric, layers spread, labels as on grid, 3 uses/player) · RulesModal (renders `content/rules.md`) · RestartModal · Modal · ThemeToggle.

- **Icons:** all from Lucide (ISC), inlined in `components/Icons.tsx`; no icon dependency.
- **Hard mode:** a "Hard" toggle in the header (filled when on). While a layer is being moved it adds a 2×2 block of round buttons at the layer's centre: turn anticlockwise/clockwise (circular arrows) and flip left-right/top-bottom (dashed mirror line between two triangles). The layer tag is drawn through the layer's orientation, so the number itself turns or mirrors, and it moves to the corner where the layer's own top-left cell now sits. Cube view is unchanged apart from reading through the orientation.

## Open design questions
- Phone-on-table orientation of controls.
- Winning-line highlight style when the line spans several layers.
