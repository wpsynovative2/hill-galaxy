import { useEffect, useRef } from "react";
import { films } from "@/content/project";
import { useExperience, useView } from "@/lib/experience";

/** The film fills the screen; the menu chooses which one. Pauses under the menu or the gate. */
export function FilmsScreen() {
  const { menuOpen, gated } = useExperience();
  const view = useView();
  const film = films.find((f) => f.id === view) ?? films[0];
  const video = useRef<HTMLVideoElement>(null);
  const covered = menuOpen || gated;

  useEffect(() => {
    if (covered) video.current?.pause();
  }, [covered]);

  useEffect(() => {
    const onHide = () => document.hidden && video.current?.pause();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  return (
    <section className="absolute inset-0 overflow-hidden bg-black" aria-label="Films">
      <h1 tabIndex={-1} className="visually-hidden">
        Films, {film.title}
      </h1>
      <div className="absolute inset-0 flex items-center justify-center pt-(--header-h) pb-[var(--credit-space)] [container-type:size]">
        <video
          key={film.id}
          ref={video}
          className={film.portrait ? "h-full max-w-full" : "aspect-video w-[min(100cqw,177.78cqh)]"}
          src={film.src}
          poster={film.poster.src}
          controls
          autoPlay
          playsInline
          preload="metadata"
          aria-label={film.title}
        />
      </div>
    </section>
  );
}
