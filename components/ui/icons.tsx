type IconProps = { className?: string };

/** Long arrow used on buttons that move you on. */
export function ArrowLong({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 12" fill="none" aria-hidden="true">
      <path d="M1 6h28m-5-5 5 5-5 5" />
    </svg>
  );
}

export function Chevron({ direction = "right", className = "" }: IconProps & { direction?: "left" | "right" }) {
  return (
    <svg className={className} viewBox="0 0 20 24" fill="none" aria-hidden="true">
      <path d={direction === "right" ? "m7 5 7 7-7 7" : "m13 5-7 7 7 7"} />
    </svg>
  );
}

export function ChevronUp({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 20" fill="none" aria-hidden="true">
      <path d="m5 13 7-7 7 7" />
    </svg>
  );
}

export function PlayPause({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 20 24" fill="none" aria-hidden="true" strokeLinejoin="round">
      <path d={paused ? "M6.5 5.5v13l10-6.5z" : "M7 6v12m6-12v12"} />
    </svg>
  );
}

/** Four corners: open in full screen. */
export function FullscreenIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path d="M7 2H2v5M13 2h5v5M7 18H2v-5M13 18h5v-5" />
    </svg>
  );
}

export function HomeIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 11 12 4l8.5 7M6 9v10.5h4.5V14h3v5.5H18V9" />
    </svg>
  );
}

export function CloseIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth="1.4" aria-hidden="true">
      <path d="m3 3 18 18M21 3 3 21" />
    </svg>
  );
}

export function PlusIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function MinusIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 12h14" />
    </svg>
  );
}

export function ResetIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.7h3.7" />
    </svg>
  );
}

export function DownloadIcon({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
    </svg>
  );
}
