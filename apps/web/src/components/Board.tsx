import { MarkGlyph } from './MarkGlyph';
import { CheckIcon, ChevronRightIcon, FlipLeftRightIcon, FlipTopBottomIcon, RotateCcwIcon, RotateCwIcon, XIcon } from './Icons';
import { GRID_SIZE, LAYER_SIZE, legalDirections, orientCell, orientOf, type Board as BoardState, type Direction, type GridCell, type LayerMove, type Layers, type Mark, type Transform } from '@4dxo/engine';

const COLS = 'ABCDEFGHIJK'.split('');
const ROWS = Array.from({ length: GRID_SIZE }, (_, i) => i + 1);
const CELLS = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i);
const pct = (n: number) => `${(n / GRID_SIZE) * 100}%`;

interface Props {
  board: BoardState;
  layers: Layers;
  /** Mark to preview on hover; null when placing isn't allowed right now. */
  ghost: Mark | null;
  onPlace: (cell: GridCell) => void;
  /** Layers can be clicked (a layer is being chosen). */
  selectable: boolean;
  /** Layer drawn thicker/brighter (hovered, pending or chosen). */
  highlight: number | null;
  /** Layer that shows direction arrows (the mover's turn). */
  arrowsFor: number | null;
  onLayerClick: (layer: number) => void;
  onLayerHover: (layer: number | null) => void;
  /** Touch only: layer awaiting confirmation in a popover. */
  pending: number | null;
  onConfirm: () => void;
  onCancel: () => void;
  /** Hard mode: layer movers also get turn and flip buttons. */
  hard: boolean;
  onMove: (dir: LayerMove) => void;
  /** Grid cells of the winning line (game over): shown in reverse, everything else dims. */
  winCells: GridCell[];
  /** Grid cells of an expired (old) line: soft highlight only. */
  oldCells: GridCell[];
  /** Game over: dim all marks outside the win. */
  ended: boolean;
}

const ARROWS: Direction[] = ['up', 'down', 'left', 'right'];
const ROTATE: Record<Direction, number> = { up: -90, down: 90, left: 180, right: 0 };

const TOOLS: { t: Transform; label: string }[] = [
  { t: 'rotccw', label: 'Turn anticlockwise' },
  { t: 'rotcw', label: 'Turn clockwise' },
  { t: 'flipx', label: 'Flip left to right' },
  { t: 'flipy', label: 'Flip top to bottom' },
];

const TOOL_ICON: Record<Transform, () => JSX.Element> = {
  rotccw: RotateCcwIcon,
  rotcw: RotateCwIcon,
  flipx: FlipLeftRightIcon,
  flipy: FlipTopBottomIcon,
};

/**
 * The tag sits on the corner where the layer's own top-left cell currently lands, and is drawn through the
 * layer's orientation, so a turn or flip shows on the number itself. The tag is placed by corner and the
 * matrix is applied around its own centre, so it can't drift off the corner.
 */
function tagStyle(l: Layers[number]): React.CSSProperties {
  const o = orientOf(l);
  const c = orientCell(o, 0, 0);
  return {
    left: c.x > 1.5 ? '100%' : '0%',
    top: c.y > 1.5 ? '100%' : '0%',
    transform: `translate(-50%, -50%) matrix(${o[0]}, ${o[2]}, ${o[1]}, ${o[3]}, 0, 0)`,
  };
}

export function Board({ board, layers, ghost, onPlace, selectable, highlight, arrowsFor, onLayerClick, onLayerHover, pending, onConfirm, onCancel, hard, onMove, winCells, oldCells, ended }: Props) {
  return (
    <div className="board">
      <div className="board-corner" />
      <div className="board-cols" aria-hidden="true">
        {COLS.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <div className="board-rows" aria-hidden="true">
        {ROWS.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
      <div
        className={`board-field${ghost ? ' can-place' : ''}${ended ? ' ended' : ''}`}
        role="grid"
        aria-label="Game grid"
      >
        {CELLS.map((i) => {
          const col = i % GRID_SIZE;
          const row = Math.floor(i / GRID_SIZE);
          const mark = board[row]![col]!;
          const win = winCells.some((w) => w.col === col && w.row === row);
          const old = !win && oldCells.some((w) => w.col === col && w.row === row);
          return (
            <button
              key={i}
              type="button"
              className={`cell${mark ? ' filled' : ''}${win ? ' win' : ''}${old ? ' old' : ''}`}
              role="gridcell"
              aria-label={`${COLS[col]}${row + 1}${mark ? ` ${mark}` : ''}`}
              onClick={() => onPlace({ col, row })}
            >
              {mark ? <MarkGlyph mark={mark} /> : ghost ? <MarkGlyph mark={ghost} className="ghost" /> : null}
            </button>
          );
        })}
        {layers.map((l, i) => (
          <div
            key={i}
            className={`layer${selectable ? ' selectable' : ''}${highlight === i ? ' hot' : ''}${arrowsFor === i ? ' mover' : ''}`}
            style={{
              left: pct(l.col),
              top: pct(l.row),
              width: pct(LAYER_SIZE),
              height: pct(LAYER_SIZE),
              ['--layer-color' as string]: `var(--layer-${i + 1})`,
            }}
            onClick={selectable ? () => onLayerClick(i) : undefined}
            onMouseEnter={selectable ? () => onLayerHover(i) : undefined}
            onMouseLeave={selectable ? () => onLayerHover(null) : undefined}
          >
            <span className="layer-tag" style={tagStyle(l)}>{i + 1}</span>
            {arrowsFor === i &&
              ARROWS.filter((d) => legalDirections(layers, i).includes(d)).map((d) => (
                <button key={d} type="button" className={`layer-arrow ${d}`} aria-label={`Move layer ${i + 1} ${d}`} onClick={() => onMove(d)}>
                  <span className="arrow-turn" style={{ transform: `rotate(${ROTATE[d]}deg)` }}><ChevronRightIcon /></span>
                </button>
              ))}
            {arrowsFor === i && hard && (
              <div className="layer-tools">
                {TOOLS.map(({ t, label }) => (
                  <button key={t} type="button" className="layer-arrow" aria-label={`${label}, layer ${i + 1}`} title={label} onClick={() => onMove(t)}>
                    {(() => { const Icon = TOOL_ICON[t]; return <Icon />; })()}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {pending !== null && (
          <div
            className="confirm-pop"
            role="dialog"
            aria-label={`Select layer ${pending + 1}?`}
            style={{
              left: `clamp(4.9rem, ${pct(layers[pending]!.col + LAYER_SIZE / 2)}, calc(100% - 4.9rem))`,
              top: pct(layers[pending]!.row + LAYER_SIZE / 2),
              ['--layer-color' as string]: `var(--layer-${pending + 1})`,
            }}
          >
            <span>Select layer {pending + 1}?</span>
            <div className="confirm-pop-btns">
              <button type="button" className="yes" aria-label="Select" onClick={onConfirm}>
                <CheckIcon />
              </button>
              <button type="button" className="no" aria-label="Cancel" onClick={onCancel}>
                <XIcon />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
