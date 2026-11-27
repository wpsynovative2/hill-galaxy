"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "@/components/ui/icons";

const ZOOMS = [1, 1.6, 2.4, 3.4];

/**
 * A plan image fitted inside its box, with stepped zoom and drag-to-pan.
 * Children (e.g. home markers) are positioned in percent over the image
 * and move with it.
 */
export function PlanViewer({
  image,
  alt,
  children,
  className = "",
}: {
  image: StaticImageData;
  alt: string;
  children?: ReactNode;
  className?: string;
}) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const zoom = ZOOMS[zoomIndex];
  const ratio = image.width / image.height;

  // Keep the zoomed plan covering its frame.
  const clamp = (x: number, y: number, z = zoom) => {
    const el = frame.current;
    if (!el) return { x, y };
    const maxX = (el.clientWidth * (z - 1)) / 2;
    const maxY = (el.clientHeight * (z - 1)) / 2;
    return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
  };

  const setZoom = (next: number) => {
    const index = Math.max(0, Math.min(ZOOMS.length - 1, next));
    setZoomIndex(index);
    setOffset((o) => (index === 0 ? { x: 0, y: 0 } : clamp((o.x * ZOOMS[index]) / zoom, (o.y * ZOOMS[index]) / zoom, ZOOMS[index])));
  };

  return (
    // Size containment: the caller must give this box a size (e.g. `absolute inset-0`).
    <div className={`flex min-h-0 items-center justify-center [container-type:size] ${className}`}>
      <div
        ref={frame}
        className="relative overflow-hidden rounded-sm"
        style={{ width: `min(100cqw, calc(100cqh * ${ratio}))`, aspectRatio: `${image.width} / ${image.height}` }}
        onPointerDown={(e) => {
          if (zoom === 1 || e.button !== 0) return;
          drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) > 4) {
            d.moved = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (d.moved) setOffset(clamp(d.ox + dx, d.oy + dy));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onDoubleClick={() => setZoom(zoomIndex === ZOOMS.length - 1 ? 0 : zoomIndex + 1)}
      >
        <div
          className={`relative h-full w-full transition-transform duration-500 ease-silk ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
        >
          <Image src={image} alt={alt} fill sizes="(min-width: 1024px) 65vw, 100vw" quality={85} placeholder="blur" className="select-none object-contain" draggable={false} />
          {children}
        </div>
      </div>

      <div className="absolute bottom-3 right-3 flex gap-1.5">
        <button type="button" className="icon-btn bg-tone-bg/85 backdrop-blur" onClick={() => setZoom(zoomIndex - 1)} disabled={zoomIndex === 0} aria-label="Zoom out">
          <Minus />
        </button>
        <button type="button" className="icon-btn bg-tone-bg/85 backdrop-blur" onClick={() => setZoom(zoomIndex + 1)} disabled={zoomIndex === ZOOMS.length - 1} aria-label="Zoom in">
          <Plus />
        </button>
      </div>
    </div>
  );
}
