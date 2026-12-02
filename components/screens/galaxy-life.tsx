import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { HillGalaxyLogo } from "@/components/brand/logos";
import { galaxyLife as G, glyph, phase, theGalaxyLife } from "@/components/brand/type-art";
import { TypeArtSvg } from "@/components/brand/type-art-svg";
import { ArrowLong } from "@/components/ui/icons";
import { chapters, galaxyLife } from "@/content/galaxy-life";
import { pad2 } from "@/content/site";
import { useExperience } from "@/lib/experience";
import { gsap, prefersReducedMotion, SplitText } from "@/lib/gsap";
import { drawDone, drawIn } from "@/lib/reveal";
import { setScene } from "@/lib/scene";
import { useStepper } from "@/lib/use-stepper";

/**
 * Six full-screen chapters, stepped by wheel, swipe, keys or the side index.
 * Each chapter's parts (`data-ch`) enter in order; lines rise out of masks,
 * artwork draws itself, rules extend.
 */
export function GalaxyLifeScreen() {
  const { go } = useExperience();
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLElement>(null);
  const shown = useRef<number | null>(null);
  const splits = useRef(new Map<Element, SplitText>());
  const tl = useRef<gsap.core.Timeline | null>(null);
  const last = chapters.length - 1;
  const goTo = (n: number | ((i: number) => number)) => setIndex((i) => Math.max(0, Math.min(last, typeof n === "function" ? n(i) : n)));

  useStepper(root, { onNext: () => goTo((i) => i + 1), onPrev: () => goTo((i) => i - 1), lock: 650 });

  useEffect(() => setScene(chapters[index].scene), [index]);

  // Hide everything, then once fonts are in, split the line-by-line text and play chapter one.
  useLayoutEffect(() => {
    const el = root.current!;
    const map = splits.current;
    gsap.set([...el.querySelectorAll("[data-chapter]"), el.querySelector("[data-frame]")], { autoAlpha: 0 });
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      el.querySelectorAll('[data-ch="lines"]').forEach((node) => {
        map.set(node, SplitText.create(node, { type: "lines", mask: "lines", linesClass: "split-line" }));
      });
      tl.current = playChapter(el, map, null, 0);
      shown.current = 0;
    });
    return () => {
      cancelled = true;
      tl.current?.kill();
      map.forEach((s) => s.revert());
      map.clear();
    };
  }, []);

  useLayoutEffect(() => {
    if (shown.current === null || shown.current === index) return;
    tl.current?.kill();
    tl.current = playChapter(root.current!, splits.current, shown.current, index);
    shown.current = index;
  }, [index]);

  const atEnd = index === last;
  return (
    <section ref={root} className="absolute inset-0 overflow-hidden" aria-roledescription="presentation" aria-label="Galaxy life">
      <Frame />
      <PhaseChapter active={index === 0} />
      <ArrivalChapter active={index === 1} />
      <LandmarkChapter active={index === 2} />
      <HomebuyersChapter active={index === 3} />
      <DesiredChapter active={index === 4} />
      <TogetherChapter active={index === 5} />

      <nav
        data-reveal="fade"
        aria-label="Chapters"
        className="absolute top-1/2 right-(--gutter) z-10 hidden -translate-y-1/2 flex-col items-end gap-1 xl:flex short:hidden"
      >
        {chapters.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => goTo(i)}
            aria-current={index === i ? "step" : undefined}
            className="group relative flex min-h-11 min-w-11 items-center justify-end gap-4 text-ivory"
          >
            <span className="pointer-events-none absolute right-full mr-3 translate-x-2 text-[0.58rem] tracking-[0.3em] whitespace-nowrap uppercase opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-80 group-focus-visible:translate-x-0 group-focus-visible:opacity-80">
              {c.label}
            </span>
            <span className={`h-px transition-all duration-700 ${index === i ? "w-6 bg-gold-200" : "w-2.5 bg-ivory/40 group-hover:w-4"}`} />
            <span className="num w-5 text-[0.68rem] opacity-80">{pad2(i + 1)}</span>
          </button>
        ))}
      </nav>

      <div
        data-reveal="fade"
        className="absolute inset-x-(--gutter) bottom-[max(clamp(1rem,4vh,2.5rem),var(--credit-space))] z-10 flex items-center justify-between gap-4 text-ivory"
      >
        <p className="num text-[0.72rem]" aria-live="polite">
          <span className="text-gold-200">{pad2(index + 1)}</span>
          {" / "}
          {pad2(chapters.length)}
          <span className="visually-hidden">, {chapters[index].label}</span>
        </p>
        <div className="flex items-center gap-3">
          <button type="button" className="btn-icon" onClick={() => goTo((i) => i - 1)} disabled={index === 0} aria-label="Previous chapter">
            <svg viewBox="0 0 24 24">
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>
          {atEnd ? (
            <button type="button" className="btn-lux" onClick={() => go("/tower")}>
              The tower
              <ArrowLong />
            </button>
          ) : (
            <button type="button" className="btn-lux" onClick={() => goTo((i) => i + 1)}>
              Continue
              <ArrowLong />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Hide the old chapter and bring in the new one, part by part. */
function playChapter(el: HTMLElement, splits: Map<Element, SplitText>, from: number | null, to: number) {
  const all = [...el.querySelectorAll<HTMLElement>("[data-chapter]")];
  const prev = from === null || from === to ? null : all[from];
  const next = all[to];
  const first = !prev;
  const dir = from !== null && to < from ? -1 : 1;
  all.forEach((c) => c !== next && c !== prev && gsap.set(c, { autoAlpha: 0 }));

  const still = prefersReducedMotion();
  const t = gsap.timeline({ defaults: { ease: "power3.out" } });
  const frame = el.querySelector("[data-frame]");
  const framed = !!chapters[to].framed;
  if (still) gsap.set(frame, { autoAlpha: framed ? 1 : 0 });
  else t.to(frame, { autoAlpha: framed ? 1 : 0, duration: first ? 1.2 : 0.5, ease: "power2.inOut" }, 0);

  if (prev) {
    if (still) gsap.set(prev, { autoAlpha: 0 });
    else
      t.to(prev, { autoAlpha: 0, duration: 0.35, ease: "power2.inOut" }, 0).to(
        prev.querySelectorAll('[data-ch]:not([data-ch="image"])'),
        { y: -14 * dir, duration: 0.35, ease: "power2.in" },
        0,
      );
  }
  gsap.set(next, { autoAlpha: 1 });

  const parts = [...next.querySelectorAll<HTMLElement>("[data-ch]")];
  gsap.set(parts, { clearProps: "opacity,visibility,filter,transform" });
  parts.forEach((p) => {
    const s = splits.get(p);
    if (s) gsap.set(s.lines, { clearProps: "transform" });
  });
  if (still) {
    drawDone(next);
    return t;
  }

  const base = first ? 0.1 : 0.12;
  const gap = first ? 0.07 : 0.045;
  parts.forEach((p, i) => {
    const at = base + Math.min(i * gap, first ? 0.7 : 0.3);
    const split = splits.get(p);
    const kind = p.dataset.ch;
    if (split)
      t.from(split.lines, { yPercent: 100 * dir, duration: first ? 1 : 0.7, stagger: first ? 0.08 : 0.05, ease: first ? "silk" : "power3.out" }, at);
    else if (kind === "image") t.from(p, { scale: 1.03, autoAlpha: 0, duration: first ? 1.6 : 0.8, ease: "power2.out" }, 0);
    else if (kind === "rule") t.from(p, { scaleX: 0, duration: first ? 1.1 : 0.7 }, at);
    else if (kind === "glyph") t.from(p, { autoAlpha: 0, duration: first ? 1.6 : 0.7, ease: "power2.out" }, at);
    else if (kind === "draw") t.add(drawIn(p, gsap.timeline()).timeScale(first ? 1 : 1.7), at);
    else t.from(p, { autoAlpha: 0, y: 16 * dir, duration: first ? 1 : 0.65 }, at);
  });
  return t;
}

function Chapter({ active, label, className = "", children }: { active: boolean; label: string; className?: string; children: ReactNode }) {
  return (
    <section data-chapter="" aria-label={label} aria-hidden={!active} inert={!active} className={`absolute inset-0 ${className}`}>
      {children}
    </section>
  );
}

/** The gilt frame around the first two chapters. */
function Frame() {
  return (
    <div
      data-frame=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-[clamp(0.75rem,2.6vw,2.75rem)] top-[calc(var(--header-h)+0.25rem)] bottom-[clamp(4.5rem,11vh,6.75rem)] short:bottom-16"
    >
      <div className="absolute inset-0 rounded-[2px] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-navy-950)_96%,transparent),color-mix(in_srgb,var(--color-navy-900)_93%,transparent)_55%,color-mix(in_srgb,var(--color-navy-900)_72%,transparent))] shadow-[0_30px_80px_-40px_color-mix(in_srgb,var(--color-ink)_80%,transparent)]" />
      <div className="absolute inset-0 rounded-[2px] border border-gold-300/55" />
      <div className="absolute -inset-[clamp(0.3rem,0.6vw,0.55rem)] rounded-[3px] border border-gold-100/30" />
    </div>
  );
}

const centred = "page page-scroll flex flex-col items-center justify-center-safe pb-[clamp(5.5rem,13vh,8rem)] text-center short:pb-20";
const statement = "text-[clamp(0.85rem,min(3.6vw,3.2vh),2.2rem)] font-medium tracking-[0.06em] text-ivory uppercase";

function PhaseChapter({ active }: { active: boolean }) {
  const { lead, line, label } = galaxyLife.phase;
  return (
    <Chapter active={active} label={label}>
      <div className={centred}>
        <h1 tabIndex={-1} className="flex flex-col items-center outline-none" aria-label={label}>
          <span data-ch="" aria-hidden="true" className={statement}>
            {lead}
          </span>
          <TypeArtSvg
            art={phase}
            data-ch="draw"
            className="mt-[clamp(0.6rem,2vh,1.25rem)] block h-[clamp(9rem,min(36vw,34vh),24rem)] w-auto text-gold-300 short:mt-2 short:h-[clamp(7rem,30vh,10rem)]"
          />
          <span data-ch="" aria-hidden="true" className={`mt-[clamp(0.9rem,4.4vh,2.6rem)] short:mt-2 ${statement}`}>
            {line}
          </span>
        </h1>
      </div>
    </Chapter>
  );
}

function ArrivalChapter({ active }: { active: boolean }) {
  const { lead, line, label } = galaxyLife.arrival;
  return (
    <Chapter active={active} label={label}>
      <div className={centred}>
        <p data-ch="" className="pl-[0.34em] font-display text-[clamp(1rem,min(2vw,3.6vh),1.9rem)] tracking-[0.34em] text-gold-300 uppercase">
          {lead}
        </p>
        <h1 tabIndex={-1} className="mt-[clamp(0.6rem,2.2vh,1.4rem)] text-gold-300 outline-none" aria-label={label}>
          <TypeArtSvg art={G} data-ch="draw" className="block h-auto w-[clamp(14rem,min(56vw,62vh),40rem)]" />
        </h1>
        <p
          data-ch=""
          className="mt-[clamp(0.9rem,3vh,1.75rem)] pl-[0.42em] font-display text-[clamp(0.85rem,min(1.4vw,2.6vh),1.25rem)] tracking-[0.42em] text-gold-300/95 uppercase short:mt-2"
        >
          {line}
        </p>
      </div>
    </Chapter>
  );
}

function LandmarkChapter({ active }: { active: boolean }) {
  return (
    <Chapter active={active} label={galaxyLife.landmark.line}>
      <div className="page page-scroll grid [align-content:safe_center] items-center gap-y-16 text-ivory sm:pr-[calc(var(--gutter)+4rem)] md:grid-cols-2 short:gap-y-6">
        <h2
          data-ch="lines"
          className="mx-auto max-w-[30ch] text-center text-[clamp(0.8rem,1.15vw,1.15rem)] leading-[2.2] font-medium tracking-[0.24em] uppercase drop-shadow-[0_1px_12px_color-mix(in_srgb,var(--color-gold-800)_35%,transparent)]"
        >
          {galaxyLife.landmark.line}
        </h2>
        <div data-ch="" className="flex w-full flex-col items-center">
          <p className="mb-4 pl-[0.9em] text-[0.6rem] tracking-[0.9em] text-ivory/85 uppercase short:mb-3">Presenting</p>
          <HillGalaxyLogo
            title="Hill Galaxy Phase 2"
            className="h-auto w-[min(100%,clamp(12rem,20vw,21rem))] text-ivory drop-shadow-[0_1px_16px_color-mix(in_srgb,var(--color-gold-800)_35%,transparent)]"
          />
        </div>
      </div>
    </Chapter>
  );
}

/** A large faint letter behind the two middle chapters. */
function Glyph() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-[-1vw] -translate-y-1/2 select-none max-md:left-1/2 max-md:-translate-x-1/2 max-md:opacity-50"
    >
      <TypeArtSvg art={glyph} data-ch="glyph" className="block h-[clamp(18rem,min(58vw,80vh),64rem)] w-auto text-navy-700/60" />
    </div>
  );
}

