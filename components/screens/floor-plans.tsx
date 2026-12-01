import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLong, Chevron } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { PlanViewer } from "@/components/ui/plan-viewer";
import { floorTypeFor, isometric, TOP_FLOOR } from "@/content/project";
import { units } from "@/content/residences";
import { pad2 } from "@/content/site";
import { useExperience, useStageLocation } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const floorsAll = Array.from({ length: TOP_FLOOR }, (_, i) => i + 1);
const areaOf = (floor: number, home: string) => units.find((u) => u.floor === floor && u.home === home)?.area;

/** Every floor's plan: pick a floor, point at a home, open its room sizes. */
export function FloorPlansScreen() {
  const { go } = useExperience();
  const { search } = useStageLocation();
  const params = new URLSearchParams(search);
  const [floor, setFloor] = useState(() => Math.min(TOP_FLOOR, Math.max(1, Number(params.get("floor")) || 6)));
  const [home, setHome] = useState<string | null>(params.get("home"));
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState<"plan" | "3d">("plan");
  const [order, setOrder] = useState<"unit" | "largest" | "smallest">("unit");
  const type = floorTypeFor(floor);
  const homes = type.homes ?? [];
  const keys = useRef<HTMLDivElement>(null);
  const planBox = useRef<HTMLDivElement>(null);

  const pick = (n: number) => {
    setFloor(n);
    if (!floorTypeFor(n).homes?.some((h) => h.id === home)) setHome(null);
  };

  // The chosen floor's key scrolls into view.
  useLayoutEffect(() => {
    keys.current?.querySelector<HTMLElement>(`[data-floor="${floor}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [floor]);

  // A new plan settles in.
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !planBox.current) return;
    const tween = gsap.fromTo(planBox.current, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "silk" });
    return () => void tween.kill();
  }, [type.id, view]);

  const sorted = [...homes].sort((a, b) => {
    if (order === "unit") return a.id.localeCompare(b.id);
    const d = (areaOf(floor, a.id) ?? 0) - (areaOf(floor, b.id) ?? 0);
    return order === "largest" ? -d : d;
  });
  const chosen = homes.find((h) => h.id === home);
  const subtitle = [type.label, `Floor ${floor}`, chosen && `Home ${pad2(Number(chosen.id))}`].filter(Boolean).join(" · ");

  return (
    <section
      data-tone="light"
      className="page page-scroll flex flex-col gap-[clamp(1rem,3vh,1.75rem)] split:grid split:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] split:grid-rows-[auto_minmax(0,1fr)] split:gap-x-[4vw]"
    >
      <div className="flex shrink-0 flex-col gap-[clamp(1rem,3vh,1.75rem)] split:col-start-1">
        <PageTitle id="floor-plans" title="Floor Plans" subtitle={subtitle} />
      </div>

      <div data-reveal="" className="flex shrink-0 flex-col gap-[clamp(0.9rem,2.4vh,1.5rem)] split:col-start-1 split:row-start-2 split:min-h-0 split:shrink">
        <div className="flex items-end justify-between gap-4">
          <p className="flex items-baseline gap-4">
            <span className="eyebrow">Floor</span>
            <span className="num text-[clamp(1.8rem,3vw,2.6rem)] leading-none text-fg">{floor}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn-icon" aria-label="Floor down" disabled={floor === 1} onClick={() => pick(floor - 1)}>
              <Chevron direction="left" />
            </button>
            <button type="button" className="btn-icon" aria-label="Floor up" disabled={floor === TOP_FLOOR} onClick={() => pick(floor + 1)}>
              <Chevron />
            </button>
          </div>
        </div>
        <div ref={keys} data-own-gesture="" role="group" aria-label="Floors" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {floorsAll.map((n) => (
            <button key={n} type="button" data-floor={n} className="floor-key num" aria-pressed={n === floor} onClick={() => pick(n)}>
              {n}
            </button>
          ))}
        </div>
        <p className="text-[0.6rem] leading-relaxed tracking-[0.22em] text-muted uppercase">{type.floorsText}</p>
        <span className="hairline" aria-hidden="true" />

        {homes.length ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.6rem] tracking-[0.2em] text-muted uppercase">
                <span className="num text-fg">{homes.length}</span> homes
              </p>
              <div role="group" aria-label="Order" className="flex rounded-full border border-line p-1">
                {(["unit", "largest", "smallest"] as const).map((o) => (
                  <button key={o} type="button" className="chip min-h-9! border-0! px-3!" aria-pressed={order === o} onClick={() => setOrder(o)}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <ol className="-mx-1 px-1 split:min-h-0 split:flex-1 split:overflow-y-auto split:overscroll-contain" data-own-gesture="">
              {sorted.map((h) => {
                const on = h.id === home || h.id === hover;
                return (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => setHome(h.id === home ? null : h.id)}
                      onPointerEnter={() => setHover(h.id)}
                      onPointerLeave={() => setHover(null)}
                      aria-pressed={h.id === home}
                      className={`group flex w-full items-center gap-4 border-b border-line py-2.5 text-left transition-colors duration-300 ${on ? "text-accent" : ""}`}
                    >
                      <span className="num w-9 text-[1.5rem] leading-none text-fg">{pad2(Number(h.id))}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.7rem] font-medium tracking-[0.2em] uppercase">1 BHK</span>
                        <span className="mt-0.5 block truncate text-[0.58rem] tracking-[0.16em] text-muted uppercase">
                          {h.rooms.map((r) => r.name).join(" · ")}
                        </span>
                      </span>
                      <span className="num text-[0.95rem] text-fg">
                        ≈ {areaOf(floor, h.id) ?? "—"} <span className="text-[0.58rem] tracking-[0.16em] text-muted uppercase">sq.ft</span>
                      </span>
                    </button>
                    {h.id === home && (
                      <dl className="finder-in grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-line bg-cream-50/60 px-3 py-3 text-[0.8rem]">
                        {h.rooms.map((r, i) => (
                          <div key={i} className="contents">
                            <dt className="text-muted">{r.name}</dt>
                            <dd className="num text-fg">{r.size}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        ) : (
          <p className="max-w-[40ch] text-[0.9rem] leading-relaxed text-muted">{type.summary}</p>
        )}

        <button type="button" className="btn-lux mt-auto w-full shrink-0" onClick={() => go("/residences?finder=1")}>
          Search all <span className="num">{units.length}</span> homes
          <ArrowLong />
        </button>
      </div>

      <div className="flex min-h-[60vh] shrink-0 flex-col gap-4 split:col-start-2 split:row-span-2 split:row-start-1 split:min-h-0 split:shrink">
        <div data-reveal="" role="group" aria-label="View" className="flex flex-wrap justify-end gap-2">
          <button type="button" className="chip" aria-pressed={view === "plan"} onClick={() => setView("plan")}>
            Floor plan
          </button>
          <button type="button" className="chip" aria-pressed={view === "3d"} onClick={() => setView("3d")}>
            1 BHK in 3D
          </button>
        </div>
        <div ref={planBox} data-reveal="fade" className="flex min-h-0 flex-1 flex-col">
          {view === "plan" ? (
            <PlanViewer
              className="flex-1"
              image={type.plan}
              alt={type.planAlt}
              hint={homes.length ? "Point at a home to see it, click to open its room sizes" : "Drag to move around the plan once zoomed"}
              markers={homes.map((h) => ({
                id: h.id,
                x: h.x,
                y: h.y,
                active: h.id === home || h.id === hover,
                label: `${pad2(Number(h.id))} · 1 BHK`,
                onClick: () => setHome(h.id === home ? null : h.id),
                onHover: (on) => setHover(on ? h.id : null),
              }))}
            />
          ) : (
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-cream-50 shadow-[0_30px_60px_-36px_rgba(61,42,47,.55)]">
              <Image src={isometric.image} alt={isometric.alt} fill sizes="(min-width: 64rem) 70vw, 100vw" className="object-contain p-[clamp(0.5rem,2vw,1.5rem)]" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
