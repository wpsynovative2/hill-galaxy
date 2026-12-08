import { useLayoutEffect, useRef } from "react";
import { HillGalaxyLogo } from "@/components/brand/logos";
import { FullscreenIcon } from "@/components/ui/icons";
import { site } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { useCanLockEscape } from "@/lib/use-fullscreen";

type GateProps = {
  open: boolean;
  /** The visitor has been in before and left full screen. */
  resumed: boolean;
  supported: boolean;
  keyboardLocked: boolean;
  /** The disclaimer is up: show only the backdrop, and play the intro once it is accepted. */
  held?: boolean;
  onEnter: () => void;
};

/** The presentation runs in full screen; this asks for it, and returns whenever it is left. */
export function Gate({ open, resumed, supported, keyboardLocked, held = false, onEnter }: GateProps) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!root.current) return;
    const still = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (open) {
        gsap.set(root.current, { autoAlpha: 1 });
        if (held) {
          gsap.set([".gate-rise", ".gate-rule"], { autoAlpha: 0 });
          return;
        }
        if (!still) {
          gsap
            .timeline({ defaults: { ease: "expo.out" } })
            .from(".gate-rise", { autoAlpha: 0, y: 10, stagger: 0.08, duration: 1 }, 0.25)
            .from(".gate-rule", { scaleX: 0, duration: 1.1, ease: "expo.inOut" }, 0.3);
        }
        button.current?.focus({ preventScroll: true });
      } else {
        gsap.to(root.current, { autoAlpha: 0, duration: still ? 0 : 0.9, ease: "power2.inOut", overwrite: true });
      }
    }, root);
    return () => ctx.revert();
  }, [open, held]);

  const canHoldEscape = useCanLockEscape();
  const note = !supported
    ? "Full screen is not available in this browser, so the presentation opens in the window."
    : keyboardLocked || canHoldEscape
      ? "This presentation is viewed in full screen only. Press and hold Esc to leave."
      : "This presentation is viewed in full screen only. Leaving full screen pauses it.";

  return (
    <div ref={root} className="fixed inset-0 z-[100]" aria-hidden={!open || held} inert={!open || held}>
      <button
        ref={button}
        type="button"
        onClick={onEnter}
        className="group absolute inset-0 flex h-full w-full cursor-pointer flex-col items-center justify-center-safe overflow-y-auto px-6 py-10 text-center text-ivory outline-none"
        style={{ background: "radial-gradient(ellipse 70% 60% at 50% 48%, color-mix(in srgb, var(--color-midnight) 25%, transparent), color-mix(in srgb, var(--color-ink) 82%, transparent) 62%, color-mix(in srgb, var(--color-ink) 97%, transparent))" }}
        aria-label={resumed ? "Resume the presentation in full screen" : `Enter the ${site.name} presentation in full screen`}
      >
        {resumed && <span className="gate-rise eyebrow mb-8 short:mb-4">Presentation paused</span>}
        <span className="gate-rise block w-[min(19rem,52vw)] short:w-[min(12rem,36vw)]">
          <HillGalaxyLogo className="block h-auto w-full text-ivory" />
          <span className="sr-only">{site.label}</span>
        </span>
        <span className="gate-rule hairline mt-10 w-[min(22rem,70vw)] short:mt-5" />
        <span className="gate-rise mt-10 flex items-center gap-5 short:mt-5">
          <span className="relative grid size-14 place-items-center rounded-full border border-gold-500/70 transition-colors duration-500 group-hover:bg-gold-500 group-hover:text-midnight group-focus-visible:bg-gold-500 group-focus-visible:text-midnight">
            <FullscreenIcon className="size-5 fill-none stroke-current [stroke-width:1.3]" />
          </span>
          <span className="text-left">
            <span className="block font-display text-[clamp(1.1rem,2.2vw,1.6rem)] uppercase tracking-[0.06em]">
              {resumed ? "Tap to resume" : "Tap anywhere to begin"}
            </span>
            <span className="mt-1 block text-[0.64rem] uppercase tracking-[0.28em] text-gold-300/80">
              {supported ? "Opens in full screen" : "Best viewed in landscape"}
            </span>
          </span>
        </span>
        <span className="gate-rise mt-12 max-w-md text-[0.68rem] leading-relaxed tracking-[0.08em] text-ivory/55 short:mt-5">{note}</span>
      </button>
    </div>
  );
}
