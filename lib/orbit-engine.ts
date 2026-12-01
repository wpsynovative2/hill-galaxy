import { framePath, ORBIT, type OrbitSet } from "@/content/orbit";
import { prefersReducedMotion } from "./gsap";
import { sceneState } from "./scene";

/*
 * The 360° orbit: a ring of pre-rendered frames per light. A cache fetches
 * and decodes frames around the one in view; a controller turns drag, wheel
 * and keys into a frame position with inertia. Both live outside React and
 * survive page changes, so the tower reopens where it was left.
 */

export const TUNING = {
  dragFramesPerScreen: 60,
  wheelFramesPerPixel: 0.05,
  follow: 16,
  friction: 3.5,
  maxSpin: 90,
  minSpin: 0.6,
  /** Seconds for a change of light: a base, plus this much per full swing. */
  lightSeconds: [1.4, 0.8] as const,
};

export const wrap = (n: number, m: number) => ((n % m) + m) % m;
/** Shortest signed distance from a to b around a ring of m. */
export const ringDelta = (a: number, b: number, m: number) => {
  const d = wrap(b - a, m);
  return d > m / 2 ? d - m : d;
};

/** Frame width for this screen: the small set unless it would look soft. */
function pickWidth() {
  const w = window.screen?.width ?? window.innerWidth;
  const h = window.screen?.height ?? window.innerHeight;
  const needed = Math.max(w, (h * 16) / 9) * Math.min(window.devicePixelRatio || 1, 2) * 1.3;
  return needed <= 1500 ? ORBIT.widths[0] : ORBIT.widths[1];
}

const lowMemory = () => ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Fetched frames (as blobs) and decoded ones (as bitmaps, least recently used dropped first). */
export class FrameCache {
  private blobs = new Map<string, Blob>();
  private loading = new Map<string, Promise<Blob>>();
  private bitmaps = new Map<string, ImageBitmap>();
  private decoding = new Set<string>();
  private failed = new Set<string>();
  private pinned = new Map<string, number>();
  private listeners = new Set<() => void>();

  constructor(
    readonly width: number,
    readonly capacity: number,
  ) {}

