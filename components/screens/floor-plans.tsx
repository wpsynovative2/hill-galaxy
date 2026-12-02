import Image, { type StaticImageData } from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLong, Chevron } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { PlanViewer } from "@/components/ui/plan-viewer";
import { floorTypeFor, isometric, TOP_FLOOR } from "@/content/project";
import { featureLabels, units } from "@/content/residences";
import { pad2 } from "@/content/site";
import { planSize, roomSizes, unitPlans } from "@/content/unit-plans";
import { useExperience, useStageLocation } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const floorsAll = Array.from({ length: TOP_FLOOR }, (_, i) => i + 1);
const areaOf = (floor: number, home: string) => units.find((u) => u.floor === floor && u.home === home)?.area;

// The drawing alone, without the sheet's border and title.
const KEY_BOX = "130 65 1215 820";
const PLAN_BOX = `0 0 ${planSize[0]} ${planSize[1]}`;

/** Every floor's plan: pick a floor, point at a home, open its own plan. */
export function FloorPlansScreen() {
  const { go } = useExperience();
  const { search } = useStageLocation();
  const params = new URLSearchParams(search);
  const urlFloor = Math.min(TOP_FLOOR, Math.max(1, Number(params.get("floor")) || 6));
  const [floor, setFloor] = useState(urlFloor);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState<"plan" | "3d">("plan");
  const [sheet, setSheet] = useState<"plan" | "key">("plan");
  const [order, setOrder] = useState<"unit" | "largest" | "smallest">("unit");
  const type = floorTypeFor(floor);
  const homes = type.homes ?? [];
  // The address names the open home, so the browser's back button closes it.
  const chosen = homes.find((h) => h.id === params.get("home"));
  const open = (id: string) => {
    setHover(null);
    go(`/floor-plans?floor=${floor}&home=${id}`);
  };
  const close = () => go(`/floor-plans?floor=${floor}`);

  // Following the address: its floor, and a newly opened home from its plan.
  const [seen, setSeen] = useState(search);
  if (seen !== search) {
    setSeen(search);
    if (params.get("floor")) setFloor(urlFloor);
    setSheet("plan");
    setHover(null);
  }
  const keys = useRef<HTMLDivElement>(null);
  const planBox = useRef<HTMLDivElement>(null);

  // The chosen floor's key scrolls into view.
  useLayoutEffect(() => {
    keys.current?.querySelector<HTMLElement>(`[data-floor="${floor}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [floor, chosen?.id]);

  // A new plan settles in.
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !planBox.current) return;
    const tween = gsap.fromTo(planBox.current, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "silk" });
    return () => void tween.kill();
  }, [type.id, view, sheet, chosen?.id]);

  const sorted = [...homes].sort((a, b) => {
    if (order === "unit") return a.id.localeCompare(b.id);
    const d = (areaOf(floor, a.id) ?? 0) - (areaOf(floor, b.id) ?? 0);
    return order === "largest" ? -d : d;
  });
  const subtitle = [type.label, `Floor ${floor}`, chosen && `Unit ${pad2(Number(chosen.id))} · 1 BHK`].filter(Boolean).join(" · ");

  const alike = units.filter((u) => u.home === chosen?.id);
  const sample = alike.find((u) => u.floor === floor);
  const unit = chosen && unitPlans[chosen.id];

  return (
    <section
      data-tone="light"
      className="page page-scroll flex flex-col gap-[clamp(1rem,3vh,1.75rem)] split:grid split:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] split:grid-rows-[auto_minmax(0,1fr)] split:gap-x-[4vw]"
    >
      <div className="flex shrink-0 flex-col gap-[clamp(1rem,3vh,1.75rem)] split:col-start-1">
        <PageTitle id="floor-plans" title="Floor Plans" subtitle={subtitle} />
      </div>

      <div hidden={!!chosen} data-reveal="" className="flex shrink-0 flex-col gap-[clamp(0.9rem,2.4vh,1.5rem)] split:col-start-1 split:row-start-2 split:min-h-0 split:shrink [&[hidden]]:hidden">
        <div className="flex items-end justify-between gap-4">
          <p className="flex items-baseline gap-4">
            <span className="eyebrow">Floor</span>
            <span className="num text-[clamp(1.8rem,3vw,2.6rem)] leading-none text-fg">{floor}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn-icon" aria-label="Floor down" disabled={floor === 1} onClick={() => setFloor(floor - 1)}>
              <Chevron direction="left" />
            </button>
            <button type="button" className="btn-icon" aria-label="Floor up" disabled={floor === TOP_FLOOR} onClick={() => setFloor(floor + 1)}>
              <Chevron />
            </button>
          </div>
        </div>
        <div ref={keys} data-own-gesture="" role="group" aria-label="Floors" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {floorsAll.map((n) => (
            <button key={n} type="button" data-floor={n} className="floor-key num" aria-pressed={n === floor} onClick={() => setFloor(n)}>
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
                const on = h.id === hover;
                return (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => open(h.id)}
                      onPointerEnter={() => setHover(h.id)}
                      onPointerLeave={() => setHover(null)}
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
                      <ArrowLong className="w-7 shrink-0 fill-none stroke-current transition-transform duration-500 group-hover:translate-x-1" />
                    </button>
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

      {chosen && (
        <div key={chosen.id} className="finder-in flex shrink-0 flex-col gap-[clamp(0.75rem,2vh,1.25rem)] split:col-start-1 split:row-start-2 split:min-h-0 split:shrink">
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" className="btn-lux is-back bg-transparent!" onClick={close}>
              <ArrowLong className="rotate-180" />
              {type.label} plan
            </button>
            <button type="button" className="btn-lux is-solid" onClick={() => go("/views")}>
              See view
              <ArrowLong />
            </button>
          </div>
          <div className="flex min-h-0 flex-col gap-[clamp(0.75rem,1.8vh,1.1rem)] rounded-sm border border-line bg-cream-50/55 px-[clamp(1rem,1.4vw,1.35rem)] py-[clamp(0.9rem,2vh,1.25rem)] split:flex-1">
            <dl className="grid shrink-0 grid-cols-[1.35fr_1fr_1fr] divide-x divide-line">
              {[
                [`≈ ${areaOf(floor, chosen.id) ?? "—"}`, "Room area", "sq.ft"],
                [chosen.rooms.filter((r) => r.name === "Bedroom").length, "Bedroom"],
                [chosen.rooms.filter((r) => r.name === "Toilet").length, "Toilets"],
              ].map(([value, label, unit]) => (
                <div key={label} className="flex flex-col-reverse justify-end gap-1.5 px-3 first:pl-0 last:pr-0">
                  <dt className="text-[0.58rem] tracking-[0.18em] text-muted uppercase">{label}</dt>
                  <dd className="num text-[1.25rem] leading-none text-fg">
                    {value} {unit && <span className="text-[0.55rem] tracking-[0.08em] text-gold-700 uppercase">{unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <span className="hairline shrink-0" aria-hidden="true" />
            <div className="shrink-0">
              <p className="eyebrow mb-2.5">On the {type.label.toLowerCase()}</p>
              <div role="group" aria-label="Units" className="grid grid-cols-3 gap-1.5">
                {homes.map((h) => (
                  <button key={h.id} type="button" className="chip px-2! tracking-[0.12em]!" aria-pressed={h.id === chosen.id} onClick={() => open(h.id)}>
                    <span className="num">{pad2(Number(h.id))}</span> 1 BHK
                  </button>
                ))}
              </div>
            </div>
            <span className="hairline shrink-0" aria-hidden="true" />
            <div className="flex min-h-0 flex-col split:flex-1">
              <p className="eyebrow mb-2.5 shrink-0">Room schedule</p>
              <dl className="split:min-h-0 split:flex-1 split:overflow-y-auto split:overscroll-contain" data-own-gesture="">
                {chosen.rooms.map((r, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-4 rounded-[3px] px-3 py-2 odd:bg-navy-800/7">
                    <dt className="text-[0.66rem] font-medium tracking-[0.16em] text-fg uppercase">{r.name}</dt>
                    <dd className="num text-[0.85rem] text-fg">{r.size}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {sample?.features.map((f) => (
                <span key={f} className="rounded-[3px] bg-gold-500/20 px-2 py-1 text-[0.55rem] font-medium tracking-[0.14em] text-gold-800 uppercase">
                  {featureLabels[f]}
                </span>
              ))}
              <span className="ml-auto text-[0.58rem] tracking-[0.16em] text-muted uppercase">
                <span className="num">{alike.length}</span> homes · Floors <span className="num">{`${alike[0]?.floor}–${alike.at(-1)?.floor}`}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-h-[60vh] shrink-0 flex-col gap-4 split:col-start-2 split:row-span-2 split:row-start-1 split:min-h-0 split:shrink">
        <div data-reveal="" role="group" aria-label="View" className="flex flex-wrap justify-end gap-2">
          {(chosen
            ? ([
                ["Unit plan", sheet === "plan", () => setSheet("plan")],
                ["Key plan & areas", sheet === "key", () => setSheet("key")],
              ] as const)
            : ([
                ["Floor plan", view === "plan", () => setView("plan")],
                ["1 BHK in 3D", view === "3d", () => setView("3d")],
              ] as const)
          ).map(([label, on, show]) => (
            <button key={label} type="button" className="chip" aria-pressed={on} onClick={show}>
              {label}
            </button>
          ))}
        </div>
        <div ref={planBox} data-reveal="fade" className="flex min-h-0 flex-1 flex-col">
          {chosen && unit ? (
            sheet === "plan" ? (
              <PlanViewer
                className="flex-1"
                image={unit.image}
                alt={`Plan of unit ${pad2(Number(chosen.id))}, a 1 BHK home on the ${type.label.toLowerCase()}`}
                hint="Sizes as printed in the brochure"
                overlay={
                  <svg viewBox={unit.box.join(" ")} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
                    {roomSizes(chosen).map(({ x, y, size, small }) => (
                      <text key={`${x},${y}`} x={x} y={y + (small ? 13 : 15.5)} textAnchor="middle" fontSize={small ? 6.6 : 7.8} fontWeight="500" className="fill-midnight">
                        {size}
                      </text>
                    ))}
                  </svg>
                }
                corner={<KeyPlan plan={type.plan} points={unit.points} className="h-[4.75rem] max-sm:hidden" />}
              />
            ) : (
              <UnitSheet
                title={`${type.label} · Unit ${pad2(Number(chosen.id))}`}
                image={unit.image}
                plan={type.plan}
                points={unit.points}
                rows={[
                  ["Unit", pad2(Number(chosen.id))],
                  ["Configuration", "1 BHK"],
                  ["Room area", `≈ ${areaOf(floor, chosen.id) ?? "—"} sq.ft`],
                  ["Floors", type.floorsText],
                ]}
              />
            )
          ) : view === "plan" ? (
            <PlanViewer
              className="flex-1"
              image={type.plan}
              alt={type.planAlt}
              hint={homes.length ? "Point at a home to see it, click to open its plan" : "Drag to move around the plan once zoomed"}
              overlay={
                homes.length > 0 && (
                  <svg viewBox={PLAN_BOX} className="absolute inset-0 size-full" aria-hidden="true">
                    {homes.map((h) => (
                      <polygon
                        key={h.id}
                        points={unitPlans[h.id].points}
                        strokeWidth="3"
                        vectorEffect="non-scaling-stroke"
                        className={`cursor-pointer transition-[fill,stroke] duration-500 ${h.id === hover ? "fill-gold-400/30 stroke-gold-600" : "fill-transparent stroke-transparent"}`}
                        onPointerEnter={() => setHover(h.id)}
                        onPointerLeave={() => setHover(null)}
                        onClick={() => open(h.id)}
                      />
                    ))}
                  </svg>
                )
              }
              markers={homes.map((h) => ({
                id: h.id,
                x: h.x,
                y: h.y,
                active: h.id === hover,
                label: `${pad2(Number(h.id))} · 1 BHK`,
                onClick: () => open(h.id),
                onHover: (on) => setHover(on ? h.id : null),
              }))}
            />
          ) : (
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-cream-50 shadow-[0_30px_60px_-36px_color-mix(in_srgb,var(--color-navy-800)_55%,transparent)]">
              <Image src={isometric.image} alt={isometric.alt} fill sizes="(min-width: 64rem) 70vw, 100vw" className="object-contain p-[clamp(0.5rem,2vw,1.5rem)]" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** The floor plan in small with one home filled in. North is to the right, from the brochure's compass. */
function KeyPlan({ plan, points, className = "" }: { plan: StaticImageData; points: string; className?: string }) {
  return (
    <div className={`ml-auto flex shrink-0 items-center gap-2 rounded-[3px] border border-line bg-cream-50 px-2 py-1 ${className}`}>
      <svg viewBox={KEY_BOX} className="h-full w-auto" role="img" aria-label="Where this home is on the floor">
        <image href={plan.src} width={planSize[0]} height={planSize[1]} opacity="0.55" />
        <polygon points={points} className="fill-gold-500/75 stroke-gold-700" strokeWidth="6" />
      </svg>
      <span className="flex items-center gap-1 text-[0.6rem] font-medium text-navy-800" aria-label="North is to the right">
        <ArrowLong className="w-6 fill-none stroke-current" />N
      </span>
    </div>
  );
}

/** One home as a sheet: its plan, its areas and where it is on the floor. */
function UnitSheet({ title, image, plan, points, rows }: { title: string; image: StaticImageData; plan: StaticImageData; points: string; rows: [string, string][] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-sm bg-cream-50 p-[clamp(0.6rem,1.4vw,1.1rem)] shadow-[0_30px_60px_-36px_color-mix(in_srgb,var(--color-navy-800)_55%,transparent)]">
      <div className="flex min-h-0 flex-1 flex-col gap-3 border-2 border-navy-900 p-[clamp(0.75rem,1.4vw,1.25rem)]">
        <p className="shrink-0 text-[0.85rem] font-medium tracking-[0.08em] text-navy-900 uppercase">{title}</p>
        <div className="relative min-h-[14rem] flex-1">
          <Image src={image} alt={`${title}, plan`} fill sizes="(min-width: 64rem) 60vw, 100vw" className="object-contain" />
        </div>
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-4">
          <table className="border-collapse text-left text-[0.68rem] text-navy-900">
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th className="border border-navy-900/50 px-2.5 py-1 font-medium">{label}</th>
                  <td className="num max-w-[22rem] border border-navy-900/50 px-2.5 py-1">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <KeyPlan plan={plan} points={points} className="h-[7rem]" />
        </div>
      </div>
    </div>
  );
}
