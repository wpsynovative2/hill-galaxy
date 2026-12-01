import Image from "next/image";
import { elevationImage, floorBands } from "@/content/residences";

type Props = {
  selected: number | null;
  hovered: number | null;
  /** Floors that can be picked. */
  pickable: (n: number) => boolean;
  onHover: (n: number | null) => void;
  onPick: (n: number) => void;
};

/**
 * The tower's elevation with every floor laid over it as a band: point at a
 * floor to preview it, click to choose it. The chosen floor is ruled in gold
 * along its slab and ceiling and the rest of the tower steps back.
 */
export function ElevationPicker({ selected, hovered, pickable, onHover, onPick }: Props) {
  const focus = selected ?? hovered;
  return (
    <div className="absolute inset-0 grid place-items-center" onPointerLeave={() => onHover(null)}>
      <div className="relative h-full max-h-full" style={{ aspectRatio: `${elevationImage.src.width} / ${elevationImage.src.height}` }}>
        <Image
          src={elevationImage.src}
          alt={elevationImage.alt}
          fill
          sizes="40vh"
          className={`pointer-events-none object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,.45)] transition-[filter] duration-500 select-none ${focus ? "brightness-[0.62] saturate-[0.8]" : ""}`}
          draggable={false}
          loading="eager"
        />
        {floorBands.map((b) => {
          const can = pickable(b.n);
          const isSelected = selected === b.n;
          const isHovered = hovered === b.n && !isSelected;
          return (
            <button
              key={b.n}
              type="button"
              disabled={!can}
              aria-pressed={isSelected}
              aria-label={`Floor ${b.n}`}
              onPointerEnter={() => can && onHover(b.n)}
              onFocus={() => can && onHover(b.n)}
              onClick={() => onPick(b.n)}
              className={`absolute border-y outline-none transition-[background-color,border-color,opacity] duration-300 disabled:cursor-default ${
                isSelected
                  ? "border-gold-300 bg-gold-300/40 mix-blend-normal"
                  : isHovered
                    ? "border-gold-200/80 bg-gold-200/25"
                    : "border-transparent bg-transparent"
              } ${can ? "cursor-pointer" : ""}`}
              style={{
                top: `${b.top * 100}%`,
                height: `${(b.bottom - b.top) * 100}%`,
                left: `${b.left * 100}%`,
                width: `${(b.right - b.left) * 100}%`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
