import type { SVGProps } from "react";
import { hillGalaxy, rrBuilders } from "./logo-paths";

type SvgProps = Omit<SVGProps<SVGSVGElement>, "viewBox"> & { title?: string };

const box = (v: readonly number[]) => v.join(" ");

/**
 * Hill Galaxy wordmark. `drawable` marks every glyph for the stroke-then-fill
 * reveal (data-reveal="draw"). `colour` paints it in the brand's two tones
 * rather than the current text colour.
 */
export function HillGalaxyLogo({ title, drawable = false, colour = false, className = "", ...rest }: SvgProps & { drawable?: boolean; colour?: boolean }) {
  const ink = colour ? "var(--color-navy-800)" : "currentColor";
  const accent = colour ? "var(--color-gold-600)" : "currentColor";
  const glyph = (fill: string) =>
    drawable
      ? { "data-draw": "fill", fill, stroke: fill, strokeOpacity: 0, strokeWidth: 1.25, vectorEffect: "non-scaling-stroke" as const }
      : { fill };
  return (
    <svg
      viewBox={box(hillGalaxy.viewBox)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
      {...rest}
    >
      {hillGalaxy.hill.map((d, i) => (
        <path key={`h${i}`} d={d} fillRule="evenodd" {...glyph(ink)} />
      ))}
      {hillGalaxy.galaxy.map((d, i) => (
        <path key={`g${i}`} d={d} fillRule="evenodd" {...glyph(accent)} />
      ))}
      {hillGalaxy.phase.map((d, i) => (
        <path key={`p${i}`} d={d} fillRule="evenodd" {...glyph(ink)} />
      ))}
    </svg>
  );
}

/** RR Builders: the wing mark and the word. Ivory on dark, brand colours on light. */
export function RrLogo({ title = "RR Builders", className = "", ...rest }: SvgProps) {
  return (
    <svg viewBox={box(rrBuilders.viewBox)} role="img" aria-label={title} className={className} {...rest}>
      {rrBuilders.mark.map((d, i) => (
        <path key={`m${i}`} d={d} fillRule="evenodd" className="fill-current tone-light:fill-gold-700" />
      ))}
      {rrBuilders.word.map((d, i) => (
        <path key={`w${i}`} d={d} fillRule="evenodd" className="fill-current tone-light:fill-navy-800" />
      ))}
    </svg>
  );
}

/** The wing on its own, for watermarks. */
export function RrMark({ className = "", ...rest }: SvgProps) {
  const [x, y, , h] = rrBuilders.viewBox;
  return (
    <svg viewBox={`${x} ${y} 360 ${h}`} aria-hidden="true" fill="currentColor" className={className} {...rest}>
      {rrBuilders.mark.map((d, i) => (
        <path key={i} d={d} fillRule="evenodd" />
      ))}
    </svg>
  );
}

/** Header-sized developer logo. */
export function DeveloperLogo({ size = "md", className = "" }: { size?: "md" | "lg"; className?: string }) {
  const height = size === "lg" ? "h-14" : "h-8 sm:h-10";
  return (
    <span className={`inline-flex items-center text-ivory ${className}`}>
      <RrLogo className={`${height} w-auto`} />
    </span>
  );
}
