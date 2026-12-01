"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { Tone } from "@/content/site";

export type ExperienceApi = {
  openMenu: () => void;
  /** Navigate. From the open menu the page swaps without the leave animation. */
  go: (path: string) => void;
  menuOpen: boolean;
  /** Override the header and credit tone while a page shows a light or dark panel. */
  setTone: (tone: Tone | null) => void;
  /** The full-screen gate is up. */
  gated: boolean;
};

export const ExperienceContext = createContext<ExperienceApi>({
  openMenu: () => {},
  go: () => {},
  menuOpen: false,
  setTone: () => {},
  gated: false,
});

export const useExperience = () => useContext(ExperienceContext);

/**
 * The location the stage is showing. It lags the address bar while the old
 * page plays its leave animation, so a page always reads its own URL.
 */
export type StageLocation = { pathname: string; search: string; key: string };

export const StageLocationContext = createContext<StageLocation>({ pathname: "/", search: "", key: "/" });

export const useStageLocation = () => useContext(StageLocationContext);

/** The `?view=` of the page being shown. */
export function useView() {
  const { search } = useStageLocation();
  return new URLSearchParams(search).get("view");
}

// Navigations started from the open menu swap pages instantly.
let instantKey: string | null = null;
export const markInstant = (key: string | null) => {
  instantKey = key;
};
export const isInstant = (key: string) => instantKey === key;

export const locationKey = (pathname: string, search: string) => (search ? `${pathname}?${search}` : pathname);

/** Subscribe to a media query; false on the server. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
