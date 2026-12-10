# Rules & gameplay spec (source of truth for the engine)

This is the *developer-facing* spec. Player-facing wording lives in [`content/rules.md`](../content/rules.md).
Every rule here should map to at least one engine test (see [phases.md](phases.md)).

## 1. Board
- Grid: 11×11. Columns A–K (left→right), rows 1–11 (top→bottom). Reference code e.g. `F6`.
- Cells hold nothing, `X` or `O`. Marks never move and are never removed.

## 2. Layers
- 4 layers, each a 4×4 window onto the grid, numbered 1 (top of cube) to 4 (bottom). Order is fixed.
- Start positions (top-left cell of each layer, 0-indexed col,row): L1 (1,1), L2 (6,1), L3 (1,6), L4 (6,6). One-cell margin to edges, one-cell gap between.
- Layers may overlap each other; they cannot rotate and cannot leave the grid (Phase 1).
- A layer *reads* the 16 grid cells under it. Moving a layer changes which cells it reads; marks stay put.

## 3. The cube
Cube cell `(x, y, z)`, each 0–3, maps to grid cell `(layer[z].col + x, layer[z].row + y)`.
Because layers can overlap, one grid mark can be read at several cube positions.

## 4. Lines
A line is 4 cube cells in a straight line in any of the 13 directions of a 4×4×4 cube: rows, columns, pillars, face diagonals and the 4 space diagonals. There are **76** lines.
A line is *complete for a symbol* when all 4 of its cube cells read that symbol.
If layer overlap makes two cells of one line read the *same* grid cell, the line still counts (reads are per layer). Decided, see decisions.md.

## 5. Turn sequence
- Players alternate placing marks, P1 (X) first, always (fixed). Mark *n* is placed by P1 if *n* is odd, P2 if even. Marks are counted across the whole game.
- **After every 7th mark** (7, 14, 21, …) play pauses for a layer move:
  1. The player who did **not** place that 7th mark **chooses** a layer.
  2. The player who **did** place it **moves** the chosen layer one cell (up, down, left or right).
- Then marks resume, alternating as normal (so the player who chose places the next mark).
- Choosing and moving swap automatically: after mark 7 P2 chooses and P1 moves, after mark 14 P1 chooses and P2 moves, and so on. There is no "round" concept; it falls out of the alternation.
- Placement: any empty cell, inside or outside layers.
- Choose/move are a single uninterrupted step pair: no marks in between.
- Blocked directions (would leave the grid) are not offered.
- Overlapping layers on a move: allowed.

## 5a. Hard mode (optional)
- A table-wide toggle in the top bar, changeable at any time by either player and kept on restart. Off by default. Not part of the player-facing rules text.
- When on, the mover may, instead of sliding the chosen layer one cell, **turn** it 90° (clockwise or anticlockwise) or **flip** it (mirror left-right, or top-bottom). The layer stays in the same 4×4 window of the grid.
- The layer's cube cells are read through its orientation, so a turn or flip changes which grid cell each cube cell reads. Orientations stack, and a slide keeps the layer's orientation. Turning and flipping are never blocked by the grid edge.
- A turn or flip is a layer move in every other respect: it ends the move step, and both players get a move claim (§6). Lines are compared by the set of grid cells they read, so a line that merely persists is not new.
- Cube view reads through the orientation as normal.

## 6. Declaring victory
There is no timer. A player may declare victory **at any time**, including during the opponent's turn. Each player has one *claim*, their most recent **play**. A play is a mark, a layer choice, or a layer move (the mover's own move).
- **Mark claim:** set when the player places a mark. A declaration is a win if some line complete for the declarer's symbol **includes that mark** (any of its 4 cube cells reads that grid cell).
- **Move claim:** set for **both** players when a layer is moved. A declaration is a win if some line complete for the declarer's symbol **did not exist before that move**. "Existed" is compared by the set of *grid cells* the line reads, so a line that merely persists is not new.
- **A player's own next play replaces their claim.** A mark sets a mark claim; a layer choice leaves them with no claim; their own layer move sets a move claim. The opponent's plays never touch it, so a placer can still declare after the opponent replies. A move claim therefore lasts for each player until that player's next play.
- Layers cannot change between a player's mark and that player's next play (only the player's own move changes them, and that is a play), so claims are judged on the current layers and no snapshots are needed.
- **Win:** the declaration is a win. The game ends.
- **Expired win:** the declaration is not a win under the claim, but the declarer's symbol has a complete line on the current layers anyway. It is **not a strike**. The game continues. The line is shown softly highlighted with a note to the declarer ("The line was not created on your most recent play. The win doesn't count. Continue playing."). The highlight and note clear when the next play of any kind is made.
- **Strike:** the declarer's symbol has no complete line at all. 1 strike. 3 strikes = forfeit.
- **One declaration per play:** after a strike or an expired win, that player's Declare button is inactive until they make their next play. A valid win ends the game, so there is nothing to lock.
- There is no *voiding*: marks are never removed (§1).

## 7. End states
- Win: declared and valid. The winning line is shown in reverse (solid, dark on light) and every other mark is dimmed; each player's panel shows WIN or LOSS.
- Forfeit: 3rd strike. The forfeiting player's panel shows LOSS, the other WIN.
- Draw: all 121 cells filled with no winner. Both panels show DRAW.
- Restart: with confirmation; P1 (X) always starts.

## 8. Engine notes
The engine has no clock. `declare(player)` takes no timestamp, and there are no declaration windows. State holds `claims[player]` (a mark cell, a layer position from before a move, or none), `locked[player]` (set by a strike or expired win, cleared by that player's next play) and `expired` (the last expired declaration, cleared by any play). Phase 2 servers need no time synchronisation for declarations.

If the 121st mark fills the grid the game is a draw, but its placer may still declare: a valid claim turns the draw into a win. An invalid declaration while the result is a draw is ignored (no strike).
