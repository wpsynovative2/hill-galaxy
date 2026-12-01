import { gsap, prefersReducedMotion, SplitText } from "./gsap";

/**
 * Page reveals. Mark elements with `data-reveal` and the stage plays them in
 * document order when a page arrives:
 *   (default) rise and fade      "title"  slow rise       "lines" line by line
 *   "fade"   fade only            "scale"  settle in       "line"  rule draws across
 *   "line-v" rule draws down      "mask"   curtain opens   "draw"  SVG strokes, then fill
 * `data-delay` adds seconds; `data-count` counts a number up from zero.
 */
const STAGGER = 0.06;

export function playReveal(root: HTMLElement) {
  const items = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];
  const tl = gsap.timeline({ defaults: { ease: "silk" } });
  if (prefersReducedMotion()) {
    gsap.set(items, { autoAlpha: 1 });
    return tl;
  }
  items.forEach((el, i) => {
    const kind = el.dataset.reveal || "up";
    const at = Math.min(i * STAGGER, 0.8) + Number(el.dataset.delay || 0);
    gsap.set(el, { autoAlpha: 1 });
    switch (kind) {
      case "lines":
      case "chars": {
        const split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line" });
        tl.from(split.lines, { yPercent: 100, duration: 1, stagger: 0.08 }, at);
        break;
      }
      case "title":
        tl.from(el, { autoAlpha: 0, yPercent: 6, duration: 1.4 }, at);
        break;
      case "line":
        tl.from(el, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.1 }, at);
        break;
      case "line-v":
        tl.from(el, { scaleY: 0, transformOrigin: "50% 0%", duration: 1.1 }, at);
        break;
      case "mask":
        tl.from(el, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, ease: "curtain" }, at).from(
          el.querySelector("img, [data-mask-inner]") || el,
          { scale: 1.04, duration: 1.6 },
          at,
        );
        break;
      case "scale":
        tl.from(el, { autoAlpha: 0, scale: 0.98, duration: 1 }, at);
        break;
      case "draw":
        drawIn(el, tl, at);
        break;
      case "fade":
        tl.from(el, { autoAlpha: 0, duration: 1, ease: "power2.out" }, at);
        break;
      default:
        tl.from(el, { autoAlpha: 0, y: 14, duration: 0.9 }, at);
    }
  });
  countUp(root, tl, 0.3);
  return tl;
}

/** Counts every `[data-count]` up from zero, formatted the Indian way. */
export function countUp(root: HTMLElement, tl = gsap.timeline(), at = 0) {
  root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    const format = (v: number) =>
      v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    el.textContent = format(target);
    if (prefersReducedMotion()) return;
    // Hold the final width so the line does not reflow while counting.
    const em = parseFloat(getComputedStyle(el).fontSize) || 16;
    Object.assign(el.style, { display: "inline-block", minWidth: `${el.getBoundingClientRect().width / em}em` });
    const n = { value: 0 };
    tl.to(n, { value: target, duration: 1.4, ease: "power3.out", onUpdate: () => (el.textContent = format(n.value)) }, at);
  });
  return tl;
}

/** The page leaving: its reveals lift away, then the page fades. */
export function playExit(root: HTMLElement) {
  const tl = gsap.timeline();
  if (prefersReducedMotion()) return tl;
  const items = [...root.querySelectorAll<HTMLElement>("[data-reveal]")].filter((el) => el.getBoundingClientRect().width);
  if (items.length) tl.to(items, { autoAlpha: 0, y: -6, duration: 0.35, ease: "power2.in" }, 0);
  tl.to(root, { autoAlpha: 0, duration: 0.35, ease: "power2.in" }, 0.05);
  return tl;
}

/** Strokes draw on, then fills come in and the strokes fade. */
export function drawIn(root: Element, tl: gsap.core.Timeline, at = 0) {
  const all = root.querySelectorAll("[data-draw]");
  const filled = root.querySelectorAll('[data-draw="fill"]');
  return tl
    .fromTo(all, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.2, stagger: 0.03, ease: "power2.inOut" }, at)
    .fromTo(filled, { fillOpacity: 0, strokeOpacity: 1 }, { fillOpacity: 1, duration: 0.7, stagger: 0.03, ease: "power1.out" }, at + 0.8)
    .to(filled, { strokeOpacity: 0, duration: 0.5, stagger: 0.03, ease: "power1.out" }, at + 1.3);
}

/** Jump a drawing straight to its finished state. */
export function drawDone(root: Element) {
  const all = root.querySelectorAll("[data-draw]");
  if (!all.length) return;
  gsap.set(all, { drawSVG: "100%" });
  gsap.set(root.querySelectorAll('[data-draw="fill"]'), { fillOpacity: 1, strokeOpacity: 0 });
}

/** Hide everything marked to reveal, before the first frame of a new page. */
export function hideReveals(root: HTMLElement) {
  const items = root.querySelectorAll("[data-reveal]");
  if (items.length && !prefersReducedMotion()) gsap.set(items, { autoAlpha: 0 });
}
