import dynamic from "next/dynamic";
import { useState } from "react";
import { headline, placeGroups, places } from "@/content/location";
import { menuIndex, pad2 } from "@/content/site";
import { useMediaQuery } from "@/lib/experience";

const LiveMap = dynamic(() => import("@/components/location/live-map"), { ssr: false });

/** The live map, with connectivity by group in a panel on the right. */
export function LocationScreen() {
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [group, setGroup] = useState(placeGroups[0].id);
  const [active, setActive] = useState<string | null>(null);
  const wide = useMediaQuery("(min-width: 64rem)");
  const list = places.filter((p) => p.group === group);

  const pick = (id: string) => {
    const p = places.find((x) => x.id === id);
    if (p) setGroup(p.group);
    setActive(id);
  };

  return (
    <section className="absolute inset-0 overflow-hidden bg-cream-100" aria-label="Location" data-tone="light">
      <div data-reveal="fade" className="absolute inset-0">
        <LiveMap mode={mode} active={active} onPick={pick} panelWidth={wide ? 400 : 0} />
      </div>

      <div
        data-reveal=""
        role="group"
        aria-label="Map view"
        className="absolute top-[calc((var(--header-h)-2.75rem)/2)] left-[calc(var(--gutter)+15.5rem)] z-10 flex rounded-full border border-line bg-cream-50/90 p-1 shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--color-navy-800)_50%,transparent)] max-sm:top-[calc(var(--header-h)+0.5rem)] max-sm:left-(--gutter)"
      >
        {(["3d", "2d"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`grid size-11 place-items-center rounded-full text-[0.66rem] font-medium tracking-[0.14em] uppercase transition-colors duration-500 ${mode === m ? "bg-navy-800 text-ivory" : "text-navy-800 hover:text-gold-700"}`}
          >
            {m}
          </button>
        ))}
      </div>

      <aside
        data-tone="dark"
        data-reveal=""
        className="page-scroll absolute top-[calc(var(--header-h)+0.25rem)] right-(--gutter) z-10 flex max-h-[calc(100%-var(--header-h)-var(--credit-space)-1rem)] w-[min(24rem,calc(100%-2*var(--gutter)))] flex-col gap-5 rounded-sm bg-navy-800/95 px-[clamp(1.25rem,2.2vw,2rem)] py-[clamp(1.25rem,3vh,2.25rem)] text-ivory shadow-[0_30px_60px_-30px_color-mix(in_srgb,var(--color-navy-950)_70%,transparent)] backdrop-blur-md max-lg:top-auto max-lg:bottom-[var(--credit-space)] max-lg:max-h-[46%]"
      >
        <p className="eyebrow flex items-center gap-4">
          <span className="num tracking-[0.12em]">{pad2(menuIndex("location") + 1)}</span>
          <span>Location</span>
        </p>
        <h1 tabIndex={-1} className="display text-[clamp(1.3rem,1.9vw,1.85rem)] leading-[1.15] text-gold-200 outline-none max-lg:hidden">
          {headline.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        <div>
          <p className="eyebrow mb-3">Connectivity</p>
          <div role="tablist" aria-label="Connectivity" className="flex flex-wrap gap-2">
            {placeGroups.map((g) => (
              <button
                key={g.id}
                role="tab"
                aria-selected={group === g.id}
                className="chip"
                onClick={() => {
                  setGroup(g.id);
                  setActive(null);
                }}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
        <ol>
          {list.map((p) => {
            const on = p.id === active;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={!p.lngLat}
                  onClick={() => setActive(on ? null : p.id)}
                  className="group flex w-full items-center gap-3 border-b border-line py-3 text-left disabled:cursor-default"
                >
                  <span className={`size-1.5 shrink-0 rounded-full transition-colors duration-500 ${on ? "bg-gold-300" : "bg-gold-500/60"}`} aria-hidden="true" />
                  <span className={`min-w-0 flex-1 text-[0.95rem] transition-colors duration-500 ${on ? "text-gold-200" : "group-enabled:group-hover:text-gold-200"}`}>{p.name}</span>
                  <span className="num shrink-0 text-[0.95rem] text-gold-200">{p.distance}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="text-[0.55rem] leading-relaxed tracking-[0.2em] text-ivory/60 uppercase">
          Indicative locations. Routes from OpenStreetMap; distances from the brochure, approximate.
        </p>
      </aside>

      <p className="pointer-events-none absolute right-(--gutter) bottom-[calc(var(--credit-bottom)+2.25rem)] z-10 rounded-full bg-cream-50/85 px-3 py-1 text-[0.52rem] tracking-[0.22em] text-navy-800 uppercase">
        Indicative map, not to scale
      </p>
    </section>
  );
}
