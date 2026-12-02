
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as THREE from "three";
import { lightWeight, ORBIT, type Light, type OrbitLayer, type OrbitSet } from "@/content/orbit";
import { prefersReducedMotion } from "@/lib/gsap";
import { OrbitController, orbitEngine, orbitOnScreen, rememberFrame, ringDelta, TUNING, wrap } from "@/lib/orbit-engine";

/*
 * The tower in the round. A full-screen quad samples the current frame of
 * the day and evening renders; the shader grades between them (and on to a
 * night graded from the evening set). A change of light washes down the tower,
 * spreads over the ground from its foot and rises through the sky; the tower is
 * told from its surroundings by a matte per frame (scripts/build-orbit-mattes.mjs).
 */

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uEve;
  uniform sampler2D uMatte; // white where the tower is
  uniform vec2 uCover;   // share of the render across the view (cover fit and zoom)
  uniform vec2 uShift;   // offset of the render's centre, in render uv
  uniform vec2 uSize;    // render size, in pixels
  uniform float uFoot;   // render pixels per screen pixel
  uniform float uT;      // light change progress; 1 = settled
  uniform float uFromW;
  uniform float uToW;
  varying vec2 vUv;

  #define PI 3.14159265
  #define LIGHT_SECONDS ${TUNING.lightSeconds.toFixed(2)}

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  // Frames are uploaded top row first.
  vec2 tc(vec2 p) { return vec2(p.x, 1.0 - p.y); }

  // A frame at the screen's own resolution: bicubic (Catmull-Rom) when it is
  // enlarged, four samples a pixel when it is reduced, untouched at 1:1.
  vec3 read(sampler2D frame, vec2 q) {
    if (uFoot > 1.02) {
      vec2 d = uFoot / uSize;
      return 0.25 * (
        texture2D(frame, q + d * vec2(0.125, 0.375)).rgb + texture2D(frame, q + d * vec2(-0.375, 0.125)).rgb +
        texture2D(frame, q + d * vec2(-0.125, -0.375)).rgb + texture2D(frame, q + d * vec2(0.375, -0.125)).rgb);
    }
    if (uFoot > 0.98) return texture2D(frame, q).rgb;
    vec2 at = q * uSize;
    vec2 mid = floor(at - 0.5) + 0.5;
    vec2 f = at - mid;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
    vec2 w1 = 1.0 + f * f * (1.5 * f - 2.5);
    vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
    vec2 w3 = f * f * (0.5 * f - 0.5);
    vec2 w12 = w1 + w2;
    vec2 p0 = (mid - 1.0) / uSize;
    vec2 p12 = (mid + w2 / w12) / uSize;
    vec2 p3 = (mid + 2.0) / uSize;
    vec3 c =
      texture2D(frame, vec2(p0.x, p0.y)).rgb * w0.x * w0.y + texture2D(frame, vec2(p12.x, p0.y)).rgb * w12.x * w0.y + texture2D(frame, vec2(p3.x, p0.y)).rgb * w3.x * w0.y +
      texture2D(frame, vec2(p0.x, p12.y)).rgb * w0.x * w12.y + texture2D(frame, p12).rgb * w12.x * w12.y + texture2D(frame, vec2(p3.x, p12.y)).rgb * w3.x * w12.y +
      texture2D(frame, vec2(p0.x, p3.y)).rgb * w0.x * w3.y + texture2D(frame, vec2(p12.x, p3.y)).rgb * w12.x * w3.y + texture2D(frame, p3).rgb * w3.x * w3.y;
    return clamp(c, 0.0, 1.0);
  }

  // Night from the evening render: the sky goes to midnight navy, the scene
  // dims, warm-lit facades keep a glow as if floodlit.
  vec3 nightOf(vec3 eve, vec2 p) {
    float l = luma(eve);
    float sat = max(eve.r, max(eve.g, eve.b)) - min(eve.r, min(eve.g, eve.b));
    float skyish = smoothstep(0.48, 0.9, p.y) * smoothstep(0.3, 0.7, l) * (1.0 - smoothstep(0.08, 0.28, sat));
    vec3 c = eve * vec3(0.24, 0.26, 0.38);
    c = mix(c, mix(vec3(0.09, 0.11, 0.21), vec3(0.02, 0.03, 0.08), smoothstep(0.55, 1.0, p.y)), skyish * 0.9);
    float warm = clamp((eve.r - eve.b) * 2.2, 0.0, 1.0) * smoothstep(0.3, 0.75, l);
    c += eve * vec3(1.05, 0.70, 0.42) * warm * 0.5 * (1.0 - skyish);
    return c;
  }

  // The render at light w: 0 day, 0.5 evening, 1 night.
  vec3 plate(vec2 p, float w) {
    vec2 q = tc(p);
    if (w <= 0.0) return read(uDay, q);
    vec3 eve = read(uEve, q);
    if (w < 0.5) return mix(read(uDay, q), eve, smoothstep(0.0, 1.0, w * 2.0));
    return mix(eve, nightOf(eve, p), smoothstep(0.0, 1.0, (w - 0.5) * 2.0));
  }

  // Seconds into the change at which the new light reaches the ground or sky
  // at p: a ring spreading from the tower's foot, true to the ground plane,
  // then a dome rising from the horizon.
  float surroundings(vec2 p, vec2 view) {
    vec2 ray = (p - 0.5) * vec2(3.0193, 1.6984);           // render camera: 12 mm lens,
    float fall = 0.2797 - 0.9601 * ray.y;                  // 16 degrees down,
    float side = (view.x - 0.5) * 2.0;
    float bow = 0.13 * side * side;
    if (fall > 0.0) {
      vec2 at = vec2(ray.x * 72.64, (0.9601 + 0.2797 * ray.y) * 72.64 - 77.46 * fall); // 73 m up, 77 m out
      float far = length(at) / (length(at) + 60.0 * fall);
      return 0.55 + 0.68 * far + bow * far * far;
    }
    float top = 0.5 + 0.5 * uCover.y + uShift.y;
    float rise = clamp((p.y - 0.6715) / max(top - 0.6715, 0.05), 0.0, 1.0);
    return 1.23 + 0.5 * rise + bow * (1.0 - rise);
  }

  // The same for the tower: roof to foot.
  float facade(vec2 p) { return 0.1 + 0.62 * (0.86 - p.y) / 0.73; }

  // The render x seconds after the new light reached it: a warm sheen on the
  // edge, a dark fold just behind it.
  vec3 washed(vec2 p, float x, float tower) {
    float swing = min(abs(uToW - uFromW) * 2.0, 1.0);
    vec3 col = plate(p, mix(uFromW, uToW, smoothstep(-0.045, 0.045, x)));
    float sheen = exp(-pow(x / 0.042, 2.0));
    float fold = exp(-pow((x - 0.1) / 0.06, 2.0));
    col += vec3(0.94, 0.82, 0.63) * min(luma(col), 0.45) * sheen * mix(0.16, 0.33, tower) * swing;
    return col * (1.0 - fold * mix(0.18, 0.28, tower) * swing);
  }

  // The light change: down the tower, out over the ground, up the sky.
  vec3 lightTurn(vec2 p, vec2 view) {
    float t = uT * LIGHT_SECONDS;
    float tower = texture2D(uMatte, tc(p)).r;
    vec3 around = washed(p, t - surroundings(p, view), 0.0);
    return tower <= 0.0 ? around : mix(around, washed(p, t - facade(p), 1.0), tower);
  }

  // A soft vignette that draws in a little while the light turns.
  vec3 finish(vec3 col, vec2 view) {
    float turning = uT < 1.0 ? sin(uT * PI) : 0.0;
    return col * (1.0 - (0.2 + 0.14 * turning) * pow(length(view - 0.5) * 1.35, 2.0));
  }

  void main() {
    vec2 p = (vUv - 0.5) * uCover + 0.5 + uShift;
    vec3 col = uT >= 1.0 ? plate(p, uToW) : lightTurn(p, vUv);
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

/** The same, with the matte a change of light needs. */
const layersBetween = (a: number, b: number): OrbitLayer[] => (a === b ? setsBetween(a, b) : [...setsBetween(a, b), "matte"]);

function frameTexture() {
  const t = new THREE.Texture();
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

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
          dpr={[1, 2]}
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
  uploaded: Record<OrbitLayer, number> = { day: -1, evening: -1, matte: -1 };
  textures: Record<OrbitLayer, THREE.Texture> = { day: frameTexture(), evening: frameTexture(), matte: frameTexture() };
  light: number;
  transition: { p: number; to: number } | null = null;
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
      uMatte: { value: this.textures.matte },
      uCover: { value: new THREE.Vector2(1, 1) },
      uShift: { value: new THREE.Vector2() },
      uSize: { value: new THREE.Vector2(engine.cache.width, (engine.cache.width * 9) / 16) },
      uFoot: { value: 1 },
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
  step(delta: number, width: number, height: number, dpr: number) {
    const dt = Math.min(delta, 0.05);
    const still = prefersReducedMotion();
    const cache = this.engine.cache;
    const controller = this.controller;
    const u = this.uniforms;
    const target = lightWeight(this.live.light);
    controller.update(dt);

    const changing = !this.transition && target !== this.light;
    const onScreen = this.transition ? layersBetween(this.transition.to, u.uFromW.value) : layersBetween(this.light, this.light);
    const wanted = changing ? [...new Set([...onScreen, ...layersBetween(this.light, target)])] : onScreen;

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
    if (changing && layersBetween(this.light, target).every((s) => this.uploaded[s] === show)) {
      u.uFromW.value = this.light;
      u.uToW.value = target;
      if (still) this.light = target;
      else {
        this.transition = { p: 0, to: target };
        u.uT.value = 0;
      }
    }
    if (this.transition) {
      // Hurry if the visitor has already picked another light.
      const hurry = target !== this.transition.to ? 4 : 1;
      this.transition.p = Math.min(this.transition.p + (dt * hurry) / TUNING.lightSeconds, 1);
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
    u.uFoot.value = (u.uCover.value.x * u.uSize.value.x) / Math.max(1, width * dpr);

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
    for (const s of ["day", "evening", "matte"] as const) {
      if (this.uploaded[s] >= 0) this.engine.cache.unpin(s, this.uploaded[s]);
      this.textures[s].dispose();
    }
    rememberFrame(this.engine, this.shown);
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
    if (view.step(delta, state.size.width, state.size.height, state.viewport.dpr)) invalidate();
  });

  return (
    <mesh frustumCulled={false} material={view.material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
