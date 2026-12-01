import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FullscreenIcon, MinusIcon, PlusIcon, ResetIcon } from "./icons";

const STEPS = [1, 1.6, 2.4, 3.4];

type Marker = { id: string; x: number; y: number; label: ReactNode; active?: boolean; onClick?: () => void; onHover?: (on: boolean) => void };

/**
 * A plan on a cream card: zoom in steps, drag to pan, full screen, and
 * markers pinned to points on the plan (in percent) that keep their size.
 */
export function PlanViewer({
  image,
  alt,
  markers = [],
  hint,
  className = "",
  frame = "bg-cream-50",
}: {
  image: StaticImageData;
  alt: string;
  markers?: Marker[];
  hint?: ReactNode;
  className?: string;
  frame?: string;
}) {
  const [zoom, setZoom] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [full, setFull] = useState(false);
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const scale = STEPS[zoom];

  // A new plan starts whole.
  const [shownFor, setShownFor] = useState(image.src);
  if (shownFor !== image.src) {
    setShownFor(image.src);
    setZoom(0);
    setPan({ x: 0, y: 0 });
  }

  const clampPan = (x: number, y: number, s = scale) => {
    const el = box.current;
    if (!el) return { x, y };
    const mx = ((s - 1) * el.clientWidth) / 2;
    const my = ((s - 1) * el.clientHeight) / 2;
    return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };
  const zoomTo = (z: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, z));
    setZoom(next);
    setPan((p) => clampPan(p.x, p.y, STEPS[next]));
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
        className={`relative min-h-0 flex-1 overflow-hidden rounded-sm shadow-[0_30px_60px_-36px_rgba(61,42,47,.55)] ${frame} ${scale > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
        onPointerDown={(e) => {
          if (scale === 1) return;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) setPan(clampPan(d.px + e.clientX - d.x, d.py + e.clientY - d.y));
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
          className="absolute inset-[clamp(0.5rem,1.6vw,1.25rem)] transition-transform duration-500 ease-silk"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, transitionDuration: dragging ? "0ms" : undefined }}
        >
          <div className="relative size-full">
            <Image src={image} alt={alt} fill sizes="(min-width: 64rem) 70vw, 100vw" className="object-contain select-none" draggable={false} />
            {/* Markers sit over the image's own box, so they share its contain fit. */}
            <div className="absolute inset-0 m-auto" style={{ aspectRatio: `${image.width} / ${image.height}`, maxWidth: "100%", maxHeight: "100%" }}>
              {markers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={m.onClick}
                  onPointerEnter={() => m.onHover?.(true)}
                  onPointerLeave={() => m.onHover?.(false)}
                  onFocus={() => m.onHover?.(true)}
                  onBlur={() => m.onHover?.(false)}
                  className={`absolute rounded-full px-2.5 py-1 text-[0.62rem] font-medium tracking-[0.14em] whitespace-nowrap uppercase shadow-[0_6px_14px_-6px_rgba(33,22,26,.6)] transition-colors duration-300 ${m.active ? "bg-gold-500 text-espresso" : "bg-plum-800 text-ivory hover:bg-gold-500 hover:text-espresso"}`}
                  style={{ left: `${m.x}%`, top: `${m.y}%`, transform: `translate(-50%, -50%) scale(${1 / scale})` }}
                >
                  {m.label}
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
          }}
        >
          <ResetIcon />
        </button>
        <button type="button" className="btn-icon" aria-label={full ? "Leave full screen" : "Full screen"} aria-pressed={full} onClick={() => setFull((f) => !f)}>
          <FullscreenIcon />
        </button>
        {hint && <p className="ml-auto hidden text-right text-[0.58rem] tracking-[0.24em] text-muted uppercase md:block">{hint}</p>}
      </div>
    </div>
  );
}
