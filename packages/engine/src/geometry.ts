import type { CubeCell, Direction, GridCell, LayerMove, LayerPos, Layers, Line, Orient, Transform } from './types';

export const GRID_SIZE = 11;
export const LAYER_SIZE = 4;
export const LAYER_COUNT = 4;

const COLS = 'ABCDEFGHIJK';

/** {col:5,row:5} -> "F6" */
export function cellRef(cell: GridCell): string {
  return `${COLS[cell.col]}${cell.row + 1}`;
}

/** "F6" -> {col:5,row:5}; null if invalid. */
export function parseRef(ref: string): GridCell | null {
  const m = /^([A-K])(\d{1,2})$/.exec(ref.toUpperCase());
  if (!m) return null;
  const col = COLS.indexOf(m[1]!);
  const row = Number(m[2]) - 1;
  return row >= 0 && row < GRID_SIZE ? { col, row } : null;
}

/** Layers start in a 2x2 pattern: 1 TL, 2 TR, 3 BL, 4 BR. */
export function initialLayers(): Layers {
  return [
    { col: 1, row: 1 },
    { col: 6, row: 1 },
    { col: 1, row: 6 },
    { col: 6, row: 6 },
  ];
}

export const IDENTITY: Orient = [1, 0, 0, 1];

/** Screen coordinates (y down): rotcw is a quarter turn clockwise. */
const TRANSFORMS: Record<Transform, Orient> = {
  rotcw: [0, -1, 1, 0],
  rotccw: [0, 1, -1, 0],
  flipx: [-1, 0, 0, 1],
  flipy: [1, 0, 0, -1],
};

export const isTransform = (m: LayerMove): m is Transform => m in TRANSFORMS;

export const orientOf = (l: LayerPos): Orient => l.orient ?? IDENTITY;

/** Where a cell of the layer (0..3 each) sits inside the layer's 4x4 window, given its orientation. */
export function orientCell(o: Orient, x: number, y: number): { x: number; y: number } {
  const cx = x - 1.5, cy = y - 1.5;
  return { x: o[0] * cx + o[1] * cy + 1.5, y: o[2] * cx + o[3] * cy + 1.5 };
}

/** The grid cell a cube cell currently reads. */
export function cubeToGrid(layers: Layers, c: CubeCell): GridCell {
  const l = layers[c.z]!;
  const p = orientCell(orientOf(l), c.x, c.y);
  return { col: l.col + p.x, row: l.row + p.y };
}

/** Returns new layers with one layer turned or flipped in place (the turn applies on top of its current orientation). */
export function transformLayer(layers: Layers, index: number, t: Transform): Layers {
  const n = TRANSFORMS[t], m = orientOf(layers[index]!);
  // `+ 0` turns -0 into 0, so orientations compare equal.
  const next: Orient = [
    n[0] * m[0] + n[1] * m[2] + 0, n[0] * m[1] + n[1] * m[3] + 0,
    n[2] * m[0] + n[3] * m[2] + 0, n[2] * m[1] + n[3] * m[3] + 0,
  ];
  const copy = layers.map((p, i) => (i === index ? { ...p, orient: next } : p));
  return copy as unknown as Layers;
}

const DELTA: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

function inGrid(p: LayerPos): boolean {
  const max = GRID_SIZE - LAYER_SIZE;
  return p.col >= 0 && p.row >= 0 && p.col <= max && p.row <= max;
}

/** Directions a layer may move without leaving the grid. */
export function legalDirections(layers: Layers, index: number): Direction[] {
  const l = layers[index]!;
  return (Object.keys(DELTA) as Direction[]).filter((d) =>
    inGrid({ col: l.col + DELTA[d][0], row: l.row + DELTA[d][1] }),
  );
}

/** Returns new layers with one layer moved one cell, or null if blocked. */
export function moveLayer(layers: Layers, index: number, dir: Direction): Layers | null {
  const l = layers[index]!;
  const next: LayerPos = { ...l, col: l.col + DELTA[dir][0], row: l.row + DELTA[dir][1] };
  if (!inGrid(next)) return null;
  const copy = layers.map((p, i) => (i === index ? next : p));
  return copy as unknown as Layers;
}

function buildLines(): Line[] {
  const dirs: [number, number, number][] = [];
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dz = -1; dz <= 1; dz++) {
        if (dx === 0 && dy === 0 && dz === 0) continue;
        // keep one of each +/- pair: first non-zero component positive
        const first = dx !== 0 ? dx : dy !== 0 ? dy : dz;
        if (first > 0) dirs.push([dx, dy, dz]);
      }
  const out: Line[] = [];
  const n = LAYER_SIZE - 1;
  for (const [dx, dy, dz] of dirs)
    for (let x = 0; x <= n; x++)
      for (let y = 0; y <= n; y++)
        for (let z = 0; z <= n; z++) {
          const ex = x + dx * n, ey = y + dy * n, ez = z + dz * n;
          if (ex < 0 || ex > n || ey < 0 || ey > n || ez < 0 || ez > n) continue;
          const cells: CubeCell[] = [];
          for (let i = 0; i <= n; i++) cells.push({ x: x + dx * i, y: y + dy * i, z: z + dz * i });
          out.push(cells as unknown as Line);
        }
  return out;
}

/** All 76 lines of the 4x4x4 cube (13 directions). */
export const LINES: readonly Line[] = buildLines();
