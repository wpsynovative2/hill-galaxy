import Image from "next/image";
import { elevationFloors, elevationImage } from "@/content/elevation-floors";

type Props = {
  selected: number | null;
  hovered: number | null;
  /** Floors that can be picked. */
  pickable: (n: number) => boolean;
  onHover: (n: number | null) => void;
  onPick: (n: number) => void;
};

const { width, height } = elevationImage.src;

/**
 * The tower's elevation with every floor outlined along its walls, recesses and
 * balconies: point at a floor to preview it, click to choose it. The floor
 * lights up in gold along its slab and ceiling and the rest of the tower steps
 * back.
 */
export function ElevationPicker({ selected, hovered, pickable, onHover, onPick }: Props) {
  const focus = selected ?? hovered;
  return (
    <div className="absolute inset-0 grid place-items-center" onPointerLeave={() => onHover(null)}>
      <div className="relative h-full max-h-full" style={{ aspectRatio: `${width} / ${height}` }}>
        <Image
          src={elevationImage.src}
          alt={elevationImage.alt}
          fill
          sizes="40vh"
          className={`pointer-events-none object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,.45)] transition-[filter] duration-500 select-none ${focus ? "brightness-[0.62] saturate-[0.8]" : ""}`}
          draggable={false}
          loading="eager"
        />
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full" aria-label="Floors" role="group">
          <defs>
            <filter id="floor-glow" x="0" y="0" width={width} height={height} filterUnits="userSpaceOnUse">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>
          {elevationFloors.map(({ n, path }) => (
            <path
              key={n}
              d={path}
              fill="transparent"
              className={`outline-none ${pickable(n) ? "cursor-pointer" : "pointer-events-none"}`}
              role="button"
              tabIndex={pickable(n) ? 0 : undefined}
              aria-disabled={!pickable(n)}
              aria-pressed={selected === n}
              aria-label={`Floor ${n}`}
              onPointerEnter={() => onHover(n)}
              onFocus={() => onHover(n)}
              onClick={() => onPick(n)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onPick(n);
              }}
            />
          ))}
          {elevationFloors.map(({ n, path }) => {
            const state = selected === n ? "selected" : hovered === n ? "hovered" : undefined;
            return (
              <g key={n} className={`pointer-events-none transition-opacity duration-300 ${state ? "" : "opacity-0"}`} strokeLinejoin="round">
                {state && <path d={path} className="fill-none stroke-gold-300" strokeWidth={state === "selected" ? 22 : 12} opacity="0.75" filter="url(#floor-glow)" />}
                <path d={path} className={state === "selected" ? "fill-gold-400/45 stroke-cream-50" : "fill-gold-300/25 stroke-cream-100"} strokeWidth={state === "selected" ? 8 : 4} />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
