"use client";

import { useId, useRef, useState } from "react";
import type { Place } from "@/content/project";

export function Connectivity({ groups, places }: { groups: { id: string; label: string }[]; places: Place[] }) {
  const [active, setActive] = useState(groups[0].id);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const shown = places.filter((p) => p.group === active);

  const onKeyDown = (event: React.KeyboardEvent, i: number) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (i + delta + groups.length) % groups.length;
    setActive(groups[next].id);
    tabs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Connectivity" className="segmented">
        {groups.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${g.id}`}
            aria-selected={g.id === active}
            aria-controls={`${baseId}-panel`}
            tabIndex={g.id === active ? 0 : -1}
            onClick={() => setActive(g.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {g.label}
          </button>
        ))}
      </div>

      <ul id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`} className="mt-4 border-t border-tone-line">
        {shown.map((place) => (
          <li key={place.id} className="flex items-baseline justify-between gap-6 border-b border-tone-line py-3">
            <span>{place.name}</span>
            <span className="shrink-0 text-[0.85rem] text-tone-accent">{place.distance}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
