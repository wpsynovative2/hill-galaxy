import { useEffect, useRef, useState } from "react";
import { Chevron, PlayPause } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { useExperience } from "@/lib/experience";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/*
 * 360° aerial panoramas, one per light, stacked as layers of one Marzipano
 * scene and crossfaded. The view turns slowly on its own and pauses while
 * the visitor drags.
 * PLACEHOLDER: the photo's GPS puts it 16 km from Hill Galaxy; replace with
 * the project's own (scripts/process_inputs.py cuts the tiles). To bring back
 * the light switch, shoot evening and night from the same spot and add them to
 * LIGHTS.
 */
const ROOT = "/panorama";
type LightId = "day";
const LIGHTS: { id: LightId; label: string; caption: string }[] = [{ id: "day", label: "Day", caption: "The suburb in daylight." }];

const DEG = Math.PI / 180;
const LEVELS = [
  { tileSize: 256, size: 256, fallbackOnly: true },
  { tileSize: 512, size: 512 },
  { tileSize: 512, size: 1024 },
  { tileSize: 512, size: 2048 },
  { tileSize: 512, size: 4096 },
];
const START = { yaw: -0.28, pitch: 0.14, fov: 1.47 };
const SPIN = 2.3 * DEG; // radians per second
const SPIN_EASE = 0.6; // seconds to reach full spin
const RESUME_MS = 4000;

type Pano = { view: { yaw(): number; setYaw(y: number): void }; layers: Record<LightId, { setEffects(e: object): void }>; loop: { renderOnNextFrame(): void } };

