
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as THREE from "three";
import { lightWeight, ORBIT, type Light, type OrbitSet } from "@/content/orbit";
import { prefersReducedMotion } from "@/lib/gsap";
import { OrbitController, orbitEngine, orbitOnScreen, rememberFrame, ringDelta, TUNING, wrap } from "@/lib/orbit-engine";

/*
 * The tower in the round. A full-screen quad samples the current frame of
 * the day and evening renders; the shader grades between them (and on to a
 * night graded from the evening set) and plays the light changes as a satin
 * wave crossing the view.
 */

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uEve;
  uniform vec2 uCover;   // share of the render across the view (cover fit and zoom)
  uniform vec2 uShift;   // offset of the render's centre, in render uv
  uniform float uT;      // light change progress; 1 = settled
  uniform float uFromW;
  uniform float uToW;
  varying vec2 vUv;

  #define PI 3.14159265

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // Frames are uploaded top row first.
  vec2 tc(vec2 p) { return vec2(p.x, 1.0 - p.y); }

  // Night from the evening render: the sky goes to plum dark, the scene
  // dims, warm-lit facades keep a glow as if floodlit.
  vec3 nightOf(vec3 eve, vec2 p) {
    float l = luma(eve);
    float sat = max(eve.r, max(eve.g, eve.b)) - min(eve.r, min(eve.g, eve.b));
    float skyish = smoothstep(0.48, 0.9, p.y) * smoothstep(0.3, 0.7, l) * (1.0 - smoothstep(0.08, 0.28, sat));
    vec3 c = eve * vec3(0.30, 0.25, 0.33);
    c = mix(c, mix(vec3(0.16, 0.10, 0.14), vec3(0.05, 0.03, 0.05), smoothstep(0.55, 1.0, p.y)), skyish * 0.9);
    float warm = clamp((eve.r - eve.b) * 2.2, 0.0, 1.0) * smoothstep(0.3, 0.75, l);
    c += eve * vec3(1.05, 0.70, 0.42) * warm * 0.5 * (1.0 - skyish);
    return c;
  }

  // The render at light w: 0 day, 0.5 evening, 1 night.
  vec3 plate(vec2 p, float w) {
    vec2 q = tc(p);
    if (w <= 0.0) return texture2D(uDay, q).rgb;
    vec3 eve = texture2D(uEve, q).rgb;
    if (w < 0.5) return mix(texture2D(uDay, q).rgb, eve, smoothstep(0.0, 1.0, w * 2.0));
    return mix(eve, nightOf(eve, p), smoothstep(0.0, 1.0, (w - 0.5) * 2.0));
  }

  // The light change: a ribbon of satin sweeps across, the new light behind it.
  vec3 silkTurn(vec2 p) {
    float darker = step(uFromW, uToW);
    float t = uT * uT * (3.0 - 2.0 * uT);
    float along = mix(1.0 - p.x, p.x, darker) + (p.y - 0.5) * 0.28;
    float ripple = 0.055 * sin(p.y * 5.5 + uT * 5.0) + 0.03 * sin(p.y * 11.0 - uT * 7.0 + 1.7) + 0.02 * sin(p.y * 19.0 + uT * 3.0 + 4.1);
    float x = mix(-0.45, 1.75, t) - along - ripple;          // > 0 once the wave has passed
    float ribbon = exp(-pow((x - 0.03) / 0.035, 2.0));
    float ahead = exp(-pow((x + 0.09 + 0.015 * sin(p.y * 9.0 + uT * 6.0)) / 0.016, 2.0));
    float fold = exp(-pow((x - 0.12) / 0.05, 2.0));
    vec2 bend = normalize(vec2(mix(-1.0, 1.0, darker), 0.28));
    vec2 pp = p + bend * 0.005 * ribbon * sin(p.y * 38.0 + uT * 9.0);
    float k = smoothstep(-0.02, 0.22, x);
    vec3 col = plate(pp, mix(uFromW, uToW, k));
    vec3 satin = vec3(0.94, 0.82, 0.63);
    float threads = 0.72 + 0.28 * sin((p.y - along * 0.3) * 160.0 + ripple * 40.0);
    float swing = min(abs(uToW - uFromW) * 2.0, 1.0);
    col *= 1.0 - 0.22 * fold * swing;
    col = mix(col, col * 0.55 + satin * (0.3 + 0.55 * luma(col)), ribbon * 0.5 * threads * swing);
    col += satin * ahead * 0.14 * swing;
    return col;
  }

  // A soft vignette that draws in a little while the light turns.
  vec3 finish(vec3 col, vec2 view) {
    float turning = uT < 1.0 ? sin(uT * PI) : 0.0;
    return col * (1.0 - (0.2 + 0.14 * turning) * pow(length(view - 0.5) * 1.35, 2.0));
  }

  void main() {
    vec2 p = (vUv - 0.5) * uCover + 0.5 + uShift;
    vec3 col = uT >= 1.0 ? plate(p, uToW) : silkTurn(p);
    gl_FragColor = vec4(finish(col, vUv), 1.0);
  }