function HomebuyersChapter({ active }: { active: boolean }) {
  const { title, lead, body } = galaxyLife.homebuyers;
  return (
    <Chapter active={active} label={title.join(" ")}>
      <Glyph />
      <div className="page page-scroll grid [align-content:safe_center] items-center gap-10 pb-[clamp(5rem,12vh,7.5rem)] sm:pr-[calc(var(--gutter)+4rem)] md:grid-cols-2 md:gap-[6vw] short:pb-16">
        <h2
          data-ch="lines"
          className="display text-center text-[clamp(1.8rem,min(3.4vw,6.6vh),3.8rem)] leading-[1.16] text-gold-300 drop-shadow-[0_2px_18px_color-mix(in_srgb,var(--color-navy-950)_55%,transparent)]"
        >
          {title[0]}
          <br />
          {title[1]}
          <br />
          {title[2]}
          <br />
          <span className="text-ivory">{title[3]}</span>
        </h2>
        <div className="relative mx-auto max-w-md md:mx-0 md:pl-[clamp(1.5rem,3vw,3rem)]">
          <span
            data-ch="rule"
            aria-hidden="true"
            className="absolute top-1 left-0 hidden h-[calc(100%-0.5rem)] w-px origin-top bg-linear-to-b from-gold-400/80 via-gold-500/40 to-transparent md:block"
          />
          <span data-ch="rule" aria-hidden="true" className="mb-6 block h-px w-14 origin-left bg-gold-500/70 md:hidden" />
          <p data-ch="" className="text-[clamp(1rem,min(1.45vw,2.8vh),1.4rem)] leading-[1.5] font-medium tracking-[0.01em] text-gold-300">
            {lead[0]}
            <br />
            {lead[1]}
          </p>
          <p data-ch="" className="mt-[clamp(1rem,3vh,1.75rem)] text-[clamp(0.9rem,1.05vw,1.1rem)] leading-[1.9] text-ivory/90">
            {body}
          </p>
        </div>
      </div>
    </Chapter>
  );
}

