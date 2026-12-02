import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Chevron } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { amenitiesIntro, amenityGroups, amenityList } from "@/content/amenities";
import { pad2 } from "@/content/site";
import { useExperience } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { useStepper } from "@/lib/use-stepper";

const SLIDE_MS = 4000;

/** Groups across the top, the amenity in a large frame, its group listed beside it. */
export function AmenitiesScreen() {
  const [index, setIndex] = useState(0);
  const { menuOpen } = useExperience();
  const root = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const amenity = amenityList[index];
  const group = amenityGroups.find((g) => g.id === amenity.group)!;
  const inGroup = group.items.findIndex((a) => a.id === amenity.id);
  const go = (i: number) => setIndex((i + amenityList.length) % amenityList.length);

  useStepper(root, { onNext: () => go(index + 1), onPrev: () => go(index - 1), lock: 700, keys: true });

  // Within a group the slides advance on their own.
  useEffect(() => {
    if (menuOpen || prefersReducedMotion()) return;
    const t = setTimeout(() => {
      const nextInGroup = (inGroup + 1) % group.items.length;
      setIndex(amenityList.findIndex((a) => a.id === group.items[nextInGroup].id));
    }, SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, inGroup, group, menuOpen]);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => gsap.from("[data-amenity-copy]", { autoAlpha: 0, y: 10, duration: 0.7, stagger: 0.05, ease: "silk" }), copy);
    return () => ctx.revert();
  }, [index]);

  return (
    <section
      ref={root}
      className="page page-scroll grid grid-cols-[minmax(0,1fr)] content-start gap-[clamp(1rem,3vh,2rem)] split:grid-rows-[auto_minmax(0,1fr)_auto] split:content-stretch roomy:grid-rows-[auto_auto_minmax(0,1fr)_auto]"
    >
      <PageTitle id="amenities" title={amenitiesIntro.title} subtitle={amenitiesIntro.line} />

      <div data-reveal="" role="tablist" aria-label="Groups" data-own-gesture="" className="hidden gap-[clamp(1.25rem,3vw,2.75rem)] overflow-x-auto border-b border-line roomy:flex">
        {amenityGroups.map((g) => {
          const on = g.id === group.id;
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={on}
              onClick={() => setIndex(amenityList.findIndex((a) => a.group === g.id))}
              className={`relative flex shrink-0 items-baseline gap-2 pb-3 text-[0.72rem] font-medium tracking-[0.24em] uppercase transition-colors duration-500 ${on ? "text-fg" : "text-muted hover:text-fg"}`}
            >
              {g.label}
              <span className="num text-[0.6rem] text-muted">{pad2(g.items.length)}</span>
              <span className={`absolute inset-x-0 -bottom-px h-[2px] origin-left bg-accent transition-transform duration-500 ease-silk ${on ? "scale-x-100" : "scale-x-0"}`} />
            </button>
          );
        })}
      </div>

      <div className="grid gap-[clamp(1.25rem,3vw,3rem)] split:min-h-0 split:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] split:grid-rows-[minmax(0,1fr)]">
        <figure data-reveal="mask" className="relative m-0 aspect-[16/10] overflow-hidden rounded-sm border border-gold-500/25 bg-navy-950 split:aspect-auto split:min-h-0">
          {amenityList.map((a, i) => (
            <Image
              key={a.id}
              src={a.image}
              alt={i === index ? `${a.name}: representational image` : ""}
              fill
              sizes="(min-width: 64rem) 60vw, 100vw"
              loading={i === 0 ? "eager" : "lazy"}
              className={`object-cover transition-[opacity,scale] duration-700 ease-silk ${i === index ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}
            />
          ))}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/85 via-ink/20 via-45% to-transparent" />
          <div className="absolute top-[clamp(0.9rem,2vw,1.5rem)] left-[clamp(1rem,2.6vw,2.5rem)] flex gap-1.5" aria-hidden="true">
            {group.items.map((a, i) => (
              <span key={a.id} className="relative h-0.5 w-8 overflow-hidden bg-ivory/30">
                {i < inGroup && <span className="absolute inset-0 bg-gold-300" />}
                {i === inGroup && <span key={`${index}`} className="slide-fill absolute inset-0 bg-gold-300 motion-reduce:animate-none" style={{ ["--slide-time" as string]: `${SLIDE_MS}ms` }} />}
              </span>
            ))}
          </div>
          <p className="pointer-events-none absolute top-[clamp(0.9rem,2vw,1.5rem)] right-[clamp(1rem,2.6vw,2.5rem)] text-[0.5rem] tracking-[0.22em] text-ivory/70 uppercase">
            Representational image
          </p>
          <figcaption ref={copy} className="absolute inset-x-0 bottom-0 px-[clamp(1.1rem,2.6vw,2.5rem)] pb-[clamp(1rem,3vh,2.25rem)] text-ivory">
            <p data-amenity-copy="" className="text-[0.62rem] tracking-[0.3em] text-gold-200 uppercase">
              {group.label} · <span className="num">{`${pad2(index + 1)} / ${pad2(amenityList.length)}`}</span>
            </p>
            <p data-amenity-copy="" className="mt-2 font-display text-[clamp(1.6rem,3vw,2.8rem)] leading-tight">
              {group.tagline}
            </p>
            <p data-amenity-copy="" className="mt-2 max-w-[48ch] text-[0.9rem] leading-relaxed text-ivory/85">
              {amenity.description}
            </p>
          </figcaption>
        </figure>

        <div data-reveal="" className="flex min-h-0 flex-col">
          <p className="text-right font-display text-[clamp(1rem,1.5vw,1.3rem)] text-gold-200/90">{group.note}</p>
          <ol className="mt-4 border-t border-line">
            {group.items.map((a) => {
              const i = amenityList.findIndex((x) => x.id === a.id);
              const on = i === index;
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setIndex(i)} className="group flex w-full items-baseline gap-4 border-b border-line py-3 text-left" aria-current={on || undefined}>
                    <span className={`num w-6 shrink-0 text-[0.66rem] transition-colors duration-500 ${on ? "text-accent" : "text-muted"}`}>{pad2(i + 1)}</span>
                    <span
                      className={`min-w-0 font-display text-[clamp(1rem,min(1.6vw,3vh),1.6rem)] leading-tight transition-[color,translate] duration-500 ease-silk group-hover:translate-x-1 ${on ? "text-fg" : "text-muted group-hover:text-fg"}`}
                    >
                      {a.name}
                    </span>
                    <span className={`ml-auto h-px shrink-0 self-center bg-accent transition-[width] duration-500 ease-silk ${on ? "w-8" : "w-0"}`} />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div data-reveal="" className="flex items-center justify-end gap-4">
        <button type="button" className="btn-icon" aria-label="Previous amenity" onClick={() => go(index - 1)}>
          <Chevron direction="left" />
        </button>
        <p className="num text-[1.05rem] text-fg" aria-live="polite">
          {pad2(index + 1)} <span className="text-muted">/ {pad2(amenityList.length)}</span>
        </p>
        <button type="button" className="btn-icon" aria-label="Next amenity" onClick={() => go(index + 1)}>
          <Chevron />
        </button>
      </div>
    </section>
  );
}
