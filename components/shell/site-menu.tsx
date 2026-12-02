import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import { DeveloperLogo, RrLogo, RrMark } from "@/components/brand/logos";
import { CloseIcon, HomeIcon } from "@/components/ui/icons";
import { rera } from "@/content/project";
import { menuRoutes, pad2, site } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

type MenuProps = {
  open: boolean;
  currentId: string;
  /** The `?view=` of the current page, to mark the current sub-section. */
  currentView: string | null;
  onClose: () => void;
  onNavigate: (path: string) => void;
};

type PreviewItem = {
  key: string;
  label: string;
  hint: string;
  preview: string;
  previewNote?: string;
  previewLogo?: boolean;
};

// Every section and sub-section, flattened, for the preview pane.
const previews: PreviewItem[] = menuRoutes.flatMap((r) => [
  { ...r, key: r.id },
  ...(r.subs ?? []).map((s) => ({ ...s, key: `${r.id}/${s.id}` })),
]);

export function SiteMenu({ open, currentId, currentView, onClose, onNavigate }: MenuProps) {
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The row under the pointer or focus, and its sub-section if any.
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [hoverSub, setHoverSub] = useState<string | null>(null);
  const hover = (row: number | null, sub: string | null = null) => {
    setHoverRow(row);
    setHoverSub(sub);
  };

  const currentRow = menuRoutes.findIndex((r) => r.id === currentId);
  const activeRow = hoverRow ?? Math.max(0, currentRow);
  const currentSubs = menuRoutes[currentRow]?.subs;
  const currentSub = currentSubs ? (currentSubs.find((s) => s.id === currentView) ?? currentSubs[0]).id : null;
  const activeSub = hoverRow !== null ? hoverSub : currentRow === activeRow ? currentSub : null;
  const shown = previews.find((p) => p.key === (activeSub ? `${menuRoutes[activeRow].id}/${activeSub}` : menuRoutes[activeRow].id))!;

  // Close resets the hover state, so the menu reopens on the current page.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) hover(null);
  }

  useEffect(() => () => clearTimeout(scrollTimer.current), []);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      timeline.current = gsap
        .timeline({ paused: true, defaults: { ease: "silk" } })
        .set(root.current, { autoAlpha: 1 })
        .fromTo(".menu-curtain", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "power2.out" })
        .from(".menu-row-label", { yPercent: 100, duration: 0.8, stagger: 0.03 }, 0.15)
        .from(".menu-row-number", { autoAlpha: 0, duration: 0.7, stagger: 0.03 }, 0.2)
        .from(".menu-row-rule", { scaleX: 0, transformOrigin: "0 50%", duration: 0.9, stagger: 0.03 }, 0.15)
        .from(".menu-row-sub", { autoAlpha: 0, duration: 0.7 }, 0.35)
        .from(".menu-fade", { autoAlpha: 0, duration: 0.8, stagger: 0.06 }, 0.3);
    }, root);
    gsap.set(root.current, { autoAlpha: 0 });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const tl = timeline.current;
    if (!tl) return;
    if (prefersReducedMotion()) {
      tl.progress(open ? 1 : 0).pause();
      if (!open) gsap.set(root.current, { autoAlpha: 0 });
      return;
    }
    if (open) tl.timeScale(1).play();
    else if (tl.progress() > 0) tl.timeScale(1.8).reverse();
  }, [open]);

  // Focus lands on the current section when the menu opens.
  useEffect(() => {
    if (!open) return;
    const selector = currentSub ? `[data-sub="${currentSub}"]` : `[data-route="${menuRoutes[Math.max(0, currentRow)].id}"]`;
    const raf = requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(raf);
  }, [open, currentRow, currentSub]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    const items = [...root.current!.querySelectorAll<HTMLElement>("[data-route], [data-sub]")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && at >= 0) {
      e.preventDefault();
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    }
    if (e.key !== "Tab") return;
    // Keep Tab inside the dialog.
    const buttons = [...root.current!.querySelectorAll<HTMLElement>("button")];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
    if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onScroll = (e: UIEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.setAttribute("data-scrolling", "");
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => el.removeAttribute("data-scrolling"), 900);
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Explore Hill Galaxy"
      aria-hidden={!open}
      inert={!open}
      onKeyDown={onKeyDown}
      className="invisible absolute inset-0 z-50 [--menu-picture:62%] xl:[--menu-picture:64%]"
      data-tone="dark"
    >
      <div className="menu-curtain absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_90%_80%_at_18%_22%,var(--color-navy-700)_0%,var(--color-navy-800)_45%,var(--color-navy-950)_100%)]">
        <RrMark className="pointer-events-none absolute -right-[8vmin] -bottom-[14vmin] h-[70vmin] w-auto text-gold-500/[0.06] lg:hidden" />
      </div>

      <aside className="menu-fade pointer-events-none absolute inset-y-0 right-0 hidden w-(--menu-picture) overflow-hidden lg:block" aria-hidden="true">
        {previews.map((p) => {
          const layer = `absolute inset-0 size-full transition-opacity duration-700 ease-silk ${p.key === shown.key ? "opacity-100" : "opacity-0"}`;
          return p.previewLogo ? (
            <div
              key={p.key}
              className={`${layer} grid place-items-center bg-[radial-gradient(ellipse_70%_60%_at_55%_42%,var(--color-navy-700),var(--color-navy-800)_55%,var(--color-midnight))] pb-[18vh] text-ivory`}
            >
              <RrLogo className="h-auto w-[min(48%,34rem)]" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- plain stacked layers, crossfaded
            <img key={p.key} src={p.preview} alt="" loading="lazy" className={`${layer} object-cover`} />
          );
        })}
        <div className="absolute inset-0 bg-linear-to-r from-navy-900 via-navy-900/25 to-transparent" />
        {shown.previewNote && (
          <p
            key={`note-${shown.key}`}
            className="menu-caption absolute top-[calc(var(--header-h)+0.25rem)] right-(--gutter) z-10 text-[0.55rem] tracking-[0.22em] text-ivory/70 uppercase"
          >
            {shown.previewNote}
          </p>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-ink/85 via-ink/5 to-ink/45" />
        <div className="absolute inset-x-[clamp(2rem,4vw,4.5rem)] bottom-[clamp(2.5rem,10vh,6rem)]">
          <p className="num text-[0.8rem] tracking-[0.3em] text-gold-200">
            {pad2(activeRow + 1)}
            {" / "}
            {pad2(menuRoutes.length)}
          </p>
          <p key={shown.key} className="menu-caption mt-3 font-display text-[clamp(2.2rem,3.6vw,4rem)] leading-none text-ivory uppercase">
            {shown.label}
          </p>
          <p key={`hint-${shown.key}`} className="menu-caption mt-3 text-[1rem] tracking-[0.04em] text-ivory/90">
            {shown.hint}
          </p>
        </div>
      </aside>

      <div className="absolute inset-0 grid grid-rows-[auto_1fr_auto] px-(--gutter)">
        <div className="menu-fade flex h-(--header-h) items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center justify-between gap-4 lg:w-[calc(100%-var(--menu-picture)-var(--gutter)-3vw)] lg:flex-none">
            <DeveloperLogo />
            <button
              type="button"
              onClick={() => onNavigate("/")}
              aria-label="Home"
              aria-current={currentId === "home" ? "page" : undefined}
              className="group grid size-11 shrink-0 place-items-center rounded-full border border-ivory/40 text-ivory transition-colors duration-500 hover:border-gold-400 hover:bg-gold-500 hover:text-midnight focus-visible:border-gold-400 focus-visible:bg-gold-500 focus-visible:text-midnight aria-[current=page]:border-gold-400 aria-[current=page]:text-gold-300"
            >
              <HomeIcon className="size-[1.1rem] fill-none stroke-current" />
            </button>
          </div>
          <button type="button" onClick={onClose} className="group ml-auto flex min-h-11 shrink-0 items-center gap-4 rounded-full py-2 pr-1 pl-4 text-ivory">
            <span className="text-[0.7rem] font-medium tracking-[0.3em] uppercase group-hover:text-gold-300 max-[23rem]:sr-only">Close</span>
            <span className="grid size-11 place-items-center rounded-full border border-ivory/50 bg-ink/30 transition-colors duration-500 group-hover:border-gold-400 group-hover:bg-gold-500 group-hover:text-midnight">
              <CloseIcon className="size-3.5 fill-none stroke-current" />
            </span>
          </button>
        </div>

        <nav
          aria-label="Sections"
          onScroll={onScroll}
          onPointerLeave={() => hover(null)}
          className="page-scroll menu-scroll -mx-2 flex min-h-0 flex-col justify-center-safe px-2 py-2 lg:w-[calc(100%-var(--menu-picture)-var(--gutter)-3vw)]"
        >
          <ol className="grid grid-cols-1 max-lg:short:grid-cols-2 max-lg:short:gap-x-8">
            {menuRoutes.map((r, i) => {
              const current = i === currentRow;
              const hovered = i === activeRow && hoverRow !== null;
              const row = (
                <button
                  type="button"
                  data-route={r.id}
                  aria-current={current && !r.subs ? "page" : undefined}
                  onClick={() => onNavigate(r.path)}
                  onPointerEnter={(e) => e.pointerType !== "touch" && hover(i)}
                  onFocus={() => hover(i)}
                  className={`group relative flex min-h-11 items-baseline gap-4 py-[clamp(0.15rem,0.7vh,0.55rem)] text-left outline-offset-2 ${r.subs ? "flex-none" : "w-full"}`}
                >
                  <span
                    className={`menu-row-number num w-6 shrink-0 text-[0.68rem] transition-colors duration-500 ${current ? "text-gold-300" : "text-gold-200/75 group-hover:text-gold-200 group-focus-visible:text-gold-200"}`}
                  >
                    {pad2(i + 1)}
                  </span>
                  <span className="-my-[0.14em] shrink-0 overflow-hidden py-[0.14em]">
                    <span
                      className={`menu-row-label block font-display text-[clamp(1.15rem,min(3.4vw,3.4vh),1.75rem)] leading-[1.08] tracking-[0.02em] whitespace-nowrap uppercase transition-[color,translate] duration-500 ease-silk group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5 lg:text-[clamp(1.05rem,min(1.75vw,3.1vh),2rem)] ${hovered ? "text-gold-200" : current ? "text-gold-300" : "text-ivory"}`}
                    >
                      {r.label}
                    </span>
                  </span>
                  {!r.subs && (
                    <span className="ml-auto hidden min-w-0 self-center text-right text-[0.62rem] leading-snug tracking-[0.22em] text-gold-200/70 uppercase transition-colors duration-500 group-hover:text-gold-200 group-focus-visible:text-gold-200 md:block lg:hidden short:hidden">
                      {r.hint}
                    </span>
                  )}
                  {current && <span className="absolute top-1/2 -left-4 size-1.5 -translate-y-1/2 rounded-full bg-gold-400" aria-hidden="true" />}
                </button>
              );
              return (
                <li key={r.id} className="@container relative">
                  {r.subs ? (
                    <div className="flex flex-wrap items-center">
                      {row}
                      <span className="-ml-10 min-w-0 flex-[1_1_1rem] @max-[18rem]:-ml-6" aria-hidden="true" />
                      <div role="group" aria-label={r.label} className="menu-row-sub ml-10 flex flex-wrap gap-1.5 pb-[clamp(0.15rem,0.7vh,0.55rem)] @max-[18rem]:ml-6">
                        {r.subs.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            data-sub={s.id}
                            aria-label={s.label}
                            aria-current={current && s.id === currentSub ? "page" : undefined}
                            onClick={() => onNavigate(s.path)}
                            onPointerEnter={(e) => e.pointerType !== "touch" && hover(i, s.id)}
                            onFocus={() => hover(i, s.id)}
                            className={`chip px-3! tracking-[0.14em]! whitespace-nowrap ${hovered && hoverSub === s.id ? "border-gold-300! text-gold-200!" : ""} aria-[current=page]:border-gold-500! aria-[current=page]:bg-gold-500! aria-[current=page]:text-midnight!`}
                          >
                            {s.short}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    row
                  )}
                  <span className="menu-row-rule relative block h-px bg-linear-to-r from-gold-400/45 via-gold-400/25 to-gold-400/5" aria-hidden="true">
                    <span
                      className={`absolute inset-y-0 left-0 w-full origin-left bg-linear-to-r from-gold-200 via-gold-400/60 to-transparent transition-[scale] duration-700 ease-silk ${hovered ? "scale-x-100" : "scale-x-0"}`}
                    />
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="menu-fade flex items-end justify-between gap-6 pt-[clamp(0.75rem,3vh,2rem)] pb-[max(clamp(0.75rem,3vh,2rem),var(--credit-space))] text-[0.62rem] tracking-[0.3em] text-gold-200/80 uppercase">
          <div className="flex items-center gap-[clamp(0.75rem,1.2vw,1.25rem)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- small QR, no optimisation needed */}
            <img
              src={rera.qr}
              alt="QR code for the MahaRERA project page"
              draggable="false"
              className="size-[clamp(3.75rem,min(7vw,9vh),5.5rem)] shrink-0 rounded-xs bg-ivory p-[clamp(0.4rem,0.6vw,0.6rem)] short:size-14"
            />
            <div className="min-w-0 tracking-normal normal-case">
              <p className="text-[0.6rem] tracking-[0.3em] text-gold-200/80 uppercase">MahaRERA Reg. No.</p>
              <p className="num mt-1.5 text-[clamp(0.85rem,1.1vw,1.1rem)] tracking-[0.06em] text-ivory">{rera.number}</p>
              <p className="mt-1 text-[0.62rem] tracking-[0.04em] text-ivory/60 short:hidden">maharera.maharashtra.gov.in</p>
            </div>
          </div>
          <span className="hidden sm:inline lg:pb-1">{site.footerPlace}</span>
        </div>
      </div>
    </div>
  );
}
