import { GRID_SIZE, LINES, cubeToGrid } from './geometry';
import type { Board, GridCell, Layers, Line, Mark } from './types';

export function emptyBoard(): Board {
  return Array.from({ length: GRID_SIZE }, () => Array<Mark | null>(GRID_SIZE).fill(null));
}

/** Returns a new board with `mark` placed at `cell`. */
export function withMark(board: Board, cell: GridCell, mark: Mark): Board {
  return board.map((r, y) => (y === cell.row ? r.map((v, x) => (x === cell.col ? mark : v)) : r));
}

/** Grid cells a line reads under the given layers. */
export function lineGridCells(layers: Layers, line: Line): GridCell[] {
  return line.map((c) => cubeToGrid(layers, c));
}

/** Order-independent identity of a line by the set of grid cells it reads. */
export function lineKey(layers: Layers, line: Line): string {
  const ids = lineGridCells(layers, line).map((g) => g.row * GRID_SIZE + g.col);
  return [...new Set(ids)].sort((a, b) => a - b).join(',');
}

/** All lines whose 4 cube cells read `mark`. Overlap-duplicated reads still count. */
export function completeLines(board: Board, layers: Layers, mark: Mark): Line[] {
  return LINES.filter((line) =>
    lineGridCells(layers, line).every((g) => board[g.row]![g.col] === mark),
  );
}

/** Valid after a mark: complete lines of `mark` that read the just-placed cell. */
export function winningLinesAfterMark(
  board: Board,
  layers: Layers,
  mark: Mark,
  placed: GridCell,
): Line[] {
  return completeLines(board, layers, mark).filter((line) =>
    lineGridCells(layers, line).some((g) => g.col === placed.col && g.row === placed.row),
  );
}

/**
 * Valid after a layer move: complete lines of `mark` after the move whose grid-cell
 * set was not a complete line of `mark` before the move.
 */
export function winningLinesAfterMove(
  board: Board,
  before: Layers,
  after: Layers,
  mark: Mark,
): Line[] {
  const existed = new Set(completeLines(board, before, mark).map((l) => lineKey(before, l)));
  return completeLines(board, after, mark).filter((l) => !existed.has(lineKey(after, l)));
}
