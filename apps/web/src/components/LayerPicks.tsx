interface Props {
  onHover: (layer: number | null) => void;
  onPick: (layer: number) => void;
}

/** Inline (1)(2)(3)(4) layer buttons, shown in the prompt while a layer is being chosen. */
export function LayerPicks({ onHover, onPick }: Props) {
  return (
    <span className="layer-picks" onMouseLeave={() => onHover(null)}>
      {[0, 1, 2, 3].map((i) => (
        <button
          key={i}
          type="button"
          className="layer-pick"
          style={{ ['--layer-color' as string]: `var(--layer-${i + 1})` }}
          aria-label={`Layer ${i + 1}`}
          onMouseEnter={() => onHover(i)}
          onClick={() => onPick(i)}
        >
          {i + 1}
        </button>
      ))}
    </span>
  );
}
