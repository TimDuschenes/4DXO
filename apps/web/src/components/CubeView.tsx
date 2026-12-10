import { LAYER_SIZE, cubeToGrid, type Board, type Layers } from '@4dxo/engine';
import { Modal } from './Modal';

// 2:1 isometric: grid-right runs down-right, grid-down runs down-left, so a layer's
// top-left corner (where its tag sits on the grid) is the top vertex of its diamond.
const CW = 30;
const CH = 15;
const SPAN = LAYER_SIZE * CH * 2; // diamond height
const DZ = SPAN + 14; // layer spacing: spread so layers never overlap
const PAD = 24;
const W = LAYER_SIZE * CW * 2 + PAD * 2;
const H = 3 * DZ + SPAN + PAD * 2;
const CELLS = Array.from({ length: LAYER_SIZE * LAYER_SIZE }, (_, i) => ({ x: i % LAYER_SIZE, y: Math.floor(i / LAYER_SIZE) }));

interface Props {
  board: Board;
  layers: Layers;
  onClose: () => void;
}

export function CubeView({ board, layers, onClose }: Props) {
  return (
    <Modal title="Cube view" onClose={onClose}>
      <svg className="cube" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The four layers, stacked, with their marks">
        {layers.map((_l, z) => {
          const color = `var(--layer-${z + 1})`;
          const top = PAD + z * DZ;
          return (
            <g key={z}>
              <g transform={`translate(${W / 2} ${top}) matrix(${CW} ${CH} ${-CW} ${CH} 0 0)`}>
                <rect x="0" y="0" width={LAYER_SIZE} height={LAYER_SIZE} className="cube-plane" style={{ ['--layer-color' as string]: color }} />
                {CELLS.map(({ x, y }) => {
                  const g = cubeToGrid(layers, { x, y, z });
                  const mark = board[g.row]![g.col]!;
                  return (
                    <g key={`${x},${y}`} className="cube-cell">
                      <rect x={x} y={y} width="1" height="1" />
                      {mark === 'X' && <path d={`M${x + 0.27} ${y + 0.27} L${x + 0.73} ${y + 0.73} M${x + 0.73} ${y + 0.27} L${x + 0.27} ${y + 0.73}`} />}
                      {mark === 'O' && <circle cx={x + 0.5} cy={y + 0.5} r="0.26" />}
                    </g>
                  );
                })}
                <rect x="0" y="0" width={LAYER_SIZE} height={LAYER_SIZE} className="cube-outline" style={{ ['--layer-color' as string]: color }} />
              </g>
              <circle cx={W / 2} cy={top} r="9" fill={color} />
              <text x={W / 2} y={top} className="cube-tag" textAnchor="middle" dominantBaseline="central">{z + 1}</text>
            </g>
          );
        })}
      </svg>
    </Modal>
  );
}
