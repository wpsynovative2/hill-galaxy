import { RrMark } from "@/components/brand/logos";
import { menuIndex, menuRoutes, pad2 } from "@/content/site";

/**
 * Section number and name, then the page title in display type. The title
 * shrinks with its container so long words stay on one line.
 */
export function PageTitle({
  id,
  title,
  subtitle,
  className = "",
  titleClass = "",
}: {
  id: string;
  title: string;
  subtitle?: string;
  className?: string;
  titleClass?: string;
}) {
  const index = menuIndex(id);
  const size = `min(clamp(2.4rem, min(6vw, 9vh), 6.5rem), ${(130 / title.length).toFixed(2)}cqi)`;
  return (
    <div className={`min-w-0 [container-type:inline-size] ${className}`}>
      <p data-reveal="" className="eyebrow flex items-center gap-4">
        <span className="num tracking-[0.12em]">{pad2(index + 1)}</span>
        <span>{menuRoutes[index]?.label}</span>
      </p>
      <h1 tabIndex={-1} data-reveal="lines" className={`display mt-4 whitespace-nowrap text-fg outline-none ${titleClass}`} style={{ fontSize: size }}>
        {title}
      </h1>
      {subtitle && (
        <p data-reveal="" className="mt-4 text-[clamp(0.9rem,1.1vw,1.15rem)] tracking-[0.02em] text-muted">
          {subtitle}
        </p>
      )}
    </div>
  );
}

/** An image, or a framed placeholder while the render is still to come. */
export function RenderSlot({
  src,
  alt = "",
  label = "Render to follow",
  className = "",
  imgClass = "",
}: {
  src?: string;
  alt?: string;
  label?: string;
  className?: string;
  imgClass?: string;
}) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element -- sized by its container
    return <img src={src} alt={alt} draggable="false" className={`size-full object-cover ${imgClass} ${className}`} />;
  return (
    <div
      role="img"
      aria-label={`${label}: image placeholder`}
      className={`relative grid size-full place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_30%_20%,var(--color-navy-700),var(--color-navy-950)_70%)] ${className}`}
    >
      <div className="absolute inset-3 border border-gold-500/25" />
      <div className="relative flex flex-col items-center gap-3 text-gold-300/70">
        <RrMark className="h-10 w-auto" />
        <span className="text-[0.58rem] tracking-[0.34em] uppercase">{label}</span>
      </div>
    </div>
  );
}

/** A figure that counts up on reveal, with a unit and a label. */
export function Stat({
  value,
  suffix = "",
  label,
  decimals = 0,
  fitTo = value,
  className = "",
}: {
  value: number | string;
  suffix?: string;
  label: string;
  decimals?: number;
  /** Size the type as if showing this value, so a row of stats matches. */
  fitTo?: number | string;
  className?: string;
}) {
  const numeric = typeof value === "number";
  const text = numeric ? value.toLocaleString("en-IN") : String(value);
  const fitText = typeof fitTo === "number" ? fitTo.toLocaleString("en-IN") : String(fitTo);
  const em = fitText.length * (typeof fitTo === "number" ? 0.66 : 0.74) + (suffix ? 0.4 + suffix.length * 0.36 * 0.8 : 0);
  const size = `min(clamp(1.3rem, min(1.8vw, 3.6vh), 2.2rem), ${(100 / em).toFixed(1)}cqi)`;
  return (
    <div data-reveal="" className={`min-w-0 [container-type:inline-size] ${className}`}>
      <p className="num leading-none whitespace-nowrap text-fg" style={{ fontSize: size }}>
        {numeric ? (
          <span data-count={value} data-decimals={decimals}>
            {text}
          </span>
        ) : (
          text
        )}
        {suffix && <span className="ml-[0.4em] text-[0.36em] font-medium tracking-[0.08em] text-accent uppercase">{suffix}</span>}
      </p>
      <p className="mt-2 text-[0.6rem] leading-snug tracking-[0.16em] [overflow-wrap:anywhere] text-muted uppercase">{label}</p>
    </div>
  );
}
