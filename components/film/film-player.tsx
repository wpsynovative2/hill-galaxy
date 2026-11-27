"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Film } from "@/content/project";

export function FilmPlayer({ films }: { films: Film[] }) {
  const [activeId, setActiveId] = useState(films[0].id);
  const film = films.find((f) => f.id === activeId) ?? films[0];
  const video = useRef<HTMLVideoElement>(null);

  // Next.js keeps this page mounted after you leave it; stop playback when it is hidden.
  useLayoutEffect(() => {
    const el = video.current;
    return () => el?.pause();
  }, [activeId]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:h-full lg:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col">
        <h1 className="display text-[clamp(2.2rem,4vw,3.6rem)]">Film</h1>
        <p className="mt-3 text-tone-muted">Hill Galaxy Phase II, in motion.</p>

        <ul className="mt-8 border-t border-tone-line" aria-label="Films">
          {films.map((f) => {
            const active = f.id === film.id;
            return (
              <li key={f.id} className="border-b border-tone-line">
                <button
                  type="button"
                  onClick={() => setActiveId(f.id)}
                  aria-pressed={active}
                  className="group flex w-full items-baseline justify-between gap-4 py-4 text-left"
                >
                  <span>
                    <span className={`block font-display text-xl transition-colors ${active ? "text-champagne-300" : "group-hover:text-champagne-200"}`}>{f.title}</span>
                    <span className="mt-1 block text-[0.85rem] text-tone-muted">{f.description}</span>
                  </span>
                  <span className="shrink-0 text-[0.8rem] tabular-nums text-tone-muted">{f.duration}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="relative flex min-h-[56vw] items-center justify-center overflow-hidden rounded-sm bg-midnight-950 lg:min-h-0">
        <video
          key={film.id}
          ref={video}
          src={film.src}
          poster={film.poster.src}
          controls
          playsInline
          preload="none"
          className={film.portrait ? "h-full max-h-[78vh] w-auto" : "h-auto max-h-full w-full"}
          aria-label={`${film.title}: ${film.description}`}
        />
      </div>
    </div>
  );
}
