"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useMenu } from "@/components/shell/site-shell";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import type { GalleryCategory, GalleryItem } from "@/content/gallery";

export function GalleryViewer({
  items,
  filters,
}: {
  items: GalleryItem[];
  filters: { id: GalleryCategory | "all"; label: string }[];
}) {
  const { open } = useMenu();
  const [filter, setFilter] = useState<GalleryCategory | "all">("all");
  const [activeId, setActiveId] = useState(items[0].id);
  const shown = filter === "all" ? items : items.filter((i) => i.category === filter);
  const index = Math.max(0, shown.findIndex((i) => i.id === activeId));
  const active = shown[index];
  const thumbs = useRef<HTMLDivElement>(null);
  const swipe = useRef<number | null>(null);

  const go = (i: number) => setActiveId(shown[(i + shown.length) % shown.length].id);

  useEffect(() => {
    if (open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setActiveId(shown[(index + 1) % shown.length].id);
      if (e.key === "ArrowLeft") setActiveId(shown[(index - 1 + shown.length) % shown.length].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, shown]);

  useEffect(() => {
    thumbs.current
      ?.querySelector<HTMLElement>(`[data-id="${active.id}"]`)
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active.id]);

  return (
    <div className="absolute inset-0 flex flex-col">
      {/* Stage */}
      <div
        className="relative min-h-0 flex-1 touch-pan-y"
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const dx = e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > 60) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        {shown.map((item, i) => {
          // Mount only the current image and its neighbours; the rest load on demand.
          const distance = Math.min(Math.abs(i - index), shown.length - Math.abs(i - index));
          if (distance > 1) return null;
          return (
          <div
            key={item.id}
            aria-hidden={item.id !== active.id}
            className={`absolute inset-0 transition-opacity duration-700 ease-silk ${item.id === active.id ? "opacity-100" : "opacity-0"}`}
          >
            <Image src={item.src} alt="" fill sizes="30vw" quality={75} className="scale-110 object-cover opacity-45 blur-2xl" />
            <div className="absolute inset-x-0 bottom-0 top-(--header-h) px-(--gutter) pb-4">
              <div className="relative h-full w-full">
                <Image
                  src={item.src}
                  alt={item.id === active.id ? item.alt : ""}
                  fill
                  sizes="(min-width: 1024px) 85vw, 100vw"
                  quality={85}
                  placeholder="blur"
                  className="object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,.45)]"
                />
              </div>
            </div>
          </div>
          );
        })}

        <button type="button" onClick={() => go(index - 1)} aria-label="Previous image" className="icon-btn absolute left-(--gutter) top-1/2 -translate-y-1/2 bg-midnight-950/45 backdrop-blur-md max-sm:hidden">
          <ChevronLeft />
        </button>
        <button type="button" onClick={() => go(index + 1)} aria-label="Next image" className="icon-btn absolute right-(--gutter) top-1/2 -translate-y-1/2 bg-midnight-950/45 backdrop-blur-md max-sm:hidden">
          <ChevronRight />
        </button>
      </div>

      {/* Caption, filters and thumbnails */}
      <div className="relative border-t border-tone-line bg-midnight-950/80 px-(--gutter) pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-baseline gap-4">
            <h1 className="display text-[1.6rem]">Gallery</h1>
            <p className="truncate text-[0.85rem] text-tone-muted" aria-live="polite">
              <span className="mr-3 tabular-nums text-champagne-300">
                {index + 1} / {shown.length}
              </span>
              {active.alt}
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Show">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={f.id === filter}
                onClick={() => {
                  setFilter(f.id);
                  const first = f.id === "all" ? items[0] : items.find((i) => i.category === f.id);
                  if (first && !(f.id === "all" || active.category === f.id)) setActiveId(first.id);
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div ref={thumbs} data-scrollable className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 py-1">
          {shown.map((item, i) => (
            <button
              key={item.id}
              data-id={item.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show image ${i + 1}: ${item.alt}`}
              aria-current={item.id === active.id ? "true" : undefined}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-[3px] transition-[opacity,box-shadow] duration-300 sm:h-16 sm:w-24 ${
                item.id === active.id ? "opacity-100 shadow-[0_0_0_1.5px_var(--color-champagne-300)]" : "opacity-55 hover:opacity-90"
              }`}
            >
              <Image src={item.src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
        <p className="credit mt-2 text-right text-[0.58rem]!">Representational images</p>
      </div>
    </div>
  );
}
