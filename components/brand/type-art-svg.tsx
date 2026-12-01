import type { SVGProps } from "react";
import type { TypeArt } from "./type-art";

/** Typographic artwork; every letter takes part in the draw-on reveal. */
export function TypeArtSvg({
  art,
  title,
  className = "",
  ...rest
}: Omit<SVGProps<SVGSVGElement>, "viewBox"> & { art: TypeArt; title?: string }) {
  const stroke = { "data-draw": "fill", stroke: "currentColor", strokeOpacity: 0, strokeWidth: 1.25, vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg
      viewBox={art.viewBox.join(" ")}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
      {...rest}
    >
      {art.paths.map((d, i) => (
        <path key={i} d={d} {...stroke} />
      ))}
      {art.rules.map(([x1, y1, x2, y2]) => (
        <line
          key={x1}
          data-draw=""
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="currentColor"
          strokeOpacity="0.7"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
