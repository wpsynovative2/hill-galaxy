import type { CSSProperties } from "react";

type Logo = { src: string; width: number; height: number; label: string };

/**
 * Paints a logo in the current text colour. The PNG is used only as an
 * alpha mask, so one file works on dark and light backgrounds.
 */
export function LogoMark({
  logo,
  className = "",
  style,
  decorative = false,
}: {
  logo: Logo;
  className?: string;
  style?: CSSProperties;
  decorative?: boolean;
}) {
  const mask = `url("${logo.src}") center / contain no-repeat`;
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : logo.label}
      aria-hidden={decorative || undefined}
      className={`block bg-current ${className}`}
      style={{
        aspectRatio: `${logo.width} / ${logo.height}`,
        mask,
        WebkitMask: mask,
        ...style,
      }}
    />
  );
}
