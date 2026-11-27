"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Drag, Pause, Play, RotateLeft, RotateRight } from "@/components/ui/icons";
import { ORBIT, framePath } from "@/content/orbit";
import type { TimeOfDay } from "@/content/renders";

const N = ORBIT.frames;
const wrap = (i: number) => ((i % N) + N) % N;

// Decoded frames survive navigation, so returning to the page is instant.
const frameCache = new Map<string, HTMLImageElement>();

function loadFrame(url: string): Promise<HTMLImageElement> {
  const cached = frameCache.get(url);
  if (cached?.complete && cached.naturalWidth > 0) return Promise.resolve(cached);
  const img = cached ?? new window.Image();
  if (!cached) {
    img.decoding = "async";
    img.src = url;
    frameCache.set(url, img);
  }
  return img.decode().then(() => img);
}

/** Coarse-to-fine order: every 16th frame first, so dragging works almost at once. */
function loadOrder(start: number) {
  const seen = new Set<number>();
  const order: number[] = [];
  for (const step of [16, 8, 4, 2, 1]) {
    for (let k = 0; k < N; k += step) {
      const i = wrap(start + k);
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
}

type SetState = { frames: (HTMLImageElement | undefined)[]; loaded: number; started: boolean };

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

export function OrbitViewer() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<Record<TimeOfDay, HTMLCanvasElement | null>>({ day: null, evening: null });
  const degreesRef = useRef<HTMLSpanElement>(null);

  const [activeSet, setActiveSet] = useState<TimeOfDay>(ORBIT.startSet);
  // Turns slowly on its own until the visitor takes over, unless they prefer less motion.
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => true);
  const [spinChoice, setSpinning] = useState<boolean | null>(null);
  const spinning = spinChoice ?? !reducedMotion;
  const [progress, setProgress] = useState<Record<TimeOfDay, number>>({ day: 0, evening: 0 });
  const [firstFrameReady, setFirstFrameReady] = useState(false);
  const [interacted, setInteracted] = useState(false);

  // Mutable animation state, read every frame without re-rendering.
  const motion = useRef({
    pos: ORBIT.startFrame,
    velocity: 0,
    target: null as null | { from: number; to: number; start: number; duration: number },
    dragging: false,
    lastX: 0,
    lastT: 0,
    spinning: false,
    drawn: { day: -1, evening: -1 } as Record<TimeOfDay, number>,
    width: 1024 as number,
  });
  const sets = useRef<Record<TimeOfDay, SetState>>({
    day: { frames: [], loaded: 0, started: false },
    evening: { frames: [], loaded: 0, started: false },
  });

  const startLoading = useCallback((set: TimeOfDay) => {
    const state = sets.current[set];
    if (state.started) return;
    state.started = true;
    const queue = loadOrder(Math.round(wrap(motion.current.pos)));
    const width = motion.current.width;
    let cursor = 0;
    const worker = async () => {
      while (cursor < queue.length) {
        const i = queue[cursor++];
        try {
          state.frames[i] = await loadFrame(framePath(set, width, i));
          state.loaded += 1;
          motion.current.drawn[set] = -1; // redraw: a closer frame may now exist
          if (state.loaded === 1 || state.loaded % 6 === 0 || state.loaded === N) {
            setProgress((p) => ({ ...p, [set]: state.loaded / N }));
          }
        } catch {
          // A failed frame is skipped; its neighbours stand in for it.
        }
      }
    };
    void Promise.all(Array.from({ length: 6 }, worker));
  }, []);

  // Pick a frame size once, from the stage size and pixel density.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const needed = Math.max(stage.clientWidth, (stage.clientHeight * 16) / 9) * dpr;
    motion.current.width = needed > 1150 ? 1920 : 1024;
    startLoading(ORBIT.startSet);
  }, [startLoading]);

  useEffect(() => {
    startLoading(activeSet);
  }, [activeSet, startLoading]);

  useEffect(() => {
    motion.current.spinning = spinning;
  }, [spinning]);

  // Render loop. Effects are cleaned up when Next.js hides the page, so the loop stops then too.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let raf = 0;
    let last = performance.now();
    let size = { w: 0, h: 0, dpr: 1 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { w: stage.clientWidth, h: stage.clientHeight, dpr };
      for (const set of ["day", "evening"] as const) {
        const canvas = canvasRefs.current[set];
        if (!canvas) continue;
        canvas.width = Math.round(size.w * dpr);
        canvas.height = Math.round(size.h * dpr);
        motion.current.drawn[set] = -1;
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();

    const nearest = (frames: SetState["frames"], index: number) => {
      for (let d = 0; d <= N / 2; d++) {
        const a = frames[wrap(index + d)];
        if (a) return a;
        const b = frames[wrap(index - d)];
        if (b) return b;
      }
      return undefined;
    };

    const draw = (set: TimeOfDay, index: number) => {
      const canvas = canvasRefs.current[set];
      const ctx = canvas?.getContext("2d");
      const img = nearest(sets.current[set].frames, index);
      if (!canvas || !ctx || !img) return false;
      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) * 0.4, w, h);
      return true;
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const m = motion.current;

      if (m.target) {
        const t = Math.min((now - m.target.start) / m.target.duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        m.pos = m.target.from + (m.target.to - m.target.from) * eased;
        if (t >= 1) m.target = null;
      } else if (!m.dragging) {
        if (Math.abs(m.velocity) > 0.0005) {
          m.pos += m.velocity * dt;
          m.velocity *= Math.pow(0.94, dt / 16);
        } else if (m.spinning) {
          m.pos += (dt / 40000) * N; // one full turn every 40 seconds
        }
      }

      const index = wrap(Math.round(m.pos));
      for (const set of ["day", "evening"] as const) {
        if (!sets.current[set].started || m.drawn[set] === index) continue;
        if (draw(set, index)) {
          m.drawn[set] = index;
          if (set === ORBIT.startSet) setFirstFrameReady(true);
        }
      }

      const degrees = Math.round((index / N) * 360) % 360;
      if (degreesRef.current && degreesRef.current.textContent !== `${degrees}°`) {
        degreesRef.current.textContent = `${degrees}°`;
        stage.setAttribute("aria-valuenow", String(degrees));
        stage.setAttribute("aria-valuetext", `${degrees} degrees`);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  const takeControl = () => {
    setInteracted(true);
    setSpinning(false);
  };

  const turnBy = (frames: number) => {
    takeControl();
    const m = motion.current;
    m.velocity = 0;
    m.target = { from: m.pos, to: Math.round(m.pos) + frames, start: performance.now(), duration: 900 };
  };

  // Pointer dragging: one full turn per 1.4 stage widths.
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    takeControl();
    const m = motion.current;
    m.dragging = true;
    m.target = null;
    m.velocity = 0;
    m.lastX = event.clientX;
    m.lastT = performance.now();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const m = motion.current;
    if (!m.dragging || !stageRef.current) return;
    const now = performance.now();
    const framesPerPx = N / (stageRef.current.clientWidth * 1.4);
    const delta = -(event.clientX - m.lastX) * framesPerPx;
    m.pos += delta;
    const dt = Math.max(now - m.lastT, 1);
    m.velocity = m.velocity * 0.6 + (delta / dt) * 0.4;
    m.lastX = event.clientX;
    m.lastT = now;
  };

  const onPointerUp = () => {
    const m = motion.current;
    m.dragging = false;
    if (performance.now() - m.lastT > 80) m.velocity = 0;
  };

  const onWheel = (event: React.WheelEvent) => {
    const m = motion.current;
    if (m.target) return;
    takeControl();
    m.pos += (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * 0.035;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      turnBy(-4);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      turnBy(4);
    }
  };

  const loading = progress[activeSet] < 1;

  return (
    <div className="absolute inset-0">
      <div
        ref={stageRef}
        role="slider"
        tabIndex={0}
        aria-label="Hill Galaxy in 360°. Drag, or use the left and right arrow keys, to turn the tower."
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={Math.round((ORBIT.startFrame / N) * 360)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        className="absolute inset-0 cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing focus-visible:outline-none"
      >
        <Image
          src={ORBIT.poster.src}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          placeholder="blur"
          className={`object-cover object-[50%_40%] transition-opacity duration-700 ${firstFrameReady ? "opacity-0" : "opacity-100"}`}
        />
        {ORBIT.sets.map((set) => (
          <canvas
            key={set.id}
            ref={(el) => {
              canvasRefs.current[set.id] = el;
            }}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full transition-opacity duration-[900ms] ease-silk ${
              set.id === activeSet && (set.id !== ORBIT.startSet || firstFrameReady) ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
      </div>

      {/* Shade under the header and the controls. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-linear-to-b from-midnight-950/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_45%_45%_at_0%_10%,rgb(6_9_20/.7),transparent)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-linear-to-t from-midnight-950/85 to-transparent" />

      <div
        className={`pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full bg-midnight-950/55 px-5 py-3 text-sm text-ivory backdrop-blur-md transition-opacity duration-700 ${
          interacted ? "opacity-0" : "opacity-100"
        }`}
      >
        <Drag />
        Drag to turn the tower
      </div>

      <div className="absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-4 px-(--gutter)">
        <div className="flex items-center gap-2 sm:gap-3">
          <button type="button" className="icon-btn bg-midnight-950/40 backdrop-blur-md" onClick={() => turnBy(-Math.round(N / 8))} aria-label="Turn the tower left">
            <RotateLeft />
          </button>
          <div className="segmented" role="group" aria-label="Time of day">
            {ORBIT.sets.map((set) => (
              <button key={set.id} type="button" aria-pressed={set.id === activeSet} onClick={() => setActiveSet(set.id)}>
                {set.label}
              </button>
            ))}
          </div>
          <button type="button" className="icon-btn bg-midnight-950/40 backdrop-blur-md" onClick={() => turnBy(Math.round(N / 8))} aria-label="Turn the tower right">
            <RotateRight />
          </button>
          <button
            type="button"
            className="icon-btn bg-midnight-950/40 backdrop-blur-md"
            onClick={() => {
              setInteracted(true);
              setSpinning(!spinning);
            }}
            aria-label={spinning ? "Stop turning" : "Start turning"}
            aria-pressed={spinning}
          >
            {spinning ? <Pause /> : <Play />}
          </button>
        </div>

        <div className="flex w-full max-w-xs items-center gap-3 text-[0.7rem] tracking-[0.08em] text-ivory/75">
          <span ref={degreesRef} className="w-9 tabular-nums">
            {Math.round((ORBIT.startFrame / N) * 360)}°
          </span>
          <span className="relative h-px flex-1 bg-ivory/20" aria-hidden="true">
            <span
              className="absolute inset-y-0 left-0 bg-champagne-300 transition-[width] duration-300"
              style={{ width: `${Math.round(progress[activeSet] * 100)}%` }}
            />
          </span>
          <span className="w-24 text-right" aria-live="polite">
            {loading ? `Loading ${Math.round(progress[activeSet] * 100)}%` : "Representational"}
          </span>
        </div>
      </div>
    </div>
  );
}
