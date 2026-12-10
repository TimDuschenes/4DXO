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
A round is 14 marks, then repeats. Players alternate marks (P1 = X always starts; fixed).

| # | Actor | Action |
|---|-------|--------|
| 1–7 | P1 / P2 alternating | Place marks 1–7 (P1 places the 1st, 3rd, 5th, 7th) |
| 8 | P2 | **Choose** a layer |
| 9 | P1 | **Move** it (direction) |
| 10–16 | P2 / P1 alternating | Place marks 8–14 (P2 places the 4th O first) |
| 17 | P1 | **Choose** a layer |
| 18 | P2 | **Move** it |
| → | | Repeat from 1 |

- Placement: any empty cell, inside or outside layers.
- Choose/move are a single uninterrupted step pair: no marks in between.
- Blocked directions (would leave the grid) are not offered.
- Overlapping layers on a move: allowed.

## 6. Declaring victory
- **After a mark:** the placer may declare within **5 s** (opponent may still play in the window; if the declaration is valid the opponent's mark is void).
- **After a layer move:** either player may declare within 5 s. If both declare validly, first declaration wins.
- **Valid after a mark:** a line complete for the declarer's symbol that **includes the mark just placed** (any of its 4 cube cells reads that grid cell).
- **Valid after a layer move:** any line complete for the declarer's symbol that **did not exist before the move**. "Existed" is compared by the set of *grid cells* the line reads, so a line that merely persists is not new.
- Invalid declaration = 1 strike. 3 strikes = forfeit.
- Window expiry disables the button; the game continues. Undeclared lines are not remembered *except* via the "existed before" rule above.

## 7. End states
- Win: declared and valid. Winning line is highlighted; grid stays interactive for viewing (not for play).
- Forfeit: 3rd strike.
- Draw: all 121 cells filled with no winner.
- Restart: with confirmation; P1 (X) always starts.

## 8. Engine timing note
The 5 s window is a *UI/session* concern, but the engine models it as explicit states (`awaitingDeclaration`) and accepts `declare(player, timestamp)` / `expireWindow()` events so it stays deterministic and server-portable for Phase 2.