`;

/** Frame sets needed to show any light between two weights. */
function setsBetween(a: number, b: number): OrbitSet[] {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const sets: OrbitSet[] = [];
  if (lo < 0.5) sets.push("day");
  if (hi > 0) sets.push("evening");
  return sets;
}

function frameTexture() {
  const t = new THREE.Texture();
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

const coarsePointer = () => window.matchMedia?.("(pointer: coarse)").matches;

type Turn = { count: number; direction: number };

export type OrbitViewProps = {
  light?: Light;
  /** Bumped by the arrow buttons: each new count turns eight frames. */
  turn?: Turn;
  /** Enlarge the render; eased down on narrow and short screens. */
  zoom?: number;
  keys?: boolean;
  onFirstMove?: () => void;
  label: string;
  className?: string;
};

export default function OrbitView({ light = "day", turn, zoom = 1, keys = false, onFirstMove, label, className = "" }: OrbitViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const [engine] = useState(orbitEngine);
  const [controller] = useState(() => new OrbitController(ORBIT.frames, engine.frame));
  const [ready, setReady] = useState(false);
  const progress = useSyncExternalStore(
    (fn) => {
      engine.progressListeners.add(fn);
      return () => void engine.progressListeners.delete(fn);
    },
    () => engine.progress,
    () => 0,
  );

  useEffect(() => controller.attach(box.current!, { keys }), [controller, keys]);
  useEffect(() => orbitOnScreen(engine), [engine]);
  useEffect(() => controller.setOnFirstMove(onFirstMove ?? null), [controller, onFirstMove]);

  // The arrow buttons turn by eight frames per press.
  const lastTurn = useRef(turn?.count ?? 0);
  useEffect(() => {
    if (!turn || turn.count === lastTurn.current) return;
    lastTurn.current = turn.count;
    controller.step(turn.direction * 8);
  }, [turn, controller]);

  const poster = ORBIT.posters[light === "day" ? "day" : "evening"];
  return (
    <div
      ref={box}
      data-own-gesture=""
      role="img"
      aria-label={label}
      className={`absolute inset-0 touch-pan-y select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- poster under the canvas until frames arrive */}
      <img
        src={poster}
        alt=""
        draggable="false"
        className={`pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
        style={{ transform: zoom !== 1 ? `scale(${zoom})` : undefined }}
      />
      <SilentFailure>
        <Canvas
          className="absolute! inset-0"
          frameloop="demand"
          flat
          linear
          dpr={[1, coarsePointer() ? 1.5 : 1.75]}
          gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        >
          <OrbitPlane engine={engine} controller={controller} light={light} zoom={zoom} onReady={() => setReady(true)} />
        </Canvas>
      </SilentFailure>
      {!ready && (
        <p
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 bottom-[18%] text-center text-[0.58rem] tracking-[0.3em] text-ivory/80 uppercase [text-shadow:0_1px_8px_rgba(0,0,0,.5)]"
        >
          Loading orbit <span className="num">{Math.round(progress * 100)}</span>%
        </p>
      )}
    </div>
  );
}

/** Without WebGL the poster simply stays. */
class SilentFailure extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Engine = ReturnType<typeof orbitEngine>;
type Live = { light: Light; zoom: number; onReady: () => void };

/** Everything the view changes from frame to frame, kept outside React. */
class ViewState {
  shown = -1;
  uploaded: Record<OrbitSet, number> = { day: -1, evening: -1 };
  textures: Record<OrbitSet, THREE.Texture> = { day: frameTexture(), evening: frameTexture() };
  light: number;
  transition: { p: number; seconds: number; to: number } | null = null;
  cover = new THREE.Vector2(1, 1);
  zoom: number;
  ready = false;
  live: Live;
  uniforms;
  material: THREE.ShaderMaterial;

  constructor(
    private engine: Engine,
    private controller: OrbitController,
    live: Live,
  ) {
    this.live = live;
    this.light = lightWeight(live.light);
    this.zoom = live.zoom;
    this.uniforms = {
      uDay: { value: this.textures.day },
      uEve: { value: this.textures.evening },
      uCover: { value: new THREE.Vector2(1, 1) },
      uShift: { value: new THREE.Vector2() },
      uT: { value: 1 },
      uFromW: { value: this.light },
      uToW: { value: this.light },
    };
    // Our own material, so the uniforms above are the ones the shader reads.
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    });
  }

  setLive(live: Live) {
    this.live = live;
  }

  /** Cover fit: the 16:9 render fills the view. */
  fit(width: number, height: number) {
    const view = width / Math.max(1, height);
    const render = 16 / 9;
    this.cover.set(view > render ? 1 : view / render, view > render ? render / view : 1);
  }

  /** Advance one frame; returns whether another frame is needed. */
  step(delta: number, width: number, height: number) {
    const dt = Math.min(delta, 0.05);
    const still = prefersReducedMotion();
    const cache = this.engine.cache;
    const controller = this.controller;
    const u = this.uniforms;
    const target = lightWeight(this.live.light);
    controller.update(dt);

    const changing = !this.transition && target !== this.light;
    const onScreen = this.transition ? setsBetween(this.transition.to, u.uFromW.value) : setsBetween(this.light, this.light);
    const wanted = changing ? [...new Set([...onScreen, ...setsBetween(this.light, target)])] : onScreen;

    // Decode frames around the one in view, ahead in the direction of travel.
    const frame = controller.frame;
    const ahead = Math.max(1, Math.floor(cache.capacity / wanted.length) - 3);
    for (let a = -2; a <= ahead; a++) {
      const f = wrap(frame + a * controller.direction, ORBIT.frames);
      for (const s of wanted) cache.ensure(s, f);
    }

    // Show the frame in view if decoded, else the nearest decoded one on the way to it.
    const isReady = (f: number) => onScreen.every((s) => cache.peek(s, f) !== undefined);
    let show = this.shown;
    if (this.shown < 0) {
      if (isReady(frame)) show = frame;
    } else {
      for (let d = ringDelta(this.shown, frame, ORBIT.frames); d !== 0; d -= Math.sign(d)) {
        const f = wrap(this.shown + d, ORBIT.frames);
        if (isReady(f)) {
          show = f;
          break;
        }
      }
    }
    if (show < 0) return true;

    for (const s of wanted) {
      if (this.uploaded[s] === show) continue;
      const bmp = cache.peek(s, show);
      if (!bmp) continue;
      this.textures[s].image = bmp;
      this.textures[s].needsUpdate = true;
      if (this.uploaded[s] >= 0) cache.unpin(s, this.uploaded[s]);
      cache.pin(s, show);
      this.uploaded[s] = show;
    }
    this.shown = show;
    if (!this.ready && onScreen.every((s) => this.uploaded[s] === show)) {
      this.ready = true;
      this.live.onReady();
    }

    // Begin a change of light once its frames are up.
    if (changing && setsBetween(this.light, target).every((s) => this.uploaded[s] === show)) {
      u.uFromW.value = this.light;
      u.uToW.value = target;
      if (still) this.light = target;
      else {
        this.transition = { p: 0, seconds: TUNING.lightSeconds[0] + TUNING.lightSeconds[1] * Math.abs(target - this.light), to: target };
        u.uT.value = 0;
      }
    }
    if (this.transition) {
      // Hurry if the visitor has already picked another light.
      const hurry = target !== this.transition.to ? 4 : 1;
      this.transition.p = Math.min(this.transition.p + (dt * hurry) / this.transition.seconds, 1);
      u.uT.value = this.transition.p;
      if (this.transition.p >= 1) {
        this.light = this.transition.to;
        this.transition = null;
      }
    }

    // Zoom eases down on narrow or short screens so the tower stays whole.
    const wide = Math.min(1, Math.max(0, (width / Math.max(1, height) - 0.75) / 0.65));
    const tall = Math.min(1, Math.max(0, (window.innerHeight - 380) / 260));
    const zoomTarget = 1 + (this.live.zoom - 1) * (0.35 + 0.65 * wide) * (0.2 + 0.8 * tall);
    this.zoom += (zoomTarget - this.zoom) * (still ? 1 : 1 - Math.exp(-dt * 8));
    u.uCover.value.copy(this.cover).divideScalar(this.zoom);

    const near = (a: number, b: number) => Math.abs(a - b) < 0.002;
    return (
      controller.moving ||
      !!this.transition ||
      changing ||
      show !== frame ||
      !near(this.zoom, zoomTarget) ||
      wanted.some((s) => this.uploaded[s] !== show)
    );
  }

  release() {
    for (const s of ["day", "evening"] as const) if (this.uploaded[s] >= 0) this.engine.cache.unpin(s, this.uploaded[s]);
    rememberFrame(this.engine, this.shown);
    this.textures.day.dispose();
    this.textures.evening.dispose();
    this.material.dispose();
  }
}

function OrbitPlane({ engine, controller, light, zoom, onReady }: { engine: Engine; controller: OrbitController } & Live) {
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const [view] = useState(() => new ViewState(engine, controller, { light, zoom, onReady }));

  useEffect(() => {
    view.setLive({ light, zoom, onReady });
    invalidate();
  });
  useEffect(() => engine.cache.onDecoded(invalidate), [engine, invalidate]);
  useEffect(() => controller.listen(invalidate), [controller, invalidate]);
  useEffect(() => {
    view.fit(size.width, size.height);
    invalidate();
  }, [size, view, invalidate]);
  useEffect(() => () => view.release(), [view]);

  useFrame((state, delta) => {
    if (view.step(delta, state.size.width, state.size.height)) invalidate();
  });

  return (
    <mesh frustumCulled={false} material={view.material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
