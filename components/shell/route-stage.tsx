import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { isInstant, StageLocationContext, type StageLocation } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { drawDone, hideReveals, playExit, playReveal } from "@/lib/reveal";
import { sceneState } from "@/lib/scene";

type StageProps = {
  location: StageLocation;
  /** False while the full-screen gate is up; reveals wait for it. */
  active: boolean;
  render: (location: StageLocation) => ReactNode;
};

/**
 * Shows one page at a time. When the address changes the old page plays its
 * leave animation, then the new one mounts and plays its reveals. A change of
 * query only (?view=) keeps the page mounted.
 */
export function RouteStage({ location, active, render }: StageProps) {
  const [shown, setShown] = useState(location);
  const [seen, setSeen] = useState(location);
  const box = useRef<HTMLDivElement>(null);
  const leaving = useRef<gsap.core.Timeline | null>(null);
  const revealing = useRef<gsap.core.Timeline | null>(null);

  // Same page, or an instant swap: follow the address straight away.
  if (seen.key !== location.key) {
    setSeen(location);
    if (location.pathname === shown.pathname || isInstant(location.key) || prefersReducedMotion()) setShown(location);
  }

  // A different page: play the leave, then swap.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (location.pathname === shown.pathname) {
      // Came back before the leave finished: undo it.
      if (leaving.current?.isActive()) {
        leaving.current.kill();
        leaving.current = null;
        sceneState.leaving = false;
        drawDone(el);
        gsap.to([el, ...el.querySelectorAll("[data-reveal]")], { autoAlpha: 1, y: 0, duration: 0.5, ease: "silk", overwrite: true });
      }
      return;
    }
    leaving.current?.kill();
    revealing.current?.kill();
    sceneState.leaving = true;
    leaving.current = gsap
      .timeline({ onComplete: () => setShown(location) })
      .add(playExit(el), 0)
      .to({}, { duration: 0.05 });
  }, [location, shown.pathname]);

  // The new page's reveals, once fonts are in so lines split correctly.
  useLayoutEffect(() => {
    const el = box.current;
    sceneState.leaving = false;
    if (!el || !active) return;
    hideReveals(el);
    let cancelled = false;
    let tl: gsap.core.Timeline | undefined;
    const ctx = gsap.context(() => {}, el);
    const start = () => {
      if (cancelled) return;
      tl = playReveal(el);
      revealing.current = tl;
      [...el.querySelectorAll<HTMLElement>("h1")].find((h) => h.offsetParent)?.focus({ preventScroll: true });
    };
    if (document.fonts?.status === "loaded") ctx.add(start);
    else document.fonts.ready.then(() => !cancelled && ctx.add(start));
    return () => {
      cancelled = true;
      tl?.kill();
      ctx.revert();
    };
  }, [shown.pathname, active]);

  // The header gains a backdrop once a page has scrolled.
  useLayoutEffect(() => {
    const el = box.current;
    const html = document.documentElement;
    html.removeAttribute("data-scrolled");
    if (!el) return;
    const onScroll = (e: Event) => {
      const t = e.target as HTMLElement;
      if (t.classList?.contains("page")) html.toggleAttribute("data-scrolled", t.scrollTop > 6);
    };
    el.addEventListener("scroll", onScroll, true);
    return () => el.removeEventListener("scroll", onScroll, true);
  }, [shown.pathname]);

  return (
    <div key={shown.pathname} ref={box} className="absolute inset-0">
      <StageLocationContext value={shown}>{render(shown)}</StageLocationContext>
    </div>
  );
}
