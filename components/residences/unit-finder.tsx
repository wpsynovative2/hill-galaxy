import Image from "next/image";
import { forwardRef, useMemo, useState, type ReactNode } from "react";
import { ArrowLong, CloseIcon } from "@/components/ui/icons";
import { RangeDual } from "@/components/ui/range-dual";
import { floorTypes } from "@/content/project";
import { featureLabels, units, unitFloors, type Feature, type Unit } from "@/content/residences";
import { pad2 } from "@/content/site";
import { unitPlans } from "@/content/unit-plans";

const typical = floorTypes.find((t) => t.id === "typical")!;
const homeIds = (typical.homes ?? []).map((h) => h.id);
const floorMin = unitFloors[0];
const floorMax = unitFloors[unitFloors.length - 1];
const areaMin = Math.min(...units.map((u) => u.area));
const areaMax = Math.max(...units.map((u) => u.area));
const midFloor = Math.round((floorMin + floorMax) / 2);

const orders = {
  unit: { label: "Unit order", sort: (a: Unit, b: Unit) => a.home.localeCompare(b.home) || a.floor - b.floor },
  largest: { label: "Largest first", sort: (a: Unit, b: Unit) => b.area - a.area || a.floor - b.floor },
  smallest: { label: "Smallest first", sort: (a: Unit, b: Unit) => a.area - b.area || a.floor - b.floor },
  low: { label: "Floor · low to high", sort: (a: Unit, b: Unit) => a.floor - b.floor || a.home.localeCompare(b.home) },
  high: { label: "Floor · high to low", sort: (a: Unit, b: Unit) => b.floor - a.floor || a.home.localeCompare(b.home) },
};
type Order = keyof typeof orders;

const toggle = <T,>(set: Set<T>, v: T) => {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
};

type Props = { onClose: () => void; onOpenPlan: (floor: number, home: string) => void };

