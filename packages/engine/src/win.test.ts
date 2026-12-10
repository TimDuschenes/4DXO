import { describe, expect, it } from 'vitest';
import { LINES, initialLayers, moveLayer } from './geometry';
import {
  completeLines, emptyBoard, lineGridCells, winningLinesAfterMark, winningLinesAfterMove, withMark,
} from './win';
import type { Board, GridCell, Layers, Line, Mark } from './types';

const same = (a: GridCell, b: GridCell) => a.col === b.col && a.row === b.row;

function fill(layers: Layers, cells: GridCell[], mark: Mark, board: Board = emptyBoard()): Board {
  return cells.reduce((b, c) => withMark(b, c, mark), board);
}

function findLine(pred: (varying: number, l: Line) => boolean): Line {
  const found = LINES.find((l) => {
    const varying = (['x', 'y', 'z'] as const).filter((k) => l[0][k] !== l[3][k]).length;
    return pred(varying, l);
  });
  if (!found) throw new Error('line not found');
  return found;
}

const varies = (l: Line, k: 'x' | 'y' | 'z') => l[0][k] !== l[3][k];

const cases: [string, Line][] = [
  ['row', findLine((n, l) => n === 1 && varies(l, 'x'))],
  ['pillar', findLine((n, l) => n === 1 && varies(l, 'z'))],
  ['face diagonal', findLine((n, l) => n === 2 && varies(l, 'x') && varies(l, 'y'))],
  ['space diagonal', findLine((n) => n === 3)],
];

describe('complete-line check', () => {
  const layers = initialLayers();
  for (const [name, line] of cases) {
    it(`${name} wins when all 4 cells match`, () => {
      const cells = lineGridCells(layers, line);
      const board = fill(layers, cells, 'X');
      const wins = winningLinesAfterMark(board, layers, 'X', cells[2]!);
      expect(wins).toContain(line);
    });
    it(`${name} does not win with 3 of 4 or the wrong mark`, () => {
      const cells = lineGridCells(layers, line);
      expect(completeLines(fill(layers, cells.slice(0, 3), 'X'), layers, 'X')).not.toContain(line);
      expect(completeLines(fill(layers, cells, 'O'), layers, 'X')).not.toContain(line);
    });
  }

  it('rejects a complete line that does not include the move', () => {
    const line = cases[0]![1];
    const cells = lineGridCells(layers, line);
    const board = fill(layers, cells, 'X');
    const elsewhere = { col: 10, row: 10 };
    expect(cells.some((c) => same(c, elsewhere))).toBe(false);
    const b2 = withMark(board, elsewhere, 'X');
    expect(winningLinesAfterMark(b2, layers, 'X', elsewhere)).not.toContain(line);
  });

  it('counts a line when two of its cells read the same grid cell', () => {
    const stacked: Layers = [
      { col: 1, row: 1 }, { col: 1, row: 1 }, { col: 1, row: 1 }, { col: 1, row: 1 },
    ];
    const pillar = findLine((n, l) => n === 1 && varies(l, 'z'));
    const cells = lineGridCells(stacked, pillar);
    expect(new Set(cells.map((c) => `${c.col},${c.row}`)).size).toBe(1);
    const board = withMark(emptyBoard(), cells[0]!, 'X');
    expect(winningLinesAfterMark(board, stacked, 'X', cells[0]!)).toContain(pillar);
  });
});

describe('newly formed after layer move', () => {
  it('counts a line formed by the move', () => {
    const before = initialLayers();
    const pillar = findLine((n, l) => n === 1 && varies(l, 'z') && l[0].x === 0 && l[0].y === 0);
    const after = moveLayer(before, 1, 'down')!;
    const cells = lineGridCells(after, pillar);
    const board = fill(after, cells, 'X');
    expect(completeLines(board, before, 'X')).not.toContain(pillar);
    expect(winningLinesAfterMove(board, before, after, 'X')).toContain(pillar);
  });

  it('does not count a pre-existing line after a move', () => {
    const before = initialLayers();
    const row = cases[0]![1];
    const cells = lineGridCells(before, row);
    const board = fill(before, cells, 'X');
    expect(completeLines(board, before, 'X')).toContain(row);
    const other = row[0].z === 3 ? 0 : 3;
    const after = moveLayer(before, other, other === 3 ? 'left' : 'right')!;
    expect(completeLines(board, after, 'X')).toContain(row);
    expect(winningLinesAfterMove(board, before, after, 'X')).not.toContain(row);
  });
});