  onDecoded(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  load(set: OrbitSet, i: number, priority: RequestPriority = "high") {
    const key = `${set}:${i}`;
    const blob = this.blobs.get(key);
    if (blob) return Promise.resolve(blob);
    let pending = this.loading.get(key);
    if (!pending) {
      pending = fetch(framePath(set, this.width, i), { priority })
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status} ${r.url}`);
          return r.blob();
        })
        .then((b) => (this.blobs.set(key, b), b))
        .finally(() => this.loading.delete(key));
      this.loading.set(key, pending);
    }
    return pending;
  }

  peek(set: OrbitSet, i: number) {
    return this.bitmaps.get(`${set}:${i}`);
  }

  /** Make sure a frame is decoded, or on its way. */
  ensure(set: OrbitSet, i: number) {
    const key = `${set}:${i}`;
    const bmp = this.bitmaps.get(key);
    if (bmp) {
      // Touch it: most recently used goes to the back.
      this.bitmaps.delete(key);
      this.bitmaps.set(key, bmp);
      return;
    }
    if (this.decoding.has(key) || this.failed.has(key)) return;
    this.decoding.add(key);
    this.load(set, i)
      .then((b) => createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }))
      .then((b) => {
        this.bitmaps.set(key, b);
        this.evict();
        this.listeners.forEach((fn) => fn());
      })
      .catch(() => this.failed.add(key))
      .finally(() => this.decoding.delete(key));
  }

  pin(set: OrbitSet, i: number) {
    const key = `${set}:${i}`;
    this.pinned.set(key, (this.pinned.get(key) ?? 0) + 1);
  }

  unpin(set: OrbitSet, i: number) {
    const key = `${set}:${i}`;
    const n = (this.pinned.get(key) ?? 0) - 1;
    if (n > 0) this.pinned.set(key, n);
    else this.pinned.delete(key);
  }

  /** Fetch every frame of these sets, nearest first, a few at a time. */
  async preload(sets: OrbitSet[], from: number, workers: number, onProgress: (done: number, total: number) => void, paused: () => boolean) {
    const order: number[] = [];
    const seen = new Set<number>();
    for (let d = 0; d <= ORBIT.frames / 2; d++)
      for (const i of d === 0 ? [from] : [from + d, from - d]) {
        const f = wrap(i, ORBIT.frames);
        if (!seen.has(f)) {
          seen.add(f);
          order.push(f);
        }
      }
    const jobs = order.flatMap((i) => sets.map((s) => [s, i] as const));
    let next = 0;
    let done = 0;
    const worker = async () => {
      while (next < jobs.length) {
        while (paused()) await new Promise((r) => setTimeout(r, 300));
        const [s, i] = jobs[next++];
        try {
          await this.load(s, i, "low");
        } catch {
          // A missing frame just stays missing; the view skips it.
        }
        onProgress(++done, jobs.length);
      }
    };
    await Promise.all(Array.from({ length: workers }, worker));
  }

  private evict() {
    for (const [key, bmp] of this.bitmaps) {
      if (this.bitmaps.size <= this.capacity) break;
      if (this.pinned.has(key)) continue;
      bmp.close();
      this.bitmaps.delete(key);
    }
  }
}

/** Drag, flick, wheel and arrow keys to a frame position, with inertia and snapping. */
export class OrbitController {
  position: number;
  target: number;
  velocity = 0;
  dragging = false;
  direction = 1;
  hover = { x: 0, y: 0 };
  hovering = false;
  moved = false;
  onChange: (() => void) | null = null;
  onFirstMove: (() => void) | null = null;

  private el: HTMLElement | null = null;
  private pointerId: number | null = null;
  private dragMoved = false;
  private downX = 0;
  private downY = 0;
  private lastX = 0;
  private lastT = 0;

  constructor(
    readonly count: number,
    start = 0,
  ) {
    this.position = this.target = start;
  }

  get frame() {
    return wrap(Math.round(this.position), this.count);
  }

  get moving() {
    return this.dragging || Math.abs(this.velocity) > TUNING.minSpin || Math.abs(this.target - this.position) > 0.02;
  }

  /** Turn by whole frames. */
  step(frames: number) {
    this.velocity = 0;
    this.target = Math.round(this.target) + frames;
    this.direction = Math.sign(frames) || this.direction;
    this.first();
    this.onChange?.();
  }

  private first() {
    if (this.moved) return;
    this.moved = true;
    this.onFirstMove?.();
  }

  setOnFirstMove(fn: (() => void) | null) {
    this.onFirstMove = fn;
  }

  /** Call fn on every input; returns the unsubscribe. */
  listen(fn: () => void) {
    this.onChange = fn;
    return () => {
      if (this.onChange === fn) this.onChange = null;
    };
  }

  private onDown = (e: PointerEvent) => {
    if (this.pointerId !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
    this.pointerId = e.pointerId;
    this.el?.setPointerCapture(e.pointerId);
    this.dragging = true;
    this.dragMoved = false;
    this.velocity = 0;
    this.target = this.position;
    this.downX = this.lastX = e.clientX;
    this.downY = e.clientY;
    this.lastT = e.timeStamp;
    this.onChange?.();
  };

  private onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && this.pointerId === null && this.el) {
      const r = this.el.getBoundingClientRect();
      this.hover.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.hover.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      this.hovering = true;
      this.onChange?.();
    }
    if (e.pointerId !== this.pointerId || !this.el) return;
    if (!this.dragMoved && Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 6) {
      this.dragMoved = true;
      this.first();
    }
    const frames = ((e.clientX - this.lastX) * TUNING.dragFramesPerScreen) / this.el.clientWidth;
    const dt = Math.max(e.timeStamp - this.lastT, 1);
    this.target += frames;
    if (frames) this.direction = Math.sign(frames);
    this.velocity = this.velocity * 0.6 + (frames / dt) * 1000 * 0.4;
    this.lastX = e.clientX;
    this.lastT = e.timeStamp;
    this.onChange?.();
  };

  private onUp = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.dragging = false;
    // A pause before letting go means no flick.
    if (e.timeStamp - this.lastT > 90) this.velocity = 0;
    this.velocity = Math.max(-TUNING.maxSpin, Math.min(TUNING.maxSpin, this.velocity));
    this.onChange?.();
  };

  private onLeave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.pointerId !== null) return;
    this.hover.x = this.hover.y = 0;
    this.hovering = false;
    this.onChange?.();
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const frames = -(e.deltaMode === 1 ? d * 16 : e.deltaMode === 2 ? d * 400 : d) * TUNING.wheelFramesPerPixel;
    this.target += frames;
    this.velocity = 0;
    if (frames) this.direction = Math.sign(frames);
    this.first();
    this.onChange?.();
  };

  private onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (sceneState.menuOpen || e.defaultPrevented) return;
    if ((e.target as HTMLElement).closest?.('input, select, textarea, [role="dialog"], [role="tablist"], [role="slider"]')) return;
    e.preventDefault();
    this.step(e.key === "ArrowRight" ? 1 : -1);
  };

  attach(el: HTMLElement, { keys = false } = {}) {
    this.el = el;
    const opts: AddEventListenerOptions = { passive: false };
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointermove", this.onMove);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointercancel", this.onUp);
    el.addEventListener("pointerleave", this.onLeave);
    el.addEventListener("wheel", this.onWheel, opts);
    if (keys) window.addEventListener("keydown", this.onKey);
    return () => {
      el.removeEventListener("pointerdown", this.onDown);
      el.removeEventListener("pointermove", this.onMove);
      el.removeEventListener("pointerup", this.onUp);
      el.removeEventListener("pointercancel", this.onUp);
      el.removeEventListener("pointerleave", this.onLeave);
      el.removeEventListener("wheel", this.onWheel);
      window.removeEventListener("keydown", this.onKey);
      this.el = null;
    };
  }

  /** Advance by dt seconds: coast, settle on a whole frame, follow the target. */
  update(dt: number) {
    const still = prefersReducedMotion();
    if (!this.dragging) {
      if (!still && Math.abs(this.velocity) > TUNING.minSpin) {
        this.target += this.velocity * dt;
        this.velocity *= Math.exp(-TUNING.friction * dt);
      } else {
        this.velocity = 0;
        this.target += (Math.round(this.target) - this.target) * (still ? 1 : 1 - Math.exp(-10 * dt));
      }
    }
    this.position += (this.target - this.position) * (still ? 1 : 1 - Math.exp(-TUNING.follow * dt));
    if (Math.abs(this.target - this.position) < 0.002) this.position = this.target;
  }
}

type Engine = {
  cache: FrameCache;
  /** The frame last shown, kept across visits. */
  frame: number;
  progress: number;
  progressListeners: Set<(p: number) => void>;
  /** Orbit views currently mounted; preloading pauses when none are. */
  views: number;
};

let engine: Engine | null = null;

/** The shared orbit engine; starts preloading every frame on first use. */
export function orbitEngine() {
  if (engine) return engine;
  const cache = new FrameCache(pickWidth(), lowMemory() ? 18 : 36);
  const e: Engine = { cache, frame: ORBIT.startFrame, progress: 0, progressListeners: new Set(), views: 0 };
  engine = e;
  const report = (done: number, total: number) => {
    e.progress = done / total;
    e.progressListeners.forEach((fn) => fn(e.progress));
  };
  if (saveData()) report(1, 1);
  else void cache.preload(["day", "evening"], e.frame, 3, report, () => e.views === 0);
  return e;
}

/** Remember where the tower was left, for the next visit. */
export function rememberFrame(e: Engine, frame: number) {
  if (frame >= 0) e.frame = frame;
}

/** Count a mounted view; returns the cleanup. */
export function orbitOnScreen(e: Engine) {
  e.views++;
  return () => {
    e.views = Math.max(0, e.views - 1);
  };
}
