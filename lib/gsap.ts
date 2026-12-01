import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText, CustomEase, DrawSVGPlugin);

// The two curves every animation on the site is built from.
CustomEase.create("silk", "0.22, 1, 0.36, 1");
CustomEase.create("curtain", "0.76, 0, 0.24, 1");

export { gsap, SplitText };

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