export function ViewsScreen() {
  const { menuOpen, gated } = useExperience();
  const [light, setLight] = useState<LightId>("day");
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pano = useRef<Pano | null>(null);
  const weights = useRef<Record<LightId, number>>({ day: 1 });
  const yawTween = useRef({ yaw: 0 });
  const spin = useRef({ pace: 0, held: false, last: 0, resume: 0 as ReturnType<typeof setTimeout> | 0, on: true });

  useEffect(() => {
    spin.current.on = playing && !menuOpen && !gated;
  }, [playing, menuOpen, gated]);

  // Blend the light layers by their weights.
  const applyWeights = () => {
    const layers = pano.current?.layers;
    if (!layers) return;
    let total = 0;
    LIGHTS.forEach(({ id }) => {
      const w = weights.current[id] > 0.002 ? weights.current[id] : 0;
      total += w;
      layers[id].setEffects(w ? { opacity: w / total } : { opacity: 0 });
    });
    pano.current?.loop.renderOnNextFrame();
  };

  useEffect(() => {
    let viewer: { destroy(): void } | undefined;
    let cancelled = false;
    const s = spin.current;
    import("marzipano")
      .then((mod) => {
        const Marzipano = mod.default ?? mod;
        if (cancelled || !box.current) return;
        let v;
        try {
          v = new Marzipano.Viewer(box.current, { controls: { mouseViewMode: "drag" }, stage: { progressive: true } });
        } catch {
          setFailed(true);
          return;
        }
        viewer = v;
        const controls = v.controls();
        Object.keys(controls.methods())
          .filter((m: string) => /Key/.test(m))
          .forEach((m: string) => controls.disableMethod(m));
        const limiter = Marzipano.RectilinearView.limit.traditional(3600, 100 * DEG, 120 * DEG);
        const view = new Marzipano.RectilinearView(START, limiter);
        const scene = v.createEmptyScene({ view });
        const layers = {} as Pano["layers"];
        LIGHTS.forEach(({ id }) => {
          layers[id] = scene.createLayer({
            source: Marzipano.ImageUrlSource.fromString(`${ROOT}/${id}/{z}/{f}/{y}/{x}.jpg`, { cubeMapPreviewUrl: `${ROOT}/${id}/preview.jpg` }),
            geometry: new Marzipano.CubeGeometry(LEVELS),
            pinFirstLevel: true,
          });
        });
        scene.switchTo({ transitionDuration: 0, transitionUpdate: () => {} });
        const loop = v.renderLoop();
        pano.current = { view, layers, loop };
        applyWeights();

        // The view turns slowly, easing in and out of the spin.
        loop.addEventListener("beforeRender", () => {
          const now = performance.now();
          const dt = Math.min(0.1, (now - s.last) / 1000);
          s.last = now;
          const target = s.on && !s.held && !prefersReducedMotion() ? SPIN : 0;
          s.pace += (target - s.pace) * Math.min(1, dt / SPIN_EASE);
          if (!target && s.pace < SPIN / 200) {
            s.pace = 0;
            return;
          }
          view.setYaw(view.yaw() + s.pace * dt);
          loop.renderOnNextFrame();
        });
        controls.addEventListener("active", () => {
          gsap.killTweensOf(yawTween.current);
          clearTimeout(s.resume);
          s.held = true;
          s.pace = 0;
        });
        controls.addEventListener("inactive", () => {
          clearTimeout(s.resume);
          s.resume = setTimeout(() => {
            s.held = false;
            s.last = performance.now();
            loop.renderOnNextFrame();
          }, RESUME_MS);
        });
        s.last = performance.now();
        loop.renderOnNextFrame();
        if (!prefersReducedMotion() && box.current) gsap.from(box.current, { autoAlpha: 0, duration: 1, ease: "power2.out" });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      clearTimeout(s.resume);
      viewer?.destroy();
      pano.current = null;
    };
  }, []);

  // Restart the spin when play resumes.
  useEffect(() => {
    if (!playing || menuOpen || gated) return;
    spin.current.held = false;
    spin.current.last = performance.now();
    pano.current?.loop.renderOnNextFrame();
  }, [playing, menuOpen, gated]);

  const choose = (id: LightId) => {
    setLight(id);
    const to = Object.fromEntries(LIGHTS.map((l) => [l.id, l.id === id ? 1 : 0]));
    gsap.to(weights.current, { ...to, duration: prefersReducedMotion() ? 0 : 1.4, ease: "power2.inOut", onUpdate: applyWeights, overwrite: true });
  };

  // The arrows swing the view by a quarter turn.
  const swing = (dir: number) => {
    const p = pano.current;
    if (!p) return;
    spin.current.held = true;
    clearTimeout(spin.current.resume);
    yawTween.current.yaw = p.view.yaw();
    gsap.to(yawTween.current, {
      yaw: p.view.yaw() + dir * 45 * DEG,
      duration: prefersReducedMotion() ? 0 : 1.2,
      ease: "silk",
      overwrite: true,
      onUpdate: () => {
        p.view.setYaw(yawTween.current.yaw);
        p.loop.renderOnNextFrame();
      },
      onComplete: () => {
        spin.current.resume = setTimeout(() => (spin.current.held = false), RESUME_MS);
      },
    });
  };

  const current = LIGHTS.find((l) => l.id === light)!;
  return (
    <section className="absolute inset-0 overflow-hidden bg-ink" aria-label="Views">
      <div
        ref={box}
        data-own-gesture=""
        role="img"
        aria-label={`360 degree aerial panorama, ${current.label.toLowerCase()}. Drag to look around.`}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
      />
      {failed && (
        // eslint-disable-next-line @next/next/no-img-element -- still when WebGL is unavailable
        <img src={`${ROOT}/${light}/still.webp`} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-ink)_60%,transparent),transparent_32%,transparent_62%,color-mix(in_srgb,var(--color-ink)_85%,transparent))]" />
      {/* Keeps the words readable over a white sky and bright roofs. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_140%_40%_at_0%_0%,color-mix(in_srgb,var(--color-ink)_80%,transparent),color-mix(in_srgb,var(--color-ink)_35%,transparent)_55%,transparent),radial-gradient(ellipse_140%_35%_at_0%_100%,color-mix(in_srgb,var(--color-ink)_75%,transparent),transparent)] sm:bg-[radial-gradient(ellipse_55%_55%_at_0%_0%,color-mix(in_srgb,var(--color-ink)_80%,transparent),color-mix(in_srgb,var(--color-ink)_35%,transparent)_55%,transparent),radial-gradient(ellipse_45%_45%_at_0%_100%,color-mix(in_srgb,var(--color-ink)_75%,transparent),transparent)]" />
      <div className="page pointer-events-none flex flex-col">
        <div className="pointer-events-auto max-w-md">
          <PageTitle id="views" title="Views" subtitle="The city from above" />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-(--gutter) bottom-[max(clamp(1rem,4vh,2.5rem),var(--credit-space))] flex flex-wrap items-end justify-between gap-4">
        <div data-reveal="">
          <p className="eyebrow">
            {current.label} · <span className="num">115 m</span> aerial
          </p>
          <p key={light} className="menu-caption mt-2 text-[clamp(1rem,1.3vw,1.25rem)] text-ivory">
            {current.caption}
          </p>
        </div>
        <div data-reveal="" className="glass-panel pointer-events-auto flex items-center gap-1.5 rounded-full p-1.5">
          {LIGHTS.length > 1 && (
            <>
              <div role="group" aria-label="Light" className="flex items-center gap-1">
                {LIGHTS.map((l) => (
                  <button key={l.id} type="button" className="chip" aria-pressed={light === l.id} onClick={() => choose(l.id)}>
                    {l.label}
                  </button>
                ))}
              </div>
              <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
            </>
          )}
          <button type="button" className="btn-icon border-transparent!" aria-label={playing ? "Pause turning" : "Turn the view"} onClick={() => setPlaying((p) => !p)}>
            <PlayPause paused={!playing} />
          </button>
          <button type="button" className="btn-icon border-transparent!" aria-label="Look left" onClick={() => swing(-1)}>
            <Chevron direction="left" />
          </button>
          <button type="button" className="btn-icon border-transparent!" aria-label="Look right" onClick={() => swing(1)}>
            <Chevron />
          </button>
        </div>
      </div>
      <p className="pointer-events-none absolute bottom-(--credit-bottom) left-1/2 -translate-x-1/2 text-center text-[0.52rem] tracking-[0.22em] text-ivory/70 uppercase max-md:hidden">
        360° aerial panorama · sample view, Hill Galaxy shoot to follow
      </p>
      <p className="pointer-events-none absolute right-(--gutter) bottom-(--credit-bottom) text-[0.52rem] tracking-[0.22em] text-ivory/70 uppercase">Sample view</p>
    </section>
  );
}
