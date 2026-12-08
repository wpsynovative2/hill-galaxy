import { useId, useLayoutEffect, useRef } from "react";
import { ArrowLong } from "@/components/ui/icons";
import { site } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/**
 * The first thing a visitor sees, above the gate: this site shows what the product can do;
 * it is not the project's own site. It comes back on every fresh load, never on "Tap to resume".
 */
export function Disclaimer({ onAccept }: { onAccept: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const leaving = useRef(false);
  const id = useId();

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // Opacity, not autoAlpha: the button must stay focusable while it fades in.
      if (!prefersReducedMotion()) {
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .from(root.current, { opacity: 0, duration: 0.8, ease: "power2.out" }, 0)
          .from(card.current, { opacity: 0, y: 24, duration: 1.2 }, 0.15)
          .from(".disc-rise", { opacity: 0, y: 10, stagger: 0.07, duration: 1 }, 0.35)
          .from(".disc-rule", { scaleX: 0, duration: 1.1, ease: "expo.inOut" }, 0.4);
      }
      button.current?.focus({ preventScroll: true });
    }, root);
    return () => ctx.revert();
  }, []);

  const accept = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (prefersReducedMotion()) return onAccept();
    gsap
      .timeline({ onComplete: onAccept })
      .to(card.current, { autoAlpha: 0, y: -12, duration: 0.5, ease: "power2.in" }, 0)
      .to(root.current, { autoAlpha: 0, duration: 0.6, ease: "power2.inOut" }, 0.1);
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      // A click anywhere else in the popup keeps focus on its one button.
      onMouseDown={(e) => {
        if (!button.current?.contains(e.target as Node)) e.preventDefault();
      }}
      className="fixed inset-0 z-[105] flex items-center justify-center-safe overflow-y-auto bg-ink/45 px-5 py-8 text-ivory backdrop-blur-[6px] short:py-4"
    >
      <div
        ref={card}
        className="glass-panel w-full max-w-[34rem] rounded-[1.25rem] px-[clamp(1.5rem,5vw,3.25rem)] py-[clamp(2rem,6vh,3.25rem)] text-center shadow-[0_2rem_5rem_-1.5rem_rgb(0_0_0/0.6)] short:py-6"
      >
        <p className="disc-rise eyebrow">Before you begin</p>
        <h2 id={`${id}-title`} className="disc-rise display mt-5 text-[clamp(1.6rem,3.4vw,2.4rem)] short:mt-3">
          A concept presentation
        </h2>
        <span className="disc-rule hairline mx-auto mt-7 block w-[min(16rem,60%)] short:mt-4" />
        <div id={`${id}-body`}>
          <p className="disc-rise mt-7 text-[0.9rem] leading-relaxed text-ivory/90 short:mt-4">
            This website is a working demonstration of an interactive property-presentation web app by {site.credit}.
            It is not the official website of {site.name} or {site.developer}, and nothing on it is offered for sale.
          </p>
          <p className="disc-rise mt-4 text-[0.74rem] leading-relaxed tracking-[0.02em] text-gold-200/65">
            Names, renders, floor plans and figures appear only to show what the product can do. Some are
            placeholders, and none should be relied on for a purchase decision.
          </p>
        </div>
        <button ref={button} type="button" onClick={accept} className="disc-rise btn-lux mt-9 short:mt-5">
          I understand
          <ArrowLong />
        </button>
      </div>
    </div>
  );
}
