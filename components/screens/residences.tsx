import dynamic from "next/dynamic";
import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ElevationPicker } from "@/components/residences/elevation-picker";
import { UnitFinder } from "@/components/residences/unit-finder";
import { ArrowLong, CloseIcon } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { floorTypeFor, TOP_FLOOR } from "@/content/project";
import { firstHomeFloor, residentialFloors } from "@/content/residences";
import { pad2 } from "@/content/site";
import { useExperience, useStageLocation } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const OrbitView = dynamic(() => import("@/components/tower/orbit-view"), { ssr: false });

type Mode = "visual" | "finder" | null;
const pickable = (n: number) => n >= 1 && n <= TOP_FLOOR;

/** Two ways in: point at a floor on the building, or filter every home. */
export function ResidencesScreen() {
  const { go, menuOpen } = useExperience();
  const { search } = useStageLocation();
  const [mode, setMode] = useState<Mode>(() => (new URLSearchParams(search).has("finder") ? "finder" : null));
  const [floor, setFloor] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const intro = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const tower = useRef<HTMLDivElement>(null);
  const visualButton = useRef<HTMLButtonElement>(null);
  const finderButton = useRef<HTMLButtonElement>(null);

  // Leaving the landing: it lifts away, then the chosen mode comes in.
  const open = (m: Exclude<Mode, null>) =>
    gsap.to(intro.current, { autoAlpha: 0, y: -8, duration: prefersReducedMotion() ? 0 : 0.4, ease: "power2.in", overwrite: true, onComplete: () => setMode(m) });
  const close = () => setMode(null);

  // Opening the menu resets to the landing.
  const [menuWas, setMenuWas] = useState(menuOpen);
  if (menuWas !== menuOpen) {
    setMenuWas(menuOpen);
    if (menuOpen) {
      setMode(null);
      setHover(null);
    }
  }

  const last = useRef(mode);
  useLayoutEffect(() => {
    const prev = last.current;
    if (prev === mode) return;
    last.current = mode;
    const d = prefersReducedMotion() ? 0 : 1;
    if (mode) {
      gsap.fromTo(panel.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8 * d, ease: "silk", overwrite: true });
      panel.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    } else {
      gsap.fromTo(intro.current, { opacity: 0, visibility: "inherit", y: 10 }, { opacity: 1, y: 0, duration: 0.7 * d, ease: "silk", overwrite: true });
      gsap.fromTo(tower.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7 * d, ease: "silk", overwrite: true });
      (prev === "finder" ? finderButton : visualButton).current?.focus({ preventScroll: true });
    }
  }, [mode]);

  const step = (dir: number) =>
    setFloor((f) => {
      const at = f ?? firstHomeFloor - dir;
      return Math.max(1, Math.min(TOP_FLOOR, at + dir));
    });

  // Esc closes; in visual mode the arrows change floor.
  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.target as HTMLElement).closest?.('input, select, [role="dialog"]')) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
      if (mode === "visual" && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        step(e.key === "ArrowUp" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  const shown = hover ?? floor;
  const type = shown ? floorTypeFor(shown) : null;
  const openPlans = (n: number, home?: string) => go(`/floor-plans?floor=${n}${home ? `&home=${home}` : ""}`);

  return (
    <section
      className={`page page-scroll flex flex-col gap-8 ${mode ? "" : "split:grid split:grid-cols-[minmax(0,29rem)_minmax(0,1fr)] split:gap-x-[5vw]"}`}
    >
      <div ref={intro} hidden={!!mode} className="flex flex-col justify-center-safe gap-[clamp(1.25rem,4vh,2.5rem)]">
        <PageTitle id="residences" title="Residences" subtitle="Discover your residence" />
        <div>
          <p data-reveal="" className="eyebrow mb-3">
            Two ways to explore
          </p>
          <div className="flex max-w-md flex-col">
            <WayIn ref={visualButton} number="01" title="Visual selection" copy="Choose a floor on the building to see its plans." onClick={() => open("visual")} />
            <WayIn ref={finderButton} number="02" title="Unit finder" copy="Filter every home by unit, floor, size and features." onClick={() => open("finder")} />
          </div>
        </div>
      </div>

      <div className={`relative min-h-[46vh] flex-1 split:min-h-0 ${mode === "finder" ? "stack:flex-none" : ""}`}>
        {mode === "visual" ? (
          <div ref={panel} role="region" aria-label="Visual selection" className="absolute inset-0 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="eyebrow">01 · Visual selection</p>
                <h2 tabIndex={-1} className="display mt-2 text-[clamp(1.5rem,2.4vw,2.4rem)] text-fg outline-none">
                  Select a floor
                </h2>
                <p className="mt-2 max-w-xl text-[0.58rem] leading-relaxed tracking-[0.22em] text-muted/90 uppercase">
                  Homes on floors <span className="num">{`${residentialFloors[0]}–${TOP_FLOOR}`}</span> · podium and amenities below
                </p>
              </div>
              <button type="button" className="btn-icon" onClick={close} aria-label="Close visual selection">
                <CloseIcon />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 short:flex-row short:items-center">
              <div className="relative min-h-[40vh] flex-1 self-stretch split:min-h-0">
                <ElevationPicker selected={floor} hovered={hover} pickable={pickable} onHover={setHover} onPick={setFloor} />
              </div>
              <div className="glass-panel flex flex-wrap items-center gap-x-6 gap-y-3 rounded-sm px-5 py-4 split:mx-auto split:w-full split:max-w-4xl short:w-[19rem]! short:shrink-0 short:flex-col short:flex-nowrap short:items-stretch short:gap-y-2 short:py-3">
                <div className="flex min-w-44 flex-1 items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="eyebrow">{hover && hover !== floor ? "Preview" : "Floor"}</p>
                    <p className="mt-1 min-h-[2lh] text-[0.62rem] leading-relaxed tracking-[0.2em] text-muted uppercase">
                      {type ? (
                        type.label
                      ) : (
                        <>
                          <span className="pointer-coarse:hidden">Point at the tower, click a floor</span>
                          <span className="hidden pointer-coarse:inline">Tap a floor on the tower</span>
                        </>
                      )}
                    </p>
                  </div>
                  <p className="num w-[2ch] text-right text-4xl leading-none text-fg" aria-live="polite" aria-label={floor ? `Floor ${floor} selected` : "No floor selected"}>
                    {shown ? pad2(shown) : "—"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn-icon" aria-label="Floor down" onClick={() => step(-1)}>
                    <svg viewBox="0 0 24 24">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <button type="button" className="btn-icon" aria-label="Floor up" onClick={() => step(1)}>
                    <svg viewBox="0 0 24 24">
                      <path d="m6 15 6-6 6 6" />
                    </svg>
                  </button>
                </div>
                <button type="button" className="btn-lux whitespace-nowrap" disabled={!floor} onClick={() => floor && openPlans(floor)}>
                  Floor plans
                  <ArrowLong className="shrink-0" />
                </button>
              </div>
            </div>
            <p className="-mt-2 text-right text-[0.52rem] tracking-[0.22em] text-muted/90 uppercase">Architect’s impression</p>
          </div>
        ) : mode === "finder" ? (
          <UnitFinder ref={panel} onClose={close} onOpenPlan={openPlans} />
        ) : (
          <div ref={tower} className="absolute inset-0 flex flex-col">
            <div data-reveal="fade" className="relative min-h-0 flex-1 overflow-hidden rounded-sm [mask-image:radial-gradient(ellipse_75%_70%_at_50%_50%,#000_55%,transparent)]">
              <OrbitView zoom={1.3} label="Rendered orbit of the Hill Galaxy tower. Drag to turn it." />
            </div>
            <p className="pointer-events-none absolute right-0 bottom-0 text-[0.52rem] tracking-[0.22em] text-ivory/75 uppercase">Architect’s impression</p>
          </div>
        )}
      </div>
    </section>
  );
}

const WayIn = forwardRef<HTMLButtonElement, { number: string; title: string; copy: string; onClick: () => void }>(function WayIn({ number, title, copy, onClick }, ref) {
  return (
    <button ref={ref} type="button" data-reveal="" onClick={onClick} className="group relative flex min-h-16 items-center gap-5 border-b border-line py-4 text-left">
      <span className="text-[0.62rem] tracking-[0.2em] text-accent">{number}</span>
      <span className="flex-1">
        <span className="block font-display text-[clamp(1.3rem,2vw,1.9rem)] leading-tight text-fg uppercase transition-transform duration-700 ease-silk group-hover:translate-x-2 group-focus-visible:translate-x-2">
          {title}
        </span>
        <span className="mt-1 block text-[0.72rem] text-muted">{copy}</span>
      </span>
      <ArrowLong className="h-3 w-9 fill-none stroke-current stroke-[1.1] text-accent transition-transform duration-500 group-hover:translate-x-1.5" />
      <span className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-gold-400 transition-transform duration-700 ease-silk group-hover:scale-x-100 group-focus-visible:scale-x-100" />
    </button>
  );
});