function DesiredChapter({ active }: { active: boolean }) {
  const { title, qualities } = galaxyLife.desired;
  return (
    <Chapter active={active} label={title.join(" ")}>
      <Glyph />
      <div className="page page-scroll grid [align-content:safe_center] items-center gap-x-[6vw] gap-y-10 pb-[clamp(5rem,12vh,7.5rem)] max-sm:gap-y-5 sm:pr-[calc(var(--gutter)+4rem)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] short:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] short:gap-y-4 short:pb-16">
        <h2
          data-ch="lines"
          className="display text-center text-[clamp(1.7rem,min(3.1vw,6vh),3.4rem)] leading-[1.16] text-gold-300 drop-shadow-[0_2px_18px_color-mix(in_srgb,var(--color-navy-950)_55%,transparent)] short:text-[clamp(1.2rem,4.4vh,1.8rem)]"
        >
          <span className="text-ivory">{title[0]}</span>
          <br />
          {title[1]}
          <br />
          {title[2]}
        </h2>
        <ol className="grid gap-x-[clamp(1.5rem,3vw,3.5rem)] gap-y-[clamp(0.6rem,3.4vh,2.25rem)] max-sm:gap-y-2.5 sm:grid-cols-2 short:gap-y-2.5">
          {qualities.map((q, i) => (
            <li key={q.name} className="relative pt-[clamp(0.7rem,1.8vh,1.1rem)] max-sm:pt-2 short:pt-1.5">
              <span
                data-ch="rule"
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px origin-left bg-linear-to-r from-gold-400/70 via-gold-500/30 to-transparent"
              />
              <p data-ch="" className="flex items-baseline gap-3">
                <span className="num text-[0.72rem] text-gold-500/90">{pad2(i + 1)}</span>
                <span className="text-[clamp(0.8rem,min(1.05vw,2.1vh),1.1rem)] font-medium tracking-[0.24em] text-gold-300 uppercase short:text-[0.72rem]">
                  {q.name}
                </span>
              </p>
              <p
                data-ch=""
                className="mt-2 text-[clamp(0.92rem,min(1.22vw,2.5vh),1.3rem)] leading-[1.65] text-ivory/90 max-sm:mt-1 max-sm:text-[0.86rem] max-sm:leading-[1.5] short:mt-0.5 short:text-[0.72rem] short:leading-snug"
              >
                {q.line}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Chapter>
  );
}

function TogetherChapter({ active }: { active: boolean }) {
  const { line, close, image } = galaxyLife.together;
  return (
    <Chapter active={active} label="The Galaxy life brings it all together">
      <div data-ch="image" className="absolute inset-0 bg-midnight">
        <div className="absolute inset-0 max-lg:portrait:bottom-[40%]">
          {/* Scaled from the right so the tower sits in the left third, clear of the copy. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed, animated as one layer */}
          <img
            src={image.src}
            alt={image.alt}
            className="size-full object-cover object-[38%_55%] max-lg:portrait:object-[44%_60%] lg:origin-right lg:scale-[1.32]"
          />
          <div className="absolute inset-x-0 bottom-0 hidden h-2/5 bg-linear-to-t from-midnight to-transparent max-lg:portrait:block" />
        </div>
        <div className="absolute inset-y-0 right-0 w-3/5 bg-linear-to-l from-ink/55 via-ink/20 to-transparent max-lg:portrait:hidden" />
        <div className="absolute inset-0 bg-linear-to-t from-midnight/70 via-transparent to-midnight/20" />
      </div>
      <div className="page flex items-center justify-end pr-[calc(var(--gutter)+1.5rem)] pb-[clamp(4.75rem,11vh,7rem)] max-lg:portrait:items-end max-lg:portrait:justify-center max-lg:portrait:pr-(--gutter) xl:pr-[calc(var(--gutter)+10rem)] short:pb-[4.25rem]">
        <div className="w-[min(36rem,100%)] text-center text-ivory drop-shadow-[0_2px_16px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] lg:max-xl:w-[min(30rem,100%)] short:w-[min(30rem,56vw)]">
          <TypeArtSvg
            art={theGalaxyLife}
            data-ch="draw"
            title="The Galaxy life"
            className="mx-auto block h-auto w-[clamp(11rem,min(26vw,42vh),22rem)] short:w-40"
          />
          <p
            data-ch=""
            className="mt-[clamp(0.8rem,2.6vh,1.6rem)] pl-[0.18em] font-display text-[clamp(1.1rem,min(2.1vw,4vh),2.1rem)] tracking-[0.18em] uppercase short:mt-1.5"
          >
            {line}
          </p>
          <span data-ch="rule" aria-hidden="true" className="mx-auto mt-[clamp(0.8rem,2.4vh,1.4rem)] block h-px w-12 bg-gold-200/70 short:hidden" />
          <p
            data-ch=""
            className="mt-[clamp(0.8rem,2.4vh,1.4rem)] text-[clamp(0.92rem,min(1.25vw,2.5vh),1.3rem)] leading-[1.7] text-ivory/92 short:mt-1.5 short:text-[0.78rem]"
          >
            {close[0]}
            <br />
            {close[1]}
          </p>
        </div>
      </div>
      <p className="pointer-events-none absolute right-(--gutter) bottom-(--credit-bottom) text-[0.52rem] tracking-[0.2em] text-ivory/70 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,.5)]">
        Architect’s impression
      </p>
    </Chapter>
  );
}
