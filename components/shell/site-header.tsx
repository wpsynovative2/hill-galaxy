import Link from "next/link";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { DeveloperLogo } from "@/components/brand/logos";
import { menuIndex, menuRoutes, pad2, type SiteRoute, type Tone } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

type HeaderProps = {
  route: SiteRoute;
  tone: Tone | null;
  hidden: boolean;
  menuOpen: boolean;
  onMenu: () => void;
  menuButton: RefObject<HTMLButtonElement | null>;
};

export function SiteHeader({ route, tone, hidden, menuOpen, onMenu, menuButton }: HeaderProps) {
  const index = menuIndex(route.id);
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const d = prefersReducedMotion() ? 0 : 0.8;
    if (hidden) {
      gsap.to(root.current, { autoAlpha: 0, y: -12, duration: d, ease: "silk", overwrite: true });
    } else {
      gsap.set(root.current, { visibility: "visible" });
      gsap.to(root.current, { opacity: 1, y: 0, duration: d, ease: "silk", delay: d ? 0.35 : 0, overwrite: true });
    }
  }, [hidden]);

  return (
    <header
      ref={root}
      data-tone={tone || route.tone || "dark"}
      inert={hidden}
      className="site-header pointer-events-none absolute inset-x-0 top-0 z-30 flex h-(--header-h) items-center justify-between px-(--gutter)"
    >
      <Link
        href="/"
        className="pointer-events-auto relative -m-2 rounded-sm p-2 transition-opacity duration-500 hover:opacity-80"
        aria-label="Hill Galaxy, home"
      >
        <DeveloperLogo />
      </Link>
      <div className="pointer-events-auto relative flex items-center gap-4 sm:gap-7">
        {index >= 0 && (
          <p className="num hidden items-center gap-2 text-[0.72rem] text-muted sm:flex" aria-label={`Section ${index + 1} of ${menuRoutes.length}`}>
            <span className="text-fg">{pad2(index + 1)}</span>
            <span className="opacity-60">/</span>
            <span>{pad2(menuRoutes.length)}</span>
          </p>
        )}
        <button
          ref={menuButton}
          type="button"
          onClick={onMenu}
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          className="group flex min-h-11 items-center gap-4 rounded-full py-2 pr-1 pl-4 text-fg"
        >
          <span className="text-[0.68rem] font-medium tracking-[0.3em] uppercase transition-colors group-hover:text-accent max-[23rem]:sr-only">
            Menu
          </span>
          <span className="grid size-11 place-items-center rounded-full border border-line transition-colors duration-500 group-hover:border-accent group-focus-visible:border-accent">
            <span className="flex w-4.5 flex-col items-end gap-[5px]">
              <i className="block h-px w-full bg-current" />
              <i className="block h-px w-2/3 bg-current transition-[width] duration-500 group-hover:w-full" />
              <i className="block h-px w-full bg-current" />
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}
