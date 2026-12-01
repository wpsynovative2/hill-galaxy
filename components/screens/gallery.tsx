import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import { Chevron, CloseIcon } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { amenities } from "@/content/project";
import { renders } from "@/content/renders";
import { pad2, site } from "@/content/site";

type Item = { src: StaticImageData; alt: string; category: string; caption: string };

const categories = ["Elevation", "Amenities"] as const;
const items: Item[] = [
  ...Object.values(renders).map((r) => ({ src: r.src, alt: r.alt, category: "Elevation", caption: r.time === "day" ? "By day" : "At dusk" })),
  ...amenities.map((a) => ({ src: a.image, alt: `${a.name}: representational image`, category: "Amenities", caption: a.name })),
];

// Where each card sits: in front, either side, or tucked behind.
const place = {
  center: "translate3d(-50%, -50%, 0) scale(1)",
  left: "translate3d(-156%, -50%, 0) scale(.9)",
  right: "translate3d(56%, -50%, 0) scale(.9)",
  back: "translate3d(-50%, -50%, 0) scale(.94)",
};

/** A carousel: the picture in front, its neighbours dimmed either side. */
export function GalleryScreen() {
  const [category, setCategory] = useState<(typeof categories)[number]>("Elevation");
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const shown = items.filter((i) => i.category === category);
  const current = shown[index];
  const step = (d: number) => setIndex((i) => (i + d + shown.length) % shown.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.target as HTMLElement).closest?.('input, select, [role="dialog"]:not([data-gallery])')) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
      if (e.key === "Escape" && full) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="page page-scroll grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(14rem,1fr)_auto_auto] gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle id="gallery" title="Gallery" subtitle="Curated visions of Hill Galaxy" className="flex-1 basis-64" />
        <div data-reveal="" role="group" aria-label="Gallery" className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={category === c}
              onClick={() => {
                setCategory(c);
                setIndex(0);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div data-reveal="fade" data-own-gesture="" className="relative min-h-0 overflow-hidden [container-type:size]" role="region" aria-roledescription="carousel" aria-label="Gallery images">
        {shown.map((item, i) => {
          const offset = (i - index + shown.length) % shown.length;
          const at = offset === 0 ? "center" : offset === 1 ? "right" : offset === shown.length - 1 ? "left" : "back";
          const near = Math.min(offset, shown.length - offset) <= 2;
          return (
            <figure
              key={item.src.src}
              aria-hidden={offset !== 0}
              className={`absolute top-1/2 left-1/2 m-0 aspect-16/10 w-[min(64cqw,calc(100cqh*1.45))] overflow-hidden rounded-sm border border-gold-500/30 bg-plum-950 shadow-[0_30px_70px_-35px_rgba(0,0,0,.7)] transition-[transform,opacity,filter] duration-900 ease-silk max-md:w-[min(94cqw,calc(100cqh*1.45))] ${at === "center" ? "z-10" : "z-0"} ${at === "left" || at === "right" ? "max-md:opacity-0!" : ""}`}
              style={{ transform: place[at], opacity: at === "back" ? 0 : at === "center" ? 1 : 0.35, filter: at === "center" ? "none" : "saturate(.7) brightness(.75)" }}
            >
              {near && <Image src={item.src} alt={item.alt} fill sizes="(max-width: 767px) 94vw, 64vw" className="object-cover select-none" draggable={false} />}
              {at === "center" ? (
                <button type="button" className="absolute inset-0 cursor-zoom-in" onClick={() => setFull(true)} aria-label={`View ${item.category.toLowerCase()} image full screen`} />
              ) : (
                (at === "left" || at === "right") && (
                  <button type="button" className="absolute inset-0" onClick={() => step(at === "left" ? -1 : 1)} aria-label={at === "left" ? "Previous image" : "Next image"} />
                )
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-ink/80 to-transparent" />
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-[clamp(0.9rem,2vw,1.4rem)]">
                <span className="min-w-0">
                  <span className="block text-[0.6rem] tracking-[0.34em] text-gold-200 uppercase">{item.category}</span>
                  <span className="mt-1.5 block font-display text-[clamp(1rem,min(1.8vw,3.4vh),1.6rem)] leading-tight text-ivory">{item.caption}</span>
                </span>
                <span className="num text-[0.7rem] text-ivory/80">{`${pad2(i + 1)} / ${pad2(shown.length)}`}</span>
              </figcaption>
              <p className="pointer-events-none absolute top-3 right-3 text-[0.5rem] tracking-[0.22em] text-ivory/75 uppercase">
                {item.category === "Elevation" ? "Architect’s impression" : "Representational image"}
              </p>
            </figure>
          );
        })}
        <span className="visually-hidden" aria-live="polite">
          {current.caption}, {index + 1} of {shown.length}
        </span>
      </div>

      <div data-reveal="" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 text-[0.6rem] tracking-[0.3em] text-muted uppercase">{category === "Elevation" ? "Architect’s impression" : "Representational images"}</p>
        <div className="flex items-center gap-3">
          <button type="button" className="btn-icon" onClick={() => step(-1)} disabled={shown.length < 2} aria-label="Previous image">
            <Chevron direction="left" />
          </button>
          <p className="num w-16 text-center text-base text-fg">
            {pad2(index + 1)} <span className="text-muted">/ {pad2(shown.length)}</span>
          </p>
          <button type="button" className="btn-icon" onClick={() => step(1)} disabled={shown.length < 2} aria-label="Next image">
            <Chevron />
          </button>
        </div>
      </div>
      <p data-reveal="" className="border-t border-line pt-3 text-[0.58rem] leading-relaxed text-muted">
        <span className="font-medium tracking-[0.16em] uppercase">Disclaimer: </span>
        {site.disclaimer}
      </p>

      {full && (
        <div
          role="dialog"
          data-gallery=""
          aria-modal="true"
          aria-label={`${current.category} image, full screen`}
          onClick={() => setFull(false)}
          className="absolute inset-0 z-70 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center bg-ink/95 p-[clamp(1rem,4vw,4rem)] backdrop-blur-md"
        >
          <div className="relative size-full" onClick={(e) => e.stopPropagation()}>
            <Image src={current.src} alt={current.alt} fill sizes="100vw" className="rounded-sm object-contain" />
          </div>
          <button type="button" className="btn-icon absolute top-5 right-(--gutter)" onClick={() => setFull(false)} aria-label="Close full screen">
            <CloseIcon />
          </button>
          <button
            type="button"
            className="btn-icon absolute top-1/2 left-(--gutter)"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Previous image"
          >
            <Chevron direction="left" />
          </button>
          <button
            type="button"
            className="btn-icon absolute top-1/2 right-(--gutter)"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Next image"
          >
            <Chevron />
          </button>
        </div>
      )}
    </section>
  );
}
