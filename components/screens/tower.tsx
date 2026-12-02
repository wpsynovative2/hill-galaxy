import dynamic from "next/dynamic";
import { useState } from "react";
import { Chevron } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { LIGHTS, ORBIT, type Light } from "@/content/orbit";

const OrbitView = dynamic(() => import("@/components/tower/orbit-view"), {
  ssr: false,
  loading: () => (
    // eslint-disable-next-line @next/next/no-img-element -- placeholder while the viewer loads
    <img src={ORBIT.posters.day} alt="" className="absolute inset-0 size-full object-cover" />
  ),
});

/** The tower in 360°: drag to turn it, pick the light. */
export function TowerScreen() {
  const [light, setLight] = useState<Light>("day");
  const [moved, setMoved] = useState(false);
  const [turn, setTurn] = useState({ count: 0, direction: 1 });
  const turnBy = (direction: number) => {
    setTurn((t) => ({ count: t.count + 1, direction }));
    setMoved(true);
  };

  return (
    <section className="absolute inset-0 overflow-hidden" aria-label="The Tower">
      <div data-reveal="fade" className="absolute inset-0">
        <OrbitView
          light={light}
          keys
          turn={turn}
          onFirstMove={() => setMoved(true)}
          label="Rendered 360 degree orbit of Hill Galaxy Phase II in its neighbourhood. Drag, swipe or use the left and right arrow keys to turn it."
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-ink)_62%,transparent),color-mix(in_srgb,var(--color-ink)_12%,transparent)_34%,transparent_55%,color-mix(in_srgb,var(--color-ink)_25%,transparent)_78%,color-mix(in_srgb,var(--color-ink)_80%,transparent))]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_65%_at_0%_0%,color-mix(in_srgb,var(--color-ink)_70%,transparent),color-mix(in_srgb,var(--color-ink)_25%,transparent)_55%,transparent)]" />
      <div className="page pointer-events-none flex flex-col">
        <div className="pointer-events-auto max-w-md">
          <PageTitle id="tower" title="The Tower" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 flex justify-center transition-opacity duration-700 ${moved ? "opacity-0" : "opacity-100"}`}
      >
        <p className="flex items-center gap-4 rounded-full border border-ivory/25 bg-ink/40 px-5 py-3 text-ivory backdrop-blur-sm">
          <Chevron direction="left" className="h-3.5 w-3 stroke-current stroke-[1.4]" />
          <span className="text-[0.64rem] font-medium tracking-[0.3em] uppercase">
            <span className="pointer-coarse:hidden">Drag to orbit</span>
            <span className="hidden pointer-coarse:inline">Swipe to orbit</span>
          </span>
          <Chevron className="h-3.5 w-3 stroke-current stroke-[1.4]" />
        </p>
      </div>

      <div
        data-reveal=""
        className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+clamp(1rem,4.5vh,2.75rem))] flex flex-col items-center gap-3 px-(--gutter)"
      >
        <div className="glass-panel pointer-events-auto flex items-center gap-1.5 rounded-full p-1.5">
          <button type="button" className="btn-icon border-transparent! max-sm:hidden" aria-label="Turn the tower left" onClick={() => turnBy(-1)}>
            <Chevron direction="left" />
          </button>
          <div role="group" aria-label="Light" className="flex items-center gap-1">
            {LIGHTS.map((l) => (
              <button key={l.id} type="button" className="chip" aria-pressed={light === l.id} onClick={() => setLight(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn-icon border-transparent! max-sm:hidden" aria-label="Turn the tower right" onClick={() => turnBy(1)}>
            <Chevron />
          </button>
        </div>
      </div>
      <p className="pointer-events-none absolute right-(--gutter) bottom-(--credit-bottom) text-[0.52rem] tracking-[0.22em] text-ivory/75 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,.5)]">
        Architect’s impression
      </p>
    </section>
  );
}