/** Filter every home by configuration, unit, floor, size and features. */
export const UnitFinder = forwardRef<HTMLDivElement, Props>(function UnitFinder({ onClose, onOpenPlan }, ref) {
  const [configs, setConfigs] = useState(new Set<string>());
  const [homes, setHomes] = useState(new Set<string>());
  const [floors, setFloors] = useState<[number, number]>([floorMin, floorMax]);
  const [area, setArea] = useState<[number, number]>([areaMin, areaMax]);
  const [features, setFeatures] = useState(new Set<Feature>());
  const [view, setView] = useState<"plans" | "homes">("plans");
  const [order, setOrder] = useState<Order>("unit");

  // Everything but one filter, so each chip can show what it would add.
  const matches = (u: Unit, skip?: "config" | "home" | "feature") =>
    (skip === "config" || !configs.size || configs.has(u.configuration)) &&
    (skip === "home" || !homes.size || homes.has(u.home)) &&
    u.floor >= floors[0] &&
    u.floor <= floors[1] &&
    u.area >= area[0] &&
    u.area <= area[1] &&
    (skip === "feature" || [...features].every((f) => u.features.includes(f)));

  const shown = useMemo(() => units.filter((u) => matches(u)).sort(orders[order].sort), [configs, homes, floors, area, features, order]); // eslint-disable-line react-hooks/exhaustive-deps
  const types = homeIds.filter((id) => shown.some((u) => u.home === id));
  const count = (pred: (u: Unit) => boolean, skip: "config" | "home" | "feature") => units.filter((u) => matches(u, skip) && pred(u)).length;

  return (
    <div ref={ref} role="region" aria-label="Unit finder" className="finder-in flex flex-col split:absolute split:inset-0 gap-[clamp(0.75rem,2vh,1.25rem)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">02 · Unit finder</p>
          <h2 tabIndex={-1} className="display mt-2 text-[clamp(1.5rem,2.4vw,2.4rem)] text-fg outline-none">
            Find your residence
          </h2>
        </div>
        <button type="button" className="btn-icon" onClick={onClose} aria-label="Close unit finder">
          <CloseIcon />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-[clamp(1rem,2vw,1.75rem)] split:min-h-0 split:flex-row">
        <aside data-own-gesture="" className="glass-panel page-scroll flex shrink-0 flex-col rounded-sm px-4 py-3 split:w-[19rem] stack:overflow-visible">
          <Filter title="Configuration">
            {["1 BHK"].map((c) => (
              <Chip key={c} pressed={configs.has(c)} onClick={() => setConfigs(toggle(configs, c))} count={count((u) => u.configuration === c, "config")}>
                {c}
              </Chip>
            ))}
          </Filter>
          <Filter title="Unit">
            {homeIds.map((h) => (
              <Chip key={h} pressed={homes.has(h)} onClick={() => setHomes(toggle(homes, h))} count={count((u) => u.home === h, "home")}>
                {pad2(Number(h))}
              </Chip>
            ))}
          </Filter>
          <Filter title="Floor" wide>
            <div className="flex justify-between text-[0.85rem] text-fg">
              <span>Floor {floors[0]}</span>
              <span>Floor {floors[1]}</span>
            </div>
            <RangeDual min={floorMin} max={floorMax} value={floors} onChange={setFloors} label="Floor" />
            <div className="flex flex-wrap gap-2">
              <Chip pressed={floors[0] === floorMin && floors[1] === midFloor} onClick={() => setFloors([floorMin, midFloor])} count={`${floorMin}–${midFloor}`}>
                Lower
              </Chip>
              <Chip pressed={floors[0] === midFloor + 1 && floors[1] === floorMax} onClick={() => setFloors([midFloor + 1, floorMax])} count={`${midFloor + 1}–${floorMax}`}>
                Upper
              </Chip>
            </div>
          </Filter>
          <Filter title="Indicative area" wide>
            <div className="flex items-baseline justify-between text-[0.85rem] text-fg">
              <span className="num">{area[0]}</span>
              <span className="text-[0.58rem] tracking-[0.2em] text-muted uppercase">sq.ft</span>
              <span className="num">{area[1]}</span>
            </div>
            <RangeDual min={areaMin} max={areaMax} value={area} onChange={setArea} label="Area" />
          </Filter>
          <Filter title="Features" last>
            {(Object.keys(featureLabels) as Feature[]).map((f) => (
              <Chip key={f} pressed={features.has(f)} onClick={() => setFeatures(toggle(features, f))} count={count((u) => u.features.includes(f), "feature")}>
                {featureLabels[f]}
              </Chip>
            ))}
          </Filter>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-3 split:min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.62rem] tracking-[0.2em] text-muted uppercase" aria-live="polite">
              <span className="num text-fg">{shown.length}</span> homes · <span className="num text-fg">{types.length}</span> plan types
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Show" className="flex rounded-full border border-line p-1">
                {(["plans", "homes"] as const).map((v) => (
                  <button key={v} type="button" className="chip border-0!" aria-pressed={view === v} onClick={() => setView(v)}>
                    {v}
                  </button>
                ))}
              </div>
              <select className="select-lux" value={order} onChange={(e) => setOrder(e.target.value as Order)} aria-label="Order">
                {(Object.keys(orders) as Order[]).map((o) => (
                  <option key={o} value={o}>
                    {orders[o].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="page-scroll -mx-1 flex-1 px-1 split:min-h-0 stack:overflow-visible" data-own-gesture="">
            {shown.length === 0 ? (
              <p className="py-12 text-center text-[0.72rem] tracking-[0.2em] text-muted uppercase">No homes match. Widen a filter.</p>
            ) : view === "plans" ? (
              <div className="grid gap-[clamp(0.75rem,1.4vw,1.25rem)] sm:grid-cols-2 xl:grid-cols-3">
                {types.map((id) => (
                  <PlanCard
                    key={id}
                    home={id}
                    homes={shown.filter((u) => u.home === id)}
                    onView={() => onOpenPlan(shown.find((u) => u.home === id)!.floor, id)}
                    onHomes={() => {
                      setHomes(new Set([id]));
                      setView("homes");
                    }}
                  />
                ))}
              </div>
            ) : (
              <ol className="border-t border-line">
                {shown.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => onOpenPlan(u.floor, u.home)}
                      className="group flex w-full items-center gap-[clamp(0.75rem,2vw,1.75rem)] border-b border-line py-3 text-left"
                    >
                      <span className="num w-16 shrink-0 text-[1.5rem] leading-none text-fg">{u.unit}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.7rem] font-medium tracking-[0.2em] text-fg uppercase">
                          {u.configuration} · Floor {u.floor}
                        </span>
                        <span className="mt-1 block truncate text-[0.6rem] tracking-[0.16em] text-muted uppercase">
                          {u.features.map((f) => featureLabels[f]).join(" · ")}
                        </span>
                      </span>
                      <span className="num shrink-0 text-[1rem] text-fg">
                        ≈ {u.area} <span className="text-[0.6rem] tracking-[0.16em] text-muted uppercase">sq.ft</span>
                      </span>
                      <ArrowLong className="h-3 w-8 shrink-0 fill-none stroke-current stroke-[1.1] text-accent transition-transform duration-500 group-hover:translate-x-1.5" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <p className="text-[0.55rem] tracking-[0.22em] text-muted uppercase">
            Sample list from the typical floor plan · areas are the sum of rooms shown, not RERA carpet
          </p>
        </div>
      </div>
    </div>
  );
});

function Filter({ title, wide = false, last = false, children }: { title: string; wide?: boolean; last?: boolean; children: ReactNode }) {
  return (
    <div className={`py-3 ${last ? "" : "border-b border-line"}`}>
      <p className="eyebrow mb-3">{title}</p>
      <div className={wide ? "flex flex-col gap-2" : "flex flex-wrap gap-2"}>{children}</div>
    </div>
  );
}

function Chip({ pressed, onClick, count, children }: { pressed: boolean; onClick: () => void; count: ReactNode; children: ReactNode }) {
  return (
    <button type="button" className="chip inline-flex items-center gap-2" aria-pressed={pressed} onClick={onClick}>
      {children}
      <span className="num text-[0.6rem] opacity-70">{count}</span>
    </button>
  );
}

/** A home type: its plan, and how many such homes match. */
function PlanCard({ home, homes, onView, onHomes }: { home: string; homes: Unit[]; onView: () => void; onHomes: () => void }) {
  const floors = homes.map((h) => h.floor);
  const area = homes[0].area;
  return (
    <article data-tone="light" className="flex flex-col overflow-hidden rounded-sm bg-cream-50 text-fg">
      <div className="relative h-[clamp(13rem,32vh,19rem)] bg-cream-100/60 px-6 pt-12 pb-6">
        <div className="relative size-full">
          <Image
            src={unitPlans[home].image}
            alt={`Plan of unit ${pad2(Number(home))} on the typical floor`}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 90vw"
            className="object-contain"
          />
        </div>
        <span className="absolute top-3 left-3 rounded-full bg-gold-500 px-2.5 py-1 text-[0.55rem] font-medium tracking-[0.2em] text-midnight uppercase">
          Typical floor
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="display text-[clamp(1.3rem,1.8vw,1.75rem)]">
            Unit <span className="num">{pad2(Number(home))}</span>
          </h3>
          <span className="text-[0.62rem] font-medium tracking-[0.2em] uppercase">{homes[0].configuration}</span>
        </div>
        <p className="text-[0.85rem] text-muted">≈ {area} sq.ft · sum of rooms</p>
        <p className="text-[0.58rem] tracking-[0.2em] text-muted uppercase">
          {homes.length} homes · floors {Math.min(...floors)}–{Math.max(...floors)}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <button type="button" className="btn-lux min-h-10! px-5!" onClick={onView}>
            View
          </button>
          <button type="button" className="btn-lux min-h-10! px-5!" onClick={onHomes}>
            Homes
            <ArrowLong />
          </button>
        </div>
      </div>
    </article>
  );
}
