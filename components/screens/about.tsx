import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { RrMark } from "@/components/brand/logos";
import { PageTitle } from "@/components/ui/page-title";
import { landmarks, legacy, projectsMap, type Locality, type ProjectStatus } from "@/content/about";
import { pad2 } from "@/content/site";
import { useExperience } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { countUp } from "@/lib/reveal";
import { setScene } from "@/lib/scene";

const tabs = [
  { id: "legacy", label: "Our legacy", hint: "Figures & registration", Panel: LegacyPanel, gold: false },
  { id: "projects", label: "Our projects", hint: "Mira Road & Borivali", Panel: ProjectsPanel, gold: true },
  { id: "landmarks", label: "Landmark projects", hint: "Hill Galaxy", Panel: LandmarksPanel, gold: true },
];

/** Three panels behind a vertical tab list; the gold panels turn the page light. */
export function AboutScreen() {
  const [active, setActive] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastShown = useRef(0);
  const { Panel, gold } = tabs[active];
  const { setTone } = useExperience();

  useEffect(() => {
    setScene(gold ? "aboutGold" : "navy");
    setTone(gold ? "light" : null);
  }, [gold, setTone]);
  useEffect(() => () => setTone(null), [setTone]);

  // Switching panels: the frame fades, parts rise in turn, figures count up.
  useLayoutEffect(() => {
    if (lastShown.current === active) return;
    lastShown.current = active;
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ defaults: { ease: "silk" } })
        .from("[data-part-frame]", { autoAlpha: 0, duration: 0.7, ease: "power2.out" }, 0)
        .from("[data-part]", { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.04 }, 0.15);
      const images = panel.current!.querySelectorAll("[data-part-image]");
      if (images.length) tl.from(images, { scale: 1.04, duration: 1.2 }, 0);
      countUp(panel.current!, tl, 0.3);
    }, panel);
    return () => ctx.revert();
  }, [active]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in step) next = (active + step[e.key] + tabs.length) % tabs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section
      data-tone={gold ? "light" : undefined}
      className="page page-scroll flex flex-col gap-6 split:grid split:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] split:grid-rows-[minmax(0,1fr)] split:gap-x-[4vw]"
    >
      <RrMark className="pointer-events-none absolute bottom-[-12vmin] left-[-9vmin] hidden h-[62vmin] w-auto text-gold-500/[0.05] split:block" />
      <div className="relative flex shrink-0 flex-col gap-6 split:min-h-0 split:justify-center-safe split:gap-[clamp(1.25rem,5vh,3rem)]">
        <PageTitle id="about" title="About Us" />
        <div
          role="tablist"
          aria-label="About RR Builders"
          aria-orientation="vertical"
          onKeyDown={onKeyDown}
          data-reveal=""
          data-own-gesture=""
          className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] split:flex-col split:gap-0 split:overflow-visible"
        >
          {tabs.map((t, i) => {
            const on = active === i;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                role="tab"
                id={`about-tab-${t.id}`}
                aria-selected={on}
                aria-controls="about-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                className={`group relative flex min-h-11 shrink-0 items-center gap-4 text-left transition-colors duration-500 split:items-baseline split:border-b split:border-line split:py-[clamp(0.6rem,1.8vh,1rem)] stack:rounded-full stack:border stack:px-4 ${on ? "stack:border-gold-500 stack:bg-gold-500 stack:text-midnight" : "stack:border-line"}`}
              >
                <span className={`num hidden w-6 shrink-0 text-[0.68rem] transition-colors duration-500 split:inline ${on ? "text-accent" : "text-muted"}`}>
                  {pad2(i + 1)}
                </span>
                <span className="min-w-0 split:transition-[translate] split:duration-500 split:ease-silk split:group-hover:translate-x-1 split:group-focus-visible:translate-x-1">
                  <span
                    className={`block uppercase split:font-display split:text-[clamp(1.1rem,min(1.75vw,3.6vh),1.85rem)] split:leading-tight split:transition-colors split:duration-500 stack:text-[0.74rem] stack:font-medium stack:tracking-[0.18em] ${on ? "split:text-fg" : "split:text-muted split:group-hover:text-fg"}`}
                  >
                    {t.label}
                  </span>
                  <span className={`mt-1 hidden text-[0.58rem] tracking-[0.22em] uppercase transition-colors duration-500 split:block ${on ? "text-accent" : "text-muted/80"}`}>
                    {t.hint}
                  </span>
                </span>
                <span
                  className={`ml-auto hidden h-px shrink-0 self-center bg-accent transition-[width] duration-500 ease-silk split:block ${on ? "w-8" : "w-0"}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>
      <div
        ref={panel}
        id="about-panel"
        role="tabpanel"
        aria-labelledby={`about-tab-${tabs[active].id}`}
        className="@container relative flex shrink-0 flex-col gap-[clamp(1rem,2.6vh,1.75rem)] split:min-h-0"
      >
        <Panel number={active + 1} />
      </div>
    </section>
  );
}

/** A photograph with a caption over its lower edge. */
function PhotoFrame({
  image,
  focus,
  ratio,
  className = "",
  children,
}: {
  image: { src: string; srcSet?: string; alt: string };
  focus: string;
  ratio: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure
      data-reveal="mask"
      data-part-frame=""
      className={`relative m-0 shrink-0 overflow-hidden rounded-sm border border-gold-500/25 bg-navy-950 ${ratio} split:aspect-auto split:min-h-52 split:flex-1 split:shrink ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- responsive srcSet, masked reveal */}
      <img
        data-part-image=""
        src={image.src}
        srcSet={image.srcSet}
        sizes="(min-width: 64rem) 62vw, 100vw"
        alt={image.alt}
        draggable="false"
        className="absolute inset-0 size-full object-cover select-none"
        style={{ objectPosition: focus }}
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/90 via-ink/35 via-45% to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-ink/45 to-transparent to-60%" />
      <figcaption className="absolute inset-x-0 bottom-0 px-[clamp(1.1rem,2.6vw,2.5rem)] pb-[clamp(1rem,3vh,2.25rem)] text-ivory">{children}</figcaption>
      <p className="pointer-events-none absolute right-3 bottom-2 text-[0.5rem] leading-none tracking-[0.2em] text-ivory/70 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,.6)]">
        Representational image
      </p>
    </figure>
  );
}

function PanelNumber({ number, onPhoto = true }: { number: number; onPhoto?: boolean }) {
  return (
    <p data-part="" className={`eyebrow num ${onPhoto ? "text-gold-300!" : ""}`}>
      {pad2(number)}
      {" / "}
      {pad2(tabs.length)}
    </p>
  );
}

// Grid borders for the 2 x 4 (or 4 x 2) figures.
const figureBorders = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
  [i % 2 ? "border-l" : i % 4 === 2 ? "@xl:border-l" : "", i >= 4 ? "border-t" : i >= 2 ? "border-t @xl:border-t-0" : ""].join(" "),
);

