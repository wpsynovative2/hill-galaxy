"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo-mark";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { developer, rera } from "@/content/project";
import { formatPhone, logos, menuNumber, menuRoutes, pad2, routeForPath, routes, site } from "@/content/site";

const MenuContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({
  open: false,
  setOpen: () => {},
});

/** Whether the full-screen menu is open; pages pause their own gestures while it is. */
export const useMenu = () => use(MenuContext);

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Close the menu whenever the route changes, including browser back.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const route = routeForPath(pathname) ?? routes[0];
  const closeMenu = useCallback(() => {
    setOpen(false);
    menuButton.current?.focus();
  }, []);

  return (
    <MenuContext value={{ open, setOpen }}>
      <a
        href="#main"
        className="fixed left-4 top-4 z-[60] -translate-y-20 rounded-full bg-champagne-400 px-4 py-2 text-sm text-midnight-950 focus:translate-y-0"
      >
        Skip to content
      </a>
      <SiteHeader routeId={route.id} tone={open ? "dark" : route.tone} open={open} onToggle={() => setOpen(!open)} buttonRef={menuButton} />
      {children}
      <SiteMenu open={open} currentId={route.id} onClose={closeMenu} />
    </MenuContext>
  );
}

function SiteHeader({
  routeId,
  tone,
  open,
  onToggle,
  buttonRef,
}: {
  routeId: string;
  tone: "dark" | "light";
  open: boolean;
  onToggle: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const number = menuNumber(routeId);
  const home = routes[0];
  const prev = number > 1 ? menuRoutes[number - 2] : home;
  const next = number > 0 && number < menuRoutes.length ? menuRoutes[number] : home;
  const current = menuRoutes[number - 1];

  return (
    <header
      data-tone={tone}
      style={{ viewTransitionName: "site-header" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex h-(--header-h) items-center justify-between px-(--gutter) text-tone-fg transition-colors duration-500 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-[160%] before:bg-linear-to-b before:from-tone-bg/75 before:via-tone-bg/30 before:to-transparent"
    >
      <Link
        href="/"
        aria-label="Hill Galaxy Phase II, home"
        aria-hidden={routeId === "home" && !open ? true : undefined}
        tabIndex={routeId === "home" && !open ? -1 : undefined}
        className={`pointer-events-auto -m-2 rounded-sm p-2 transition-opacity duration-500 hover:opacity-80 ${
          routeId === "home" && !open ? "invisible opacity-0" : "opacity-100"
        }`}
      >
        <LogoMark logo={logos.hillGalaxy} decorative className="h-[clamp(2.4rem,5.2vh,3.1rem)]" />
      </Link>

      <div className="pointer-events-auto flex items-center gap-3 sm:gap-6">
        {number > 0 && !open ? (
          <nav aria-label="Previous and next page" className="hidden items-center gap-1 md:flex">
            <Link href={prev.path} className="icon-btn border-transparent!" aria-label={`Previous page: ${prev.label}`}>
              <ChevronLeft />
            </Link>
            <p className="min-w-[10.5rem] text-center text-[0.82rem] tracking-[0.06em]">
              <span className="mr-2 tabular-nums text-tone-accent">{pad2(number)}</span>
              {current.label}
            </p>
            <Link href={next.path} className="icon-btn border-transparent!" aria-label={`Next page: ${next.label}`}>
              <ChevronRight />
            </Link>
          </nav>
        ) : null}

        <button
          ref={buttonRef}
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls="site-menu"
          className="group flex h-11 items-center gap-3 rounded-full border border-tone-line pl-5 pr-4 text-[0.82rem] font-medium tracking-[0.06em] backdrop-blur-md transition-colors duration-300 hover:border-tone-accent"
        >
          {open ? "Close" : "Menu"}
          <span aria-hidden="true" className="relative block h-2.5 w-5">
            <span
              className={`absolute left-0 h-px w-full bg-current transition-transform duration-500 ease-silk ${
                open ? "top-1/2 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 h-px w-full bg-current transition-transform duration-500 ease-silk ${
                open ? "top-1/2 -rotate-45" : "top-full"
              }`}
            />
          </span>
        </button>
      </div>
    </header>
  );
}

function SiteMenu({ open, currentId, onClose }: { open: boolean; currentId: string; onClose: () => void }) {
  const [focusId, setFocusId] = useState(currentId === "home" ? menuRoutes[0].id : currentId);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const preview = menuRoutes.find((r) => r.id === focusId) ?? menuRoutes[0];

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      data-tone="dark"
      data-open={open}
      inert={!open}
      className="group/menu fixed inset-0 z-40 flex flex-col bg-midnight-950 text-tone-fg transition-[opacity,visibility] duration-500 ease-silk data-[open=false]:invisible data-[open=false]:opacity-0"
    >
      <div className="grid min-h-0 flex-1 pt-(--header-h) lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <nav aria-label="Pages" className="no-scrollbar min-h-0 overflow-y-auto px-(--gutter) py-4" data-scrollable>
          <ol className="flex flex-col">
            {menuRoutes.map((route, i) => {
              const current = route.id === currentId;
              return (
                <li
                  key={route.id}
                  style={{ transitionDelay: open ? `${120 + i * 45}ms` : "0ms" }}
                  className="translate-y-4 opacity-0 transition-[opacity,translate] duration-700 ease-silk group-data-[open=true]/menu:translate-y-0 group-data-[open=true]/menu:opacity-100"
                >
                  <Link
                    ref={i === 0 ? firstLink : undefined}
                    href={route.path}
                    aria-current={current ? "page" : undefined}
                    onMouseEnter={() => setFocusId(route.id)}
                    onFocus={() => setFocusId(route.id)}
                    onClick={() => {
                      if (current) onClose();
                    }}
                    className="group flex items-baseline gap-5 py-[clamp(0.2rem,0.9vh,0.55rem)]"
                  >
                    <span className="w-6 text-[0.75rem] tabular-nums text-tone-accent">{pad2(i + 1)}</span>
                    <span
                      className={`display text-[clamp(1.45rem,1.4vw+2.2vh,2.55rem)] transition-[color,translate] duration-500 ease-silk group-hover:translate-x-2 group-hover:text-champagne-300 group-focus-visible:translate-x-2 ${
                        current ? "text-champagne-300" : ""
                      }`}
                    >
                      {route.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <aside aria-hidden="true" className="relative hidden min-h-0 pb-6 pr-(--gutter) lg:block">
          <div className="relative h-full overflow-hidden rounded-sm">
            {menuRoutes.map((route) => (
              <Image
                key={route.id}
                src={route.preview.src}
                alt=""
                fill
                sizes="45vw"
                className={`object-cover transition-[opacity,scale] duration-700 ease-silk ${
                  route.id === preview.id ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-linear-to-t from-midnight-950/85 via-midnight-950/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-8">
              <p className="font-display text-[1.6rem] italic">{preview.label}</p>
              <p className="mt-1 text-sm text-tone-muted">{preview.hint}</p>
            </div>
          </div>
        </aside>
      </div>

      <footer className="border-t border-tone-line px-(--gutter) py-5 text-[0.72rem] leading-relaxed text-tone-muted">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <a href={rera.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-tone-fg">
            <Image src={rera.qr} alt="" width={44} height={44} className="rounded-[2px] bg-white p-0.5" unoptimized />
            <span>
              MahaRERA registration
              <span className="block text-[0.85rem] tracking-[0.04em] text-tone-fg">{rera.number}</span>
            </span>
          </a>
          <p>
            Bookings and site visits
            <span className="block text-[0.85rem] text-tone-fg">
              {developer.phones.map((phone, i) => (
                <span key={phone}>
                  {i > 0 ? " / " : ""}
                  <a href={`tel:+91${phone}`} className="hover:text-champagne-300">
                    {formatPhone(phone)}
                  </a>
                </span>
              ))}
            </span>
          </p>
          <div className="flex items-center gap-8 text-tone-fg">
            <LogoMark logo={logos.rrBuilders} className="h-7" />
            <LogoMark logo={logos.skyler} className="h-7" />
          </div>
        </div>
        <p className="mt-4 max-w-[110ch] text-[0.64rem] opacity-80">{site.disclaimer}</p>
      </footer>
    </div>
  );
}
