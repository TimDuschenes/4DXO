interface Props {
  /** False after a strike / expired win (until the player's next play) or once the game is over. */
  enabled: boolean;
  /** Declarations remaining before forfeit. */
  left: number;
  onClick: () => void;
}

export function DeclareButton({ enabled, left, onClick }: Props) {
  return (
    <button type="button" className="cmd-btn declare" disabled={!enabled} onClick={onClick}>
      <span>Declare victory</span>
      <span className="cmd-left">{left} left</span>
    </button>
  );
}
