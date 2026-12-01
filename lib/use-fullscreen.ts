"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
};
type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: (options?: FullscreenOptions) => Promise<void>;
};
type KeyboardLock = { lock?: (keys: string[]) => Promise<void> };

const doc = () => document as WebkitDocument;
const fullscreenElement = () => doc().fullscreenElement || doc().webkitFullscreenElement || null;

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  document.addEventListener("webkitfullscreenchange", onChange);
  return () => {
    document.removeEventListener("fullscreenchange", onChange);
    document.removeEventListener("webkitfullscreenchange", onChange);
  };
}

const keyboard = () => (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;

/** Whether the browser can hold Esc so a quick press doesn't leave full screen. */
export function useCanLockEscape() {
  return useSyncExternalStore(
    () => () => {},
    () => !!keyboard()?.lock,
    () => false,
  );
}

/**
 * Full screen state, and a request that also tries to hold the Esc key, so
 * that leaving needs a long press (Chrome on desktop).
 */
export function useFullscreen() {
  const active = useSyncExternalStore(subscribe, () => !!fullscreenElement(), () => false);
  const supported = useSyncExternalStore(
    () => () => {},
    () => !!(doc().fullscreenEnabled || doc().webkitFullscreenEnabled),
    () => true,
  );
  const [lockedWhile, setLockedWhile] = useState(false);
  // The lock only lasts while in full screen.
  const keyboardLocked = lockedWhile && active;

  const request = useCallback(async () => {
    const el = document.documentElement as WebkitElement;
    const open = el.requestFullscreen?.bind(el) || el.webkitRequestFullscreen?.bind(el);
    if (!open) return false;
    try {
      await open({ navigationUI: "hide" });
    } catch {
      return false;
    }
    try {
      await keyboard()?.lock?.(["Escape"]);
      setLockedWhile(!!keyboard()?.lock);
    } catch {
      // Keyboard lock is a nicety; full screen still works without it.
    }
    return true;
  }, []);

  return { active, supported, request, keyboardLocked };
}
