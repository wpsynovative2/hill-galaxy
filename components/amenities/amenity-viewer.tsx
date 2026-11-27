"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { useMenu } from "@/components/shell/site-shell";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { Credit } from "@/components/ui/page";
import type { Amenity } from "@/content/project";
import { useStepper } from "@/lib/use-stepper";

const order = (i: number) => ({ "--i": i, "--delay": "80ms" }) as CSSProperties;

export function AmenityViewer({ amenities }: { amenities: Amenity[] }) {
  const { open } = useMenu();
  const [index, setIndex] = useState(0);
  const count = amenities.length;
  const go = (i: number) => setIndex(((i % count) + count) % count);
  const amenity = amenities[index];

  useStepper({ enabled: !open, onNext: () => go(index + 1), onPrev: () => go(index - 1), lockMs: 700 });

  return (
    <div
      className="absolute inset-0"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      {amenities.map((a, i) => (
        <div key={a.id} aria-hidden={i !== index} className={`absolute inset-0 transition-opacity duration-900 ease-silk ${i === index ? "opacity-100" : "opacity-0"}`}>
          <Image
            src={a.image}
            alt={i === index ? `${a.name}: representational image` : ""}
            fill
            sizes="100vw"
            placeholder="blur"
            loading={i === 0 ? "eager" : "lazy"}
            className={`object-cover transition-transform duration-[2400ms] ease-silk ${i === index ? "scale-100" : "scale-[1.05]"}`}
          />
        </div>
      ))}
      <div className="absolute inset-0 bg-linear-to-t from-midnight-950/92 via-midnight-950/35 via-45% to-midnight-950/45 lg:bg-linear-to-r lg:from-midnight-950/90 lg:via-midnight-950/40 lg:via-40% lg:to-midnight-950/10" />
      <div className="absolute inset-0 hidden bg-linear-to-t from-midnight-950/75 via-transparent via-45% to-transparent lg:block" />

      <div className="relative flex h-full flex-col justify-end gap-8 px-(--gutter) pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-(--header-h) lg:flex-row lg:items-end lg:justify-between lg:pb-10">
        <div className="max-w-xl">
          <h1 className="display text-[clamp(2.1rem,4.4vw,4.25rem)] text-ivory">Amenities</h1>
          <p className="mt-3 max-w-[40ch] text-ivory/75">The 3rd floor is given over to residents. Here is what you will find there.</p>

          <div key={amenity.id} className="mt-[clamp(1.5rem,5vh,3.5rem)]" aria-live="polite">
            <p className="rise text-[0.8rem] tracking-[0.08em] text-champagne-300" style={order(0)}>
              {amenity.location}
            </p>
            <h2 className="rise mt-2 font-display text-[clamp(1.8rem,3vw,2.9rem)] leading-tight text-ivory" style={order(1)}>
              {amenity.name}
            </h2>
            <p className="rise mt-3 max-w-[40ch] leading-relaxed text-ivory/85" style={order(2)}>
              {amenity.description}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-3 text-ivory">
            <button type="button" className="icon-btn bg-midnight-950/40 backdrop-blur-md" onClick={() => go(index - 1)} aria-label="Previous amenity">
              <ChevronLeft />
            </button>
            <button type="button" className="icon-btn bg-midnight-950/40 backdrop-blur-md" onClick={() => go(index + 1)} aria-label="Next amenity">
              <ChevronRight />
            </button>
            <p className="ml-2 text-[0.8rem] tabular-nums text-ivory/70">
              {index + 1} / {count}
            </p>
          </div>
        </div>

        <ul aria-label="All amenities" data-scrollable className="no-scrollbar -mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
          {amenities.map((a, i) => (
            <li key={a.id} className="shrink-0">
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index ? "true" : undefined}
                className={`group flex items-center gap-3 rounded-full border px-4 py-2 text-[0.85rem] transition-colors duration-300 lg:rounded-none lg:border-0 lg:px-0 lg:py-1.5 lg:text-right ${
                  i === index ? "border-champagne-300 text-ivory" : "border-ivory/25 text-ivory/65 hover:text-ivory"
                }`}
              >
                <span className={`hidden h-px transition-[width,background-color] duration-500 lg:block ${i === index ? "w-10 bg-champagne-300" : "w-5 bg-ivory/35"}`} />
                {a.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <Credit className="absolute right-(--gutter) top-[calc(var(--header-h)+0.5rem)]" />
    </div>
  );
}
