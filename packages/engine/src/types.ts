export type Player = 1 | 2;
export type Mark = 'X' | 'O';
export type Direction = 'up' | 'down' | 'left' | 'right';
/** Hard mode: a layer turns or flips in place. 'flipx' mirrors left-right, 'flipy' mirrors top-bottom. */
export type Transform = 'rotcw' | 'rotccw' | 'flipx' | 'flipy';
export type LayerMove = Direction | Transform;
/** 2x2 matrix [a, b, c, d] (row-major) taking a layer's own cells to where they sit on the grid. */
export type Orient = readonly [number, number, number, number];

/** Grid cell, 0-indexed. col 0 = A, row 0 = top (row label 1). */
export interface GridCell {
  col: number;
  row: number;
}

/** Cube cell, each 0..3. z = layer index (0 = layer 1, the top). */
export interface CubeCell {
  x: number;
  y: number;
  z: number;
}

/** Top-left grid cell of a layer. */
export interface LayerPos {
  col: number;
  row: number;
  /** Orientation; absent means upright (identity). Only Hard-mode transforms set it. */
  orient?: Orient;
}

/** Exactly four layers, index 0..3 = layer 1..4. */
export type Layers = readonly [LayerPos, LayerPos, LayerPos, LayerPos];

/** A line of 4 cube cells. */
export type Line = readonly [CubeCell, CubeCell, CubeCell, CubeCell];

/** Marks on the grid, indexed [row][col]. Marks never move. */
export type Board = readonly (readonly (Mark | null)[])[];
