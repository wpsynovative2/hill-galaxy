import { useEffect, useRef } from "react";

type Options = {
  onNext: () => void;
  onPrev: () => void;
  enabled?: boolean;
  /** Minimum time between two steps. */
  lockMs?: number;
};

const SCROLLABLE = "[data-scrollable], input, textarea, select, iframe, video";

/**
 * Turns one wheel gesture, swipe or arrow key into a single step.
 * A trackpad fling keeps firing wheel events long after the gesture;
 * those are swallowed until the wheel has been quiet for a moment.
 */
export function useStepper({ onNext, onPrev, enabled = true, lockMs = 900 }: Options) {
  const handlers = useRef({ onNext, onPrev });
  useEffect(() => {
    handlers.current = { onNext, onPrev };
  });

  useEffect(() => {
    if (!enabled) return;

    let lockedUntil = 0;
    let wheelSum = 0;
    let gestureUsed = false;
    let quietTimer: ReturnType<typeof setTimeout> | undefined;
    let touchStart: { x: number; y: number } | null = null;

    const step = (direction: 1 | -1) => {
      const now = performance.now();
      if (now < lockedUntil) return;
      lockedUntil = now + lockMs;
      if (direction > 0) handlers.current.onNext();
      else handlers.current.onPrev();
    };

    const insideScrollable = (target: EventTarget | null) =>
      target instanceof Element && target.closest(SCROLLABLE) !== null;

    const onWheel = (event: WheelEvent) => {
      if (insideScrollable(event.target) || event.ctrlKey) return;
      clearTimeout(quietTimer);
      quietTimer = setTimeout(() => {
        wheelSum = 0;
        gestureUsed = false;
      }, 180);
      if (gestureUsed) return;
      wheelSum += Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : 0;
      if (Math.abs(wheelSum) > 45) {
        gestureUsed = true;
        step(wheelSum > 0 ? 1 : -1);
        wheelSum = 0;
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (insideScrollable(event.target)) return;
      const t = event.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (!touchStart) return;
      const t = event.changedTouches[0];
      const dx = touchStart.x - t.clientX;
      const dy = touchStart.y - t.clientY;
      touchStart = null;
      if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.2) step(dy > 0 ? 1 : -1);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (insideScrollable(event.target)) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        step(-1);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(quietTimer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [enabled, lockMs]);
}
