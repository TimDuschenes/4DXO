import type { Mark, Player } from '@4dxo/engine';
import { DeclareButton } from './DeclareButton';

export interface LayerPick {
  onHover: (layer: number | null) => void;
  onPick: (layer: number) => void;
}

export type EndLabel = 'WIN' | 'LOSS' | 'DRAW';
export interface End { label: EndLabel; forfeit: boolean }

interface Props {
  player: Player;
  mark: Mark;
  active: boolean;
  prompt: string;
  /** Shown on the side that isn't acting, e.g. "Waiting for player 2"; empty when the game is over. */
  waiting: string;
  /** Present only on the chooser's side during a layer choice. */
  layerPick?: LayerPick;
  canDeclare: boolean;
  /** Declarations remaining before forfeit. */
  declareLeft: number;
  onDeclare: () => void;
  /** Wrong-challenge pop-up or the "old line" note for this player. */
  message: string;
  /** Cube view button: uses left, and whether it can be opened now (own turn, uses left, game live). */
  cubeLeft: number;
  canCube: boolean;
  onCube: () => void;
  /** Game over: covers the panel. */
  end: End | null;
}

/**
 * One player's compact block: label, View Cube, Declare victory, message and prompt,
 * then the layer picker (when in use). On game over a compact banner replaces everything below the label.
 */
export function SidePanel({ player, mark, active, prompt, waiting, layerPick, canDeclare, declareLeft, onDeclare, message, cubeLeft, canCube, onCube, end }: Props) {
  return (
    <aside className={`side p${player}${active ? ' active' : ''}`} aria-label={`Player ${player}`}>
      <div className="side-label">
        Player {player} ({mark})
      </div>
      {end ? (
        <div className={`side-end ${end.label.toLowerCase()}`} aria-live="assertive">
          {end.forfeit && end.label === 'LOSS' ? 'FORFEIT' : end.label}
        </div>
      ) : (
        <>
          <button type="button" className="cmd-btn" disabled={!canCube} onClick={onCube}>
            <span>View Cube</span>
            <span className="cmd-left">{cubeLeft} left</span>
          </button>
          <DeclareButton enabled={canDeclare} left={declareLeft} onClick={onDeclare} />
          <div className="side-msg" role="status" aria-live="polite">
            {message}
          </div>
          <div className="side-prompt" aria-live="polite">
            {active ? prompt : waiting}
          </div>
          <div className="layer-slot">
            {layerPick && (
              <div className="layer-picks" onMouseLeave={() => layerPick.onHover(null)}>
                {[0, 1, 2, 3].map((i) => (
                  <button
                    key={i}
                    type="button"
                    className="layer-pick"
                    style={{ ['--layer-color' as string]: `var(--layer-${i + 1})` }}
                    aria-label={`Layer ${i + 1}`}
                    onMouseEnter={() => layerPick.onHover(i)}
                    onClick={() => layerPick.onPick(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