function LegacyPanel({ number }: { number: number }) {
  return (
    <>
      <PhotoFrame image={legacy.image} focus="50% 40%" ratio="aspect-[4/3] @lg:aspect-[16/9]">
        <PanelNumber number={number} />
        <h2 data-part="" className="display mt-3 max-w-[18ch] text-[clamp(1.6rem,min(3.4vw,6.4vh),3.8rem)] leading-[1.02]">
          {legacy.title}
        </h2>
        <ul data-part="" className="mt-[clamp(0.8rem,2.4vh,1.4rem)] flex flex-wrap gap-x-8 gap-y-2">
          {legacy.certifications.map((c) => (
            <li key={c.name} className="flex items-baseline gap-3">
              <span className="num text-[0.78rem] font-medium tracking-[0.06em] text-gold-200">{c.name}</span>
              <span className="text-[0.55rem] tracking-[0.18em] text-ivory/75 uppercase">{c.scope}</span>
            </li>
          ))}
        </ul>
      </PhotoFrame>
      <dl className="grid shrink-0 grid-cols-2 border-y border-line @xl:grid-cols-4">
        {legacy.figures.map((f, i) => (
          <div
            key={f.label}
            data-reveal=""
            data-part=""
            className={`flex min-w-0 flex-col-reverse justify-end border-line px-[clamp(0.75rem,1.6vw,1.5rem)] py-[clamp(0.8rem,2.4vh,1.4rem)] ${figureBorders[i]}`}
          >
            <dt className="mt-2 text-[0.58rem] leading-snug tracking-[0.16em] text-muted uppercase">{f.label}</dt>
            <dd className="num text-[clamp(1.6rem,min(2.7vw,5vh),3.2rem)] leading-none whitespace-nowrap text-fg">
              {f.text ?? (
                <span data-count={f.value} data-decimals={f.decimals ?? 0}>
                  {f.value!.toLocaleString("en-IN")}
                </span>
              )}
              {f.plus && <span className="text-accent">+</span>}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

const statusStyle: Record<ProjectStatus, { label: string; mark: string; text: string }> = {
  completed: { label: "Completed", mark: "bg-navy-700", text: "text-navy-900" },
  ongoing: { label: "Ongoing", mark: "bg-sapphire", text: "text-sapphire font-medium" },
  soon: { label: "Coming soon", mark: "border border-navy-700", text: "text-navy-700" },
};

function StatusMark({ status }: { status: ProjectStatus }) {
  return <span className={`mt-[0.45em] size-[0.42em] min-h-1.5 min-w-1.5 shrink-0 rotate-45 ${statusStyle[status].mark}`} aria-hidden="true" />;
}

function ProjectsPanel({ number }: { number: number }) {
  const [regionId, setRegionId] = useState(projectsMap.regions[0].id);
  const region = projectsMap.regions.find((r) => r.id === regionId)!;
  const list = useRef<HTMLDivElement>(null);
  const lastRegion = useRef(regionId);

  useLayoutEffect(() => {
    if (lastRegion.current === regionId) return;
    lastRegion.current = regionId;
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => gsap.from("[data-locality]", { autoAlpha: 0, y: 8, duration: 0.6, stagger: 0.03, ease: "silk" }), list);
    return () => ctx.revert();
  }, [regionId]);

  return (
    <div className="grid gap-[clamp(1.25rem,3vw,3rem)] @xl:grid-cols-[minmax(0,1fr)_minmax(13rem,0.78fr)] split:min-h-0 split:flex-1 split:@xl:grid-rows-[minmax(0,1fr)]">
      <div className="@container flex min-h-0 flex-col gap-[clamp(0.9rem,2.4vh,1.5rem)]">
        <div data-reveal="" data-part="">
          <PanelNumber number={number} onPhoto={false} />
          <h2 className="display mt-3 text-[clamp(1.5rem,min(2.8vw,5.6vh),3.2rem)] leading-[1.02] text-fg">{projectsMap.title}</h2>
        </div>
        <div role="group" aria-label="Region" data-reveal="" data-part="" className="grid shrink-0 grid-cols-2 gap-x-6 @md:grid-cols-4 @md:gap-x-4">
          {projectsMap.regions.map((r) => {
            const on = r.id === regionId;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={on}
                onClick={() => setRegionId(r.id)}
                className="group relative flex min-h-11 flex-col justify-end border-b border-line pt-2 pb-2 text-left"
              >
                <span className={`num text-[clamp(0.62rem,0.7vw,0.74rem)] tracking-[0.16em] transition-colors duration-500 ${on ? "text-sapphire" : "text-navy-700"}`}>
                  {pad2(r.localities.length)} <span className="font-sans tracking-[0.2em] uppercase">{r.localities.length === 1 ? "locality" : "localities"}</span>
                </span>
                <span
                  className={`mt-1 font-display text-[clamp(1.05rem,min(1.5vw,3vh),1.55rem)] leading-tight uppercase transition-colors duration-500 ${on ? "text-midnight" : "text-navy-700 group-hover:text-navy-900"}`}
                >
                  {r.name}
                </span>
                <span
                  className={`absolute inset-x-0 -bottom-px h-[2px] origin-left bg-sapphire transition-[scale] duration-500 ease-silk ${on ? "scale-x-100" : "scale-x-0"}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
        <div ref={list} data-reveal="" data-part="" className="-mx-1 min-h-0 px-1 split:flex-1 split:overflow-y-auto split:overscroll-contain">
          <div className="columns-1 gap-8 @min-[23.5rem]:columns-2 @2xl:columns-3">
            {region.localities.map((l: Locality) => (
              <div key={l.name} data-locality="" className="mb-[clamp(0.9rem,2.2vh,1.4rem)] break-inside-avoid">
                <h3 className="text-[clamp(0.7rem,0.78vw,0.84rem)] font-medium tracking-[0.18em] text-midnight uppercase">{l.name}</h3>
                <ul className="mt-2 space-y-1 text-[clamp(0.88rem,min(1vw,2vh),1.06rem)] leading-snug">
                  {l.projects.map(([name, status = "completed"]) => (
                    <li key={name} className={`flex gap-2.5 ${statusStyle[status].text}`}>
                      <StatusMark status={status} />
                      <span>
                        {name}
                        {status === "ongoing" && <span className="visually-hidden">, ongoing</span>}
                      </span>
                    </li>
                  ))}
                  {l.note && <li className="text-navy-700">{l.note}</li>}
                  {l.comingSoon && (
                    <li className={`flex gap-2.5 ${statusStyle.soon.text}`}>
                      <StatusMark status="soon" />
                      <span>
                        Coming soon <span className="num">({l.comingSoon})</span>
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <ul
          data-reveal=""
          data-part=""
          aria-label="Key"
          className="flex shrink-0 flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3 text-[clamp(0.62rem,0.7vw,0.74rem)] tracking-[0.18em] text-navy-800 uppercase"
        >
          {(["soon", "ongoing", "completed"] as const).map((s) => (
            <li key={s} className="flex items-center gap-2.5">
              <StatusMark status={s} />
              <span>{statusStyle[s].label}</span>
            </li>
          ))}
        </ul>
      </div>
      <ProjectsMap regionId={region.id} regionName={region.name} />
    </div>
  );
}

const labelSide = {
  right: "left-[max(0.45rem,1.6cqi)] top-0 -translate-y-1/2",
  left: "right-[max(0.45rem,1.6cqi)] top-0 -translate-y-1/2",
  below: "left-0 top-[max(0.45rem,1.6cqi)] -translate-x-1/2",
  above: "left-0 bottom-[max(0.45rem,1.6cqi)] -translate-x-1/2",
};

function ProjectsMap({ regionId, regionName }: { regionId: string; regionName: string }) {
  const [x0, y0, w, h] = projectsMap.map.box;
  const all = projectsMap.regions.flatMap((r) => r.localities.map((l) => ({ ...l, region: r.id })));
  const shown = projectsMap.regions.find((r) => r.id === regionId)!.localities.map((l) => l.name);
  return (
    <figure
      data-tone="dark"
      data-reveal="fade"
      data-part-frame=""
      className="relative m-0 min-h-[26rem] overflow-hidden rounded-sm border border-gold-500/25 bg-[radial-gradient(ellipse_80%_70%_at_60%_40%,var(--color-navy-700),var(--color-navy-950)_75%)] @xl:min-h-0"
    >
      <div className="absolute inset-[clamp(0.75rem,2.4vh,1.75rem)] [container-type:size]">
        <div
          role="img"
          aria-label={`Map of Mumbai marking the localities with RR Builders projects; shown: ${shown.join(", ")}`}
          className="absolute top-1/2 left-1/2 w-[min(100cqw,calc(100cqh*0.676))] -translate-x-1/2 -translate-y-1/2 [container-type:inline-size]"
          style={{ aspectRatio: `${w} / ${h}` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- vector map */}
          <img src={projectsMap.map.src} alt="" draggable="false" className="absolute inset-0 size-full select-none" />
          {all.map((l) => {
            const on = l.region === regionId;
            return (
              <span key={l.name} aria-hidden="true" className="absolute" style={{ left: `${((l.pin[0] - x0) / w) * 100}%`, top: `${((l.pin[1] - y0) / h) * 100}%` }}>
                <span
                  className={`absolute top-0 left-0 block size-[max(0.4rem,1.5cqi)] -translate-x-1/2 -translate-y-1/2 rotate-45 transition-[background-color,scale] duration-500 ${on ? "scale-125 bg-gold-300" : "bg-gold-500/40"}`}
                />
                <span
                  className={`absolute font-condensed text-[max(0.55rem,2cqi)] leading-none tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-500 ${labelSide[l.side]} ${on ? "text-ivory" : "text-ivory/30"}`}
                >
                  {l.name}
                </span>
              </span>
            );
          })}
        </div>
      </div>
      <figcaption className="pointer-events-none absolute top-[clamp(0.9rem,2.4vh,1.5rem)] left-[clamp(1rem,2.4vw,1.75rem)]">
        <p className="eyebrow">Our projects in</p>
        <p key={regionId} className="finder-in mt-2 font-display text-[clamp(1.2rem,min(2vw,4vh),2rem)] leading-none text-fg uppercase">
          {regionName}
        </p>
      </figcaption>
      <p className="pointer-events-none absolute right-3 bottom-2.5 text-[0.5rem] tracking-[0.2em] text-muted/80 uppercase">Indicative map, not to scale</p>
    </figure>
  );
}

function LandmarksPanel({ number }: { number: number }) {
  return (
    <div className="grid gap-[clamp(1.25rem,3vw,3rem)] @xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] split:min-h-0 split:flex-1 split:@xl:grid-rows-[minmax(0,1fr)]">
      <PhotoFrame image={landmarks.image} focus="50% 55%" ratio="aspect-[4/3] @lg:aspect-[16/9]" className="@xl:aspect-auto @xl:h-full">
        <PanelNumber number={number} />
        <h2 data-part="" className="display mt-3 max-w-[16ch] text-[clamp(1.6rem,min(3vw,6vh),3.6rem)] leading-[1.02]">
          {landmarks.title}
        </h2>
      </PhotoFrame>
      <div className="flex min-w-0 flex-col justify-center-safe">
        <ol aria-label="Landmark projects">
          {landmarks.projects.map((p, i) => (
            <li
              key={p.name}
              data-reveal=""
              data-part=""
              className="flex min-h-11 items-center gap-4 border-b border-line py-[clamp(0.45rem,1.4vh,0.9rem)] first:border-t"
            >
              <span className="num w-6 shrink-0 text-[0.66rem] text-muted">{pad2(i + 1)}</span>
              <span className="min-w-0">
                <span className="block font-display text-[clamp(1.3rem,min(2.2vw,4.2vh),2.4rem)] leading-none text-fg uppercase">{p.name}</span>
                <span className="mt-1.5 block text-[0.6rem] tracking-[0.2em] text-muted uppercase">
                  {p.locality} · {p.status}
                </span>
              </span>
            </li>
          ))}
          {landmarks.offices.map((o) => (
            <li key={o.name} data-reveal="" data-part="" className="flex items-baseline gap-4 border-b border-line py-[clamp(0.45rem,1.4vh,0.9rem)]">
              <span className="w-6 shrink-0" />
              <span className="min-w-0">
                <span className="block text-[0.6rem] tracking-[0.2em] text-accent uppercase">{o.name}</span>
                <span className="mt-1 block text-[clamp(0.82rem,0.95vw,0.98rem)] leading-snug text-fg">{o.address}</span>
              </span>
            </li>
          ))}
        </ol>
        <p data-reveal="" data-part="" className="mt-[clamp(0.6rem,1.8vh,1rem)] text-[0.6rem] tracking-[0.2em] text-navy-800 uppercase">
          {landmarks.disclaimer}
        </p>
      </div>
    </div>
  );
}
