import { useState } from "react";
import { PageTitle } from "@/components/ui/page-title";
import { PlanViewer } from "@/components/ui/plan-viewer";
import { layoutById, layouts } from "@/content/layouts";
import { useExperience, useView } from "@/lib/experience";

/** The podium and amenities floor as plans, with a numbered key beside them. */
export function LayoutsScreen() {
  const { go } = useExperience();
  const view = layoutById(useView());
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const toggle = (id: number) => setPicked((p) => (p === id ? null : id));

  // Another layout starts whole.
  const [shownFor, setShownFor] = useState(view.id);
  if (shownFor !== view.id) {
    setShownFor(view.id);
    setPicked(null);
  }
  const items = view.groups.flatMap((g) => g.items);

  return (
    <section
      data-tone="light"
      className="page page-scroll flex flex-col gap-6 split:grid split:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] split:grid-rows-[auto_minmax(0,1fr)] split:gap-x-[clamp(1.5rem,3vw,2.5rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
    >
      <div className="flex flex-col gap-4">
        <PageTitle id="layouts" title="Layouts" subtitle={view.subtitle} />
        <div data-reveal="" role="group" aria-label="Layout" className="flex flex-wrap gap-2">
          {layouts.map((l) => (
            <button key={l.id} type="button" className="chip" aria-pressed={l.id === view.id} onClick={() => go(`/layouts?view=${l.id}`)}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div data-reveal="fade" className="flex min-h-[55vh] flex-col split:col-start-1 split:row-start-2 split:min-h-0">
        <PlanViewer
          key={view.id}
          className="flex-1"
          frame="bg-[#fbf8ec]"
          image={view.image}
          alt={view.alt}
          focus={picked === null ? null : String(picked)}
          onFocusEnd={() => setPicked(null)}
          markers={items.map((it) => ({
            id: String(it.id),
            x: it.x,
            y: it.y,
            active: hover === it.id || picked === it.id,
            label: it.id,
            tag: it.name,
            onClick: () => toggle(it.id),
            onHover: (on) => setHover(on ? it.id : null),
          }))}
        />
      </div>

      <aside
        data-tone="dark"
        data-reveal=""
        className="page-scroll flex flex-col gap-5 rounded-sm bg-plum-900 px-[clamp(1.1rem,1.8vw,1.6rem)] py-[clamp(1.1rem,2.4vh,1.75rem)] text-ivory split:col-start-2 split:row-span-2 split:row-start-1"
        onPointerLeave={() => setHover(null)}
      >
        {view.groups.map((g) => (
          <div key={g.title}>
            <p className="eyebrow mb-2 text-gold-300!">{g.title}</p>
            <ol>
              {g.items.map((it) => (
                <li key={it.id}>
                  <button
                    type="button"
                    onPointerEnter={() => setHover(it.id)}
                    onFocus={() => setHover(it.id)}
                    onBlur={() => setHover(null)}
                    onClick={() => toggle(it.id)}
                    aria-pressed={picked === it.id}
                    className={`-mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-[3px] px-2 py-2 text-left text-[0.95rem] transition-colors duration-300 ${picked === it.id ? "bg-gold-500 text-espresso" : hover === it.id ? "bg-plum-800 text-gold-200" : ""}`}
                  >
                    <span
                      className={`num grid size-7 shrink-0 place-items-center rounded-full border text-[0.72rem] transition-colors duration-300 ${picked === it.id ? "border-espresso/60" : hover === it.id ? "border-gold-400 bg-gold-500 text-espresso" : "border-ivory/50"}`}
                    >
                      {it.id}
                    </span>
                    {it.name}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <p className="mt-auto pt-2 text-[0.52rem] tracking-[0.22em] text-ivory/60 uppercase">Indicative plan, not to scale</p>
      </aside>
    </section>
  );
}
