"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { knownPath, routeForPath, site, type Tone } from "@/content/site";
import { ExperienceContext, locationKey, markInstant, useMediaQuery, type ExperienceApi, type StageLocation } from "@/lib/experience";
import { sceneState, setScene, type SceneName } from "@/lib/scene";
import { useFullscreen } from "@/lib/use-fullscreen";
import { renderScreen } from "@/components/screens/registry";
import { Disclaimer } from "./disclaimer";
import { Gate } from "./gate";
import { RouteStage } from "./route-stage";
import { SiteHeader } from "./site-header";
import { SiteMenu } from "./site-menu";

const SilkBackground = dynamic(() => import("./silk-background"), { ssr: false });

/** The whole presentation: one persistent shell around the current page. */
export default function Experience() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const router = useRouter();
  const route = routeForPath(pathname);
  const location = useMemo<StageLocation>(() => ({ pathname, search, key: locationKey(pathname, search) }), [pathname, search]);

  const lowPower = useMediaQuery("(max-width: 900px), (pointer: coarse)");
  const fullscreen = useFullscreen();
  const [enteredInWindow, setEnteredInWindow] = useState(false);
  const gated = fullscreen.supported ? !fullscreen.active : !enteredInWindow;

  // Once in, a return to the gate reads "Tap to resume".
  const [resumed, setResumed] = useState(false);
  if (!gated && !resumed) setResumed(true);

  // Every fresh load opens on the disclaimer, above the gate.
  const [disclaimerOpen, setDisclaimerOpen] = useState(true);

  const [menuState, setMenuOpen] = useState(false);
  const menuOpen = menuState && !gated;
  const [tone, setTone] = useState<Tone | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Any navigation closes the menu.
  const [lastKey, setLastKey] = useState(location.key);
  if (lastKey !== location.key) {
    setLastKey(location.key);
    setMenuOpen(false);
  }

  // Unknown addresses go home.
  useLayoutEffect(() => {
    if (!knownPath(pathname)) router.replace("/");
  }, [pathname, router]);

  // The background follows the page, and darkens while the menu is open.
  const beforeMenu = useRef<{ preset: SceneName; path: string } | null>(null);
  useLayoutEffect(() => {
    sceneState.menuOpen = menuOpen;
    if (menuOpen) {
      beforeMenu.current = { preset: sceneState.preset, path: pathname };
      setScene("menu");
    } else if (beforeMenu.current) {
      if (beforeMenu.current.path === pathname) setScene(beforeMenu.current.preset);
      beforeMenu.current = null;
    }
    // Only the menu toggling should restore the mood, not the path changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen]);
  useLayoutEffect(() => setScene(route.scene), [route.scene]);

  const enter = async () => {
    if (!fullscreen.supported || !(await fullscreen.request())) setEnteredInWindow(true);
  };

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    requestAnimationFrame(() => menuButton.current?.focus({ preventScroll: true }));
  }, []);

  const go = useCallback(
    (path: string) => {
      if (menuOpen && path === location.key) {
        setMenuOpen(false);
        return;
      }
      markInstant(menuOpen ? path : null);
      router.push(path, { scroll: false });
    },
    [router, location.key, menuOpen],
  );

  const api = useMemo<ExperienceApi>(
    () => ({ openMenu: () => setMenuOpen(true), go, menuOpen, setTone, gated }),
    [go, menuOpen, gated],
  );

  const view = new URLSearchParams(search).get("view");

  return (
    <ExperienceContext value={api}>
      <main className="fixed inset-0 overflow-hidden bg-midnight">
        <SilkBackground quality={lowPower ? "low" : "high"} />
        <div className={`page-frame transition-opacity duration-700 ${gated ? "opacity-0" : "opacity-100"}`} inert={gated} aria-hidden={gated || undefined}>
          <div className={`absolute inset-0 transition-opacity duration-700 ${menuOpen ? "opacity-0" : "opacity-100"}`} inert={menuOpen}>
            <RouteStage location={location} active={!gated} render={renderScreen} />
          </div>
          <SiteHeader
            route={route}
            tone={tone}
            hidden={route.id === "home" || menuOpen}
            menuOpen={menuOpen}
            onMenu={() => setMenuOpen(true)}
            menuButton={menuButton}
          />
          <SiteMenu open={menuOpen} currentId={route.id} currentView={view} onClose={closeMenu} onNavigate={go} />
        </div>
        <div className="grain" aria-hidden="true" />
        <Credit tone={gated || menuOpen ? "dark" : tone || route.tone || "dark"} />
        <Gate
          open={gated}
          resumed={resumed}
          supported={fullscreen.supported}
          keyboardLocked={fullscreen.keyboardLocked}
          held={disclaimerOpen}
          onEnter={enter}
        />
        {disclaimerOpen && <Disclaimer onAccept={() => setDisclaimerOpen(false)} />}
      </main>
    </ExperienceContext>
  );
}

/** The agency credit, bottom left on every page. */
function Credit({ tone }: { tone: Tone }) {
  return (
    <div data-tone={tone} className="credit pointer-events-none fixed z-[110] text-fg opacity-85">
      <p className="flex aspect-[800/214] w-full flex-col justify-center leading-none">
        <span className="text-[0.34rem] tracking-[0.32em] uppercase opacity-80">Powered by</span>
        <span className="mt-[0.2em] font-logo text-[0.78rem] tracking-[0.06em] uppercase">{site.credit}</span>
      </p>
    </div>
  );
}
