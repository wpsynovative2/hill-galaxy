"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "@/components/ui/icons";
import { PlanViewer } from "@/components/residences/plan-viewer";
import { TOP_FLOOR, floorTypeFor, isometric, type FloorType } from "@/content/project";

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

// How each kind of floor is drawn in the building stack.
const SWATCH: Record<FloorType["id"], string> = {
  typical: "bg-champagne-200",
  refuge: "bg-champagne-300 [background-image:repeating-linear-gradient(135deg,transparent_0_3px,rgb(255_255_255/.55)_3px_5px)]",
  fourth: "bg-champagne-300",
  recreational: "bg-amber",
  parking: "bg-midnight-400/45",
};

const LEGEND: { id: FloorType["id"]; label: string }[] = [
  { id: "typical", label: "Homes" },
  { id: "refuge", label: "Homes and refuge area" },
  { id: "recreational", label: "Amenities" },
  { id: "parking", label: "Parking" },
];

const floors = Array.from({ length: TOP_FLOOR }, (_, i) => i + 1);

export function FloorExplorer() {
  const [floor, setFloor] = useState(12);
  const [view, setView] = useState<"plan" | "3d">("plan");
  const [homeId, setHomeId] = useState<string | null>(null);
  const floorList = useRef<HTMLOListElement>(null);

  // On narrow screens the floors scroll sideways; keep the chosen one in view.
  useEffect(() => {
    const list = floorList.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: button.offsetLeft - list.clientWidth / 2 + button.offsetWidth / 2, behavior: "smooth" });
  }, [floor]);
  const type = floorTypeFor(floor);
  const home = type.homes?.find((h) => h.id === homeId) ?? null;
  const showing3d = view === "3d" && type.residential;

  const goTo = (next: number) => {
    const clamped = Math.max(1, Math.min(TOP_FLOOR, next));
    if (floorTypeFor(clamped).id !== type.id) setHomeId(null);
    setFloor(clamped);
  };

  return (
    <div className="grid grid-cols-1 gap-x-[clamp(1.5rem,3vw,3.5rem)] gap-y-6 px-(--gutter) pb-8 pt-[calc(var(--header-h)+0.5rem)] lg:h-dvh lg:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)] lg:pb-6">
      {/* Floor picker */}
      <aside className="flex min-h-0 min-w-0 flex-col">
        <h1 className="display text-[clamp(2rem,2.5vw,2.6rem)]">Residences</h1>
        <p className="mt-3 max-w-[34ch] text-[0.95rem] leading-relaxed text-tone-muted">
          1 BHK and 2 BHK homes, with 1 BHK + 1 BHK jodi options. Choose a floor to see its plan.
        </p>

        <div className="mt-6 flex min-h-0 flex-1 items-stretch gap-4 max-lg:flex-col">
          <div className="flex items-center gap-2 lg:flex-col lg:justify-between">
            <button type="button" className="icon-btn" onClick={() => goTo(floor + 1)} disabled={floor === TOP_FLOOR} aria-label="Floor up">
              <ChevronUp />
            </button>
            <p className="min-w-14 text-center lg:hidden" aria-hidden="true">
              <span className="font-display text-2xl">{floor}</span>
            </p>
            <button type="button" className="icon-btn" onClick={() => goTo(floor - 1)} disabled={floor === 1} aria-label="Floor down">
              <ChevronDown />
            </button>
          </div>

          <ol
            ref={floorList}
            aria-label="Floors"
            data-scrollable
            className="no-scrollbar flex min-h-0 flex-1 gap-[3px] overflow-x-auto max-lg:snap-x max-lg:py-1 lg:flex-col-reverse lg:overflow-visible"
          >
            {floors.map((n) => {
              const t = floorTypeFor(n);
              const selected = n === floor;
              return (
                <li key={n} className="flex-1 snap-center max-lg:min-w-11 lg:min-h-0">
                  <button
                    type="button"
                    onClick={() => goTo(n)}
                    aria-pressed={selected}
                    aria-label={`${ordinal(n)} floor, ${t.label}`}
                    className="group flex h-full w-full items-center gap-3 max-lg:h-11 max-lg:flex-col max-lg:justify-center max-lg:gap-1"
                  >
                    <span
                      className={`block rounded-[2px] transition-[width,opacity,box-shadow] duration-300 max-lg:h-1.5 max-lg:w-full lg:h-full lg:max-h-4 lg:min-h-1.5 ${SWATCH[t.id]} ${
                        selected
                          ? "opacity-100 shadow-[0_0_0_1.5px_var(--color-midnight-900)] lg:w-28"
                          : "opacity-70 group-hover:opacity-100 lg:w-20"
                      }`}
                    />
                    <span className={`text-[0.7rem] tabular-nums transition-colors ${selected ? "font-medium text-tone-fg" : "text-tone-muted"}`}>{n}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.75rem] text-tone-muted" aria-label="Key">
          {LEGEND.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <span className={`h-2.5 w-5 rounded-[2px] ${SWATCH[item.id]}`} aria-hidden="true" />
              {item.label}
            </li>
          ))}
        </ul>
      </aside>

      {/* Plan */}
      <section aria-label="Floor plan" className="grid min-h-0 min-w-0 grid-cols-1 gap-5 lg:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_17rem]">
        <header className="flex flex-wrap items-end justify-between gap-4 xl:col-span-2">
          <div>
            <p className="font-display text-[clamp(1.6rem,2.4vw,2.3rem)] leading-tight" aria-live="polite">
              {ordinal(floor)} floor
            </p>
            <p className="mt-1 text-[0.85rem] text-tone-muted">
              <span className="font-medium text-tone-fg">{type.label}.</span> Same plan on the {type.floorsText}.
            </p>
          </div>
          {type.residential ? (
            <div className="segmented" role="group" aria-label="View">
              <button type="button" aria-pressed={view === "plan"} onClick={() => setView("plan")}>
                Floor plan
              </button>
              <button type="button" aria-pressed={view === "3d"} onClick={() => setView("3d")}>
                1 BHK in 3D
              </button>
            </div>
          ) : null}
        </header>

        <div className="relative min-h-[min(70vw,30rem)] rounded-sm bg-[#f7f2ea] lg:min-h-0">
          {showing3d ? (
            <div className="absolute inset-0 p-[4%]">
              <div className="relative h-full w-full">
                <Image src={isometric.image} alt={isometric.alt} fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-contain" />
              </div>
            </div>
          ) : (
            <PlanViewer key={type.id} image={type.plan} alt={type.planAlt} className="absolute inset-0">
              {type.homes?.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHomeId(h.id === homeId ? null : h.id)}
                  aria-pressed={h.id === homeId}
                  aria-label={`Home ${h.id}: show room sizes`}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  className={`absolute grid size-[clamp(1.6rem,2.6cqw,2.2rem)] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-[0.75rem] font-medium shadow-[0_4px_14px_rgba(11,16,34,.25)] transition-[background-color,color,scale] duration-300 hover:scale-110 ${
                    h.id === homeId
                      ? "border-midnight-900 bg-midnight-900 text-ivory"
                      : "border-midnight-900/30 bg-ivory/95 text-midnight-900"
                  }`}
                >
                  {h.id}
                </button>
              ))}
            </PlanViewer>
          )}
          <p className="credit absolute bottom-3 left-3 text-midnight-700/70! [text-shadow:none]!">Representational plan, not to scale</p>
        </div>

        <div className="xl:row-start-2 xl:col-start-2">
          {showing3d ? (
            <p className="text-[0.95rem] leading-relaxed text-tone-muted">
              A furnished 1 BHK: living and dining, a bedroom, a kitchen and two toilets.
            </p>
          ) : (
            <p className="text-[0.95rem] leading-relaxed text-tone-muted">{type.summary}</p>
          )}

          {type.homes && !showing3d ? (
            <div className="mt-5 border-t border-tone-line pt-5" aria-live="polite">
              {home ? (
                <>
                  <p className="font-display text-xl">Home {home.id}</p>
                  <dl className="mt-3 divide-y divide-tone-line text-[0.9rem]">
                    {home.rooms.map((room, i) => (
                      <div key={`${room.name}-${i}`} className="flex justify-between py-2">
                        <dt className="text-tone-muted">{room.name}</dt>
                        <dd className="tabular-nums">{room.size}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 text-[0.75rem] text-tone-muted">Sizes as printed on the brochure plan.</p>
                </>
              ) : (
                <p className="text-[0.9rem] text-tone-muted">Select a numbered home on the plan to see its room sizes.</p>
              )}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
