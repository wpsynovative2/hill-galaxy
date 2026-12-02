import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CloseIcon, FullscreenIcon } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { pad2 } from "@/content/site";
import { specifications as specs } from "@/content/specifications";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** Categories on the left, a picture in the middle, the list on the right. */
export function SpecificationsScreen() {
  const [active, setActive] = useState(0);
  const [full, setFull] = useState(false);
  const detail = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shown = useRef(0);
  const spec = specs[active];

  useLayoutEffect(() => {
    if (shown.current === active) return;
    shown.current = active;
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "silk" } })
        .from("[data-spec-title]", { autoAlpha: 0, y: 12, duration: 0.8 }, 0.15)
        .from("[data-spec-rule]", { scaleX: 0, transformOrigin: "0 50%", duration: 0.9, stagger: 0.06 }, 0.2)
        .from("[data-spec-item]", { autoAlpha: 0, y: 8, duration: 0.7, stagger: 0.06 }, 0.25);
    }, detail);
    return () => ctx.revert();
  }, [active]);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => gsap.from("[data-spec-image]", { autoAlpha: 0, scale: 1.03, duration: 1, ease: "silk" }), picture);
    return () => ctx.revert();
  }, [spec.image]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in step) next = (active + step[e.key] + specs.length) % specs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = specs.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="page page-scroll flex flex-col gap-6 split:grid split:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] split:gap-x-[5vw]">
      <div className="flex shrink-0 flex-col gap-6 split:min-h-0 split:shrink split:justify-center-safe">
        <PageTitle id="specifications" title="Specifications" subtitle="Crafted in detail" />
        <div
          role="tablist"
          aria-label="Specification categories"
          aria-orientation="vertical"
          onKeyDown={onKeyDown}
          data-reveal=""
          data-own-gesture=""
          className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 split:flex-col split:gap-0 split:overflow-visible"
        >
          {specs.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              id={`spec-tab-${s.id}`}
              aria-selected={active === i}
              aria-controls="spec-panel"
              tabIndex={active === i ? 0 : -1}
              onClick={() => setActive(i)}
              className={`group flex min-h-11 shrink-0 items-center gap-4 text-left transition-colors duration-500 split:border-b split:border-line split:py-1 stack:rounded-full stack:border stack:px-4 ${active === i ? "text-gold-300 stack:border-gold-500 stack:bg-gold-500 stack:text-midnight" : "text-fg/80 hover:text-fg stack:border-line"}`}
            >
              <span className={`num hidden text-[0.68rem] split:inline ${active === i ? "text-gold-400" : "text-muted"}`}>{pad2(i + 1)}</span>
              <span className="text-[0.74rem] font-medium tracking-[0.18em] uppercase split:transition-transform split:duration-700 split:group-hover:translate-x-1.5">
                {s.title}
              </span>
              <span className={`ml-auto hidden size-1.5 rounded-full bg-gold-400 transition-opacity duration-700 split:block ${active === i ? "opacity-100" : "opacity-0"}`} />
            </button>
          ))}
        </div>
      </div>

      <div id="spec-panel" role="tabpanel" aria-labelledby={`spec-tab-${spec.id}`} className="grid shrink-0 gap-[clamp(1.5rem,3vw,3rem)] md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:items-center split:min-h-0 split:shrink">
        <div ref={picture} data-reveal="mask" className="relative mx-auto aspect-[3/4] w-full max-w-[26rem] overflow-hidden rounded-sm border border-gold-500/25 bg-navy-950 md:max-h-[72vh]">
          {/* eslint-disable-next-line @next/next/no-img-element -- crossfades per category */}
          <img key={spec.image} data-spec-image="" src={spec.image} alt={spec.alt} className="absolute inset-0 size-full object-cover" />
          <button type="button" className="btn-icon absolute top-3 right-3" aria-label="View larger" onClick={() => setFull(true)}>
            <FullscreenIcon />
          </button>
          <p className="pointer-events-none absolute bottom-2.5 left-3 text-[0.5rem] tracking-[0.2em] text-ivory/80 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,.6)]">
            Architect’s impression
          </p>
        </div>
        <div ref={detail} data-reveal="">
          <p className="num text-[0.7rem] text-gold-300">
            {pad2(active + 1)} / {pad2(specs.length)}
          </p>
          <div data-spec-title="">
            <h2 className="display mt-3 text-[clamp(1.8rem,3.2vw,3.2rem)] text-fg">{spec.title}</h2>
            <p className="mt-3 text-[0.62rem] tracking-[0.24em] text-gold-300/90 uppercase">{spec.tagline}</p>
          </div>
          <ul className="mt-6">
            {spec.items.map((item) => (
              <li key={item} className="relative">
                <span data-spec-rule="" className="block h-px bg-line" aria-hidden="true" />
                <p data-spec-item="" className="flex gap-4 py-3 text-[clamp(0.9rem,1.05vw,1.05rem)] leading-snug text-fg">
                  <span className="mt-[0.55em] size-1 shrink-0 rounded-full bg-gold-400" aria-hidden="true" />
                  {item}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {full && (
        <div role="dialog" aria-modal="true" aria-label={spec.alt} className="fixed inset-0 z-[70] grid place-items-center bg-ink/92 p-[clamp(1rem,4vw,3rem)]" onClick={() => setFull(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- lightbox */}
          <img src={spec.image} alt={spec.alt} className="max-h-full max-w-full rounded-sm object-contain" />
          <button type="button" className="btn-icon absolute top-4 right-4" aria-label="Close" onClick={() => setFull(false)}>
            <CloseIcon />
          </button>
        </div>
      )}
    </section>
  );
}
