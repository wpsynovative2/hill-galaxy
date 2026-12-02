import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FullscreenIcon, MinusIcon, PlusIcon, ResetIcon } from "./icons";

const STEPS = [1, 1.6, 2.4, 3.4];
const FOCUS_STEP = 2;

type Marker = {
  id: string;
  x: number;
  y: number;
  label: ReactNode;
  /** A name shown above the marker while it is active. */
  tag?: string;
  active?: boolean;
  onClick?: () => void;
  onHover?: (on: boolean) => void;
};

/**
 * A plan on a cream card: zoom in steps, drag to pan, full screen, and
 * markers pinned to points on the plan (in percent) that keep their size.
 * Naming a marker in `focus` zooms in on it; clearing it shows the whole plan.
 */
export function PlanViewer({
  image,
  alt,
  markers = [],
  overlay,
  focus = null,
  onFocusEnd,
  hint,
  corner,
  className = "",
  frame = "bg-cream-50",
}: {
  image: StaticImageData;
  alt: string;
  markers?: Marker[];
  /** Drawn over the plan, filling its box. */
  overlay?: ReactNode;
  /** The marker to zoom in on. */
  focus?: string | null;
  /** The visitor put the plan back to whole. */
  onFocusEnd?: () => void;
  hint?: ReactNode;
  /** Shown at the end of the controls row. */
  corner?: ReactNode;
  className?: string;
  frame?: string;
}) {
  const [zoom, setZoom] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [full, setFull] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState({ frameW: 0, frameH: 0, w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const dragged = useRef(false);
  const scale = STEPS[zoom];

  // The frame, and the plan's own box inside it (contain fit).
  useEffect(() => {
    const frame = box.current;
    const inner = sheet.current;
    if (!frame || !inner) return;
    const observer = new ResizeObserver(() => {
      const fit = Math.min(inner.offsetWidth / image.width, inner.offsetHeight / image.height);
      setSize({ frameW: frame.clientWidth, frameH: frame.clientHeight, w: image.width * fit, h: image.height * fit });
    });
    observer.observe(frame);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [image.width, image.height]);

  // As far as the plan's edges, and no further.
  const clampPan = (x: number, y: number, s = scale) => {
    const mx = Math.max(0, (size.w * s - size.frameW) / 2);
    const my = Math.max(0, (size.h * s - size.frameH) / 2);
    return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };

  // A new plan starts whole.
  const [shownFor, setShownFor] = useState(image.src);
  if (shownFor !== image.src) {
    setShownFor(image.src);
    setZoom(0);
    setPan({ x: 0, y: 0 });
  }

  // A new focus zooms in on its marker; none shows the whole plan.
  const [focused, setFocused] = useState<string | null>(null);
  if (focused !== focus) {
    setFocused(focus);
    const m = markers.find((k) => k.id === focus);
    const s = STEPS[FOCUS_STEP];
    setZoom(m ? FOCUS_STEP : 0);
    setPan(m ? clampPan((0.5 - m.x / 100) * size.w * s, (0.5 - m.y / 100) * size.h * s, s) : { x: 0, y: 0 });
  }

  const zoomTo = (z: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, z));
    setZoom(next);
    setPan((p) => clampPan((p.x * STEPS[next]) / scale, (p.y * STEPS[next]) / scale, STEPS[next]));
    if (next === 0) onFocusEnd?.();
  };

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);

  return (
    <div className={`${full ? "fixed inset-0 z-[70] bg-cream-100 p-[clamp(0.75rem,3vw,2rem)]" : "relative"} flex min-h-0 flex-col gap-3 ${className}`} data-tone="light">
      <div
        ref={box}
        data-own-gesture=""
        className={`relative min-h-0 flex-1 overflow-hidden rounded-sm shadow-[0_30px_60px_-36px_color-mix(in_srgb,var(--color-navy-800)_55%,transparent)] ${frame} ${scale > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
        // A drag that ends on a marker or home is not a click on it.
        onClickCapture={(e) => {
          if (dragged.current) e.stopPropagation();
        }}
        onPointerDown={(e) => {
          dragged.current = false;
          if (scale === 1) return;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) dragged.current = true;
          setPan(clampPan(d.px + e.clientX - d.x, d.py + e.clientY - d.y));
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        <div
          ref={sheet}
          className="absolute inset-[clamp(0.5rem,1.6vw,1.25rem)] transition-transform duration-500 ease-silk"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, transitionDuration: dragging ? "0ms" : undefined }}
        >
          <div className="relative size-full">
            <Image src={image} alt={alt} fill sizes="(min-width: 64rem) 120vw, 200vw" className="object-contain select-none" draggable={false} />
            {/* Markers sit over the image's own box, so they share its contain fit. */}
            <div className="absolute inset-0 m-auto" style={{ aspectRatio: `${image.width} / ${image.height}`, maxWidth: "100%", maxHeight: "100%" }}>
              {overlay}
              {markers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={m.onClick}
                  onPointerEnter={() => m.onHover?.(true)}
                  onPointerLeave={() => m.onHover?.(false)}
                  onFocus={() => m.onHover?.(true)}
                  onBlur={() => m.onHover?.(false)}
                  className={`absolute ${m.active ? "z-10" : ""} rounded-full px-2.5 py-1 text-[0.62rem] font-medium tracking-[0.14em] whitespace-nowrap uppercase shadow-[0_6px_14px_-6px_color-mix(in_srgb,var(--color-navy-950)_60%,transparent)] transition-colors duration-300 ${m.active ? "bg-gold-500 text-midnight" : "bg-navy-800 text-ivory hover:bg-gold-500 hover:text-midnight"}`}
                  style={{ left: `${m.x}%`, top: `${m.y}%`, transform: `translate(-50%, -50%) scale(${1 / scale})` }}
                >
                  {m.label}
                  {m.tag && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute bottom-[calc(100%+0.4rem)] left-1/2 -translate-x-1/2 rounded-[3px] bg-navy-900 px-2.5 py-1.5 text-[0.68rem] tracking-[0.02em] text-ivory normal-case transition-opacity duration-300 ${m.active ? "opacity-100" : "opacity-0"}`}
                    >
                      {m.tag}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" className="btn-icon" aria-label="Zoom in" disabled={zoom === STEPS.length - 1} onClick={() => zoomTo(zoom + 1)}>
          <PlusIcon />
        </button>
        <button type="button" className="btn-icon" aria-label="Zoom out" disabled={zoom === 0} onClick={() => zoomTo(zoom - 1)}>
          <MinusIcon />
        </button>
        <button
          type="button"
          className="btn-icon"
          aria-label="Reset view"
          onClick={() => {
            setZoom(0);
            setPan({ x: 0, y: 0 });
            onFocusEnd?.();
          }}
        >
          <ResetIcon />
        </button>
        <button type="button" className="btn-icon" aria-label={full ? "Leave full screen" : "Full screen"} aria-pressed={full} onClick={() => setFull((f) => !f)}>
          <FullscreenIcon />
        </button>
        {hint && <p className="ml-auto hidden text-right text-[0.58rem] tracking-[0.24em] text-muted uppercase md:block">{hint}</p>}
        {corner}
      </div>
    </div>
  );
}
