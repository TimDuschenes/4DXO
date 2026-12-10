import { describe, expect, it } from 'vitest';
import {
  LINES, cellRef, cubeToGrid, initialLayers, legalDirections, moveLayer, orientOf, parseRef, transformLayer,
} from './geometry';
import type { Layers } from './types';

describe('coordinates', () => {
  it('formats and parses refs', () => {
    expect(cellRef({ col: 0, row: 0 })).toBe('A1');
    expect(cellRef({ col: 10, row: 10 })).toBe('K11');
    expect(parseRef('f6')).toEqual({ col: 5, row: 5 });
    expect(parseRef('L1')).toBeNull();
    expect(parseRef('A12')).toBeNull();
    expect(parseRef('A0')).toBeNull();
  });
});

describe('lines', () => {
  it('has exactly 76 lines', () => expect(LINES).toHaveLength(76));
  it('each line has 4 distinct cube cells in bounds', () => {
    for (const line of LINES) {
      const keys = new Set(line.map((c) => `${c.x},${c.y},${c.z}`));
      expect(keys.size).toBe(4);
      for (const c of line) for (const v of [c.x, c.y, c.z]) expect(v >= 0 && v <= 3).toBe(true);
    }
  });
  it('has no duplicate lines (either direction)', () => {
    const keys = new Set(
      LINES.map((l) => l.map((c) => `${c.x}${c.y}${c.z}`).sort().join('|')),
    );
    expect(keys.size).toBe(76);
  });
  it('splits 48 axis + 24 face-diagonal + 4 space-diagonal', () => {
    let axis = 0, face = 0, space = 0;
    for (const l of LINES) {
      const varying = [0, 1, 2].filter((i) => {
        const k = (['x', 'y', 'z'] as const)[i]!;
        return l[0][k] !== l[3][k];
      }).length;
      if (varying === 1) axis++; else if (varying === 2) face++; else space++;
    }
    expect([axis, face, space]).toEqual([48, 24, 4]);
  });
});

describe('layers', () => {
  it('starts in the 2x2 pattern', () => {
    expect(initialLayers()).toEqual([
      { col: 1, row: 1 }, { col: 6, row: 1 }, { col: 1, row: 6 }, { col: 6, row: 6 },
    ]);
  });
  it('maps cube cells to grid cells', () => {
    const L = initialLayers();
    expect(cubeToGrid(L, { x: 0, y: 0, z: 0 })).toEqual({ col: 1, row: 1 });
    expect(cubeToGrid(L, { x: 3, y: 3, z: 3 })).toEqual({ col: 9, row: 9 });
    expect(cubeToGrid(L, { x: 2, y: 1, z: 1 })).toEqual({ col: 8, row: 2 });
  });
  it('mapping follows a moved layer; others are unchanged', () => {
    const L = initialLayers();
    const M = moveLayer(L, 0, 'right')!;
    expect(cubeToGrid(M, { x: 0, y: 0, z: 0 })).toEqual({ col: 2, row: 1 });
    expect(cubeToGrid(M, { x: 0, y: 0, z: 1 })).toEqual(cubeToGrid(L, { x: 0, y: 0, z: 1 }));
    // original not mutated
    expect(L[0]).toEqual({ col: 1, row: 1 });
  });
  it('round-trips: move and move back restores', () => {
    const L = initialLayers();
    const back = moveLayer(moveLayer(L, 2, 'down')!, 2, 'up')!;
    expect(back).toEqual(L);
  });
  it('blocks moves off the grid and lists legal directions', () => {
    let L: Layers = initialLayers();
    expect(legalDirections(L, 0).sort()).toEqual(['down', 'left', 'right', 'up']);
    L = moveLayer(L, 0, 'left')!; // col 0
    expect(moveLayer(L, 0, 'left')).toBeNull();
    expect(legalDirections(L, 0)).not.toContain('left');
    // layer 4 starts at (6,6); max origin is 7
    L = moveLayer(initialLayers(), 3, 'right')!;
    expect(moveLayer(L, 3, 'right')).toBeNull();
    expect(legalDirections(L, 3).sort()).toEqual(['down', 'left', 'up']);
  });
  it('allows overlapping layers', () => {
    let L: Layers = initialLayers();
    L = moveLayer(L, 0, 'right')!;
    L = moveLayer(L, 0, 'right')!;
    L = moveLayer(L, 0, 'right')!; // L1 at col 4, overlaps L2 at col 6
    expect(L[0].col).toBe(4);
    expect(cubeToGrid(L, { x: 2, y: 0, z: 0 })).toEqual(cubeToGrid(L, { x: 0, y: 0, z: 1 }));
  });
});

describe('layer orientation (Hard mode)', () => {
  const L = initialLayers();
  const read = (ls: typeof L, x: number, y: number) => cubeToGrid(ls, { x, y, z: 0 });
  it('a clockwise quarter turn sends the top-left cell to the top-right, in place', () => {
    const r = transformLayer(L, 0, 'rotcw');
    expect(read(r, 0, 0)).toEqual({ col: 4, row: 1 });
    expect(read(r, 3, 0)).toEqual({ col: 4, row: 4 });
  });
  it('four quarter turns restore the layer; cw then ccw cancels', () => {
    let r = L;
    for (let i = 0; i < 4; i++) r = transformLayer(r, 1, 'rotcw');
    expect(r[1]!.orient).toEqual([1, 0, 0, 1]);
    expect(orientOf(transformLayer(transformLayer(L, 1, 'rotcw'), 1, 'rotccw')[1]!)).toEqual([1, 0, 0, 1]);
  });
  it('flips mirror in place and are their own inverse', () => {
    const fx = transformLayer(L, 0, 'flipx');
    expect(read(fx, 0, 0)).toEqual({ col: 4, row: 1 });
    expect(read(fx, 0, 3)).toEqual({ col: 4, row: 4 });
    const fy = transformLayer(L, 0, 'flipy');
    expect(read(fy, 0, 0)).toEqual({ col: 1, row: 4 });
    expect(orientOf(transformLayer(fy, 0, 'flipy')[0]!)).toEqual([1, 0, 0, 1]);
  });
  it('stays inside the layer window and keeps the orientation when slid', () => {
    const r = moveLayer(transformLayer(L, 0, 'rotcw'), 0, 'right')!;
    expect(r[0]).toMatchObject({ col: 2, row: 1, orient: [0, -1, 1, 0] });
    expect(read(r, 0, 0)).toEqual({ col: 5, row: 1 });
  });
});
