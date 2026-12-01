import { useEffect, useRef, type RefObject } from "react";
import { useExperience } from "./experience";

type StepperOptions = {
  onNext?: () => void;
  onPrev?: () => void;
  /** Milliseconds before another step is taken. */
  lock?: number;
  axis?: "both" | "x" | "y";
  /** Also step with the arrow and page keys. */
  keys?: boolean;
};

/**
 * One step per gesture: a wheel flick, a swipe or an arrow key moves to the
 * next or previous step. Gestures inside something that scrolls, or marked
 * `data-own-gesture`, are left alone.
 */
export function useStepper(ref: RefObject<HTMLElement | null>, { onNext, onPrev, lock = 1100, axis = "both", keys = true }: StepperOptions) {
  const { menuOpen } = useExperience();
  const handlers = useRef({ onNext, onPrev });
  useEffect(() => {
    handlers.current = { onNext, onPrev };
  });
  const lockedUntil = useRef(0);

  useEffect(() => {
    const root = ref.current;
    if (!root || menuOpen) return;

    const step = (dir: number) => {
      const now = performance.now();
      if (now < lockedUntil.current) return;
      lockedUntil.current = now + lock;
      if (dir > 0) handlers.current.onNext?.();
      else handlers.current.onPrev?.();
    };

    const ownsGesture = (start: EventTarget | null) => {
      for (let el = start as HTMLElement | null; el && el !== root; el = el.parentElement) {
        if (el.dataset?.ownGesture !== undefined) return true;
        if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
      }
      return false;
    };

    let wheelSum = 0;
    let wheelReset: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      if (ownsGesture(e.target)) return;
      const d = axis === "x" ? e.deltaX || e.deltaY : Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      wheelSum += d;
      clearTimeout(wheelReset);
      wheelReset = setTimeout(() => (wheelSum = 0), 180);
      if (Math.abs(wheelSum) > 45) {
        step(Math.sign(wheelSum));
        wheelSum = 0;
      }
    };

    let start: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !ownsGesture(e.target)) start = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      const across = Math.abs(dx) > Math.abs(dy);
      if ((axis === "y" && across) || (axis === "x" && !across)) return;
      const d = across ? dx : dy;
      if (Math.abs(d) > 50) step(d < 0 ? 1 : -1);
    };
    const onCancel = () => (start = null);

    const onKey = (e: KeyboardEvent) => {
      if (!keys || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [role="slider"], [role="tablist"], [data-own-keys]')) return;
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) {
        e.preventDefault();
        step(1);
      }
      if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        step(-1);
      }
    };

    // Let the browser keep the gestures we don't use.
    const previousTouch = root.style.touchAction;
    const scrolls = root.scrollHeight > root.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(root).overflowY);
    root.style.touchAction = axis === "y" ? (scrolls ? previousTouch : "pan-x pinch-zoom") : scrolls || axis === "x" ? "pan-y pinch-zoom" : "pinch-zoom";

    root.addEventListener("wheel", onWheel, { passive: true });
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.touchAction = previousTouch;
      clearTimeout(wheelReset);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
    };
  }, [ref, menuOpen, lock, axis, keys]);
}
