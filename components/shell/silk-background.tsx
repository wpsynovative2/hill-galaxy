"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import { sceneState, scenes, type SceneName, type ScenePreset } from "@/lib/scene";

/*
 * The backdrop behind every page: a soft gradient with a glow and vignette,
 * and three ribbons of satin drifting across it. Colours and pose ease towards
 * the current page's mood (lib/scene.ts). Frames render on demand only while
 * something is moving.
 */

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CAMERA_Z = 12;
const CAMERA_FOV = 35;
const HALF_HEIGHT = CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
const RIBBON_LENGTH = 34;

/** The three ribbons, back to front. */
const RIBBONS = [
  { width: 5.6, amp: 1.35, freq: 0.52, twist: 0.9, twistFreq: 0.34, phase: 1.3, billow: 0.26, opacity: 0.42, sheer: 0.7, z: -2.6 },
  { width: 3.7, amp: 1.2, freq: 0.6, twist: 1.35, twistFreq: 0.5, phase: 0, billow: 0.17, opacity: 1, sheer: 1, z: 0 },
  { width: 0.95, amp: 1, freq: 0.68, twist: 2.1, twistFreq: 0.85, phase: 2.4, billow: 0.05, opacity: 0.8, sheer: 1.3, z: 1.3 },
];

const COLOUR_KEYS = ["top", "bottom", "glow", "shadow", "mid", "high"] as const;
const NUMBER_KEYS = ["glowStrength", "vignette", "opacity", "sheer", "speed"] as const;
const POSE_KEYS = ["x", "y", "rot", "scale"] as const;

type LiveScene = Record<(typeof COLOUR_KEYS)[number], THREE.Color> &
  Record<(typeof NUMBER_KEYS)[number], number> & { glowPos: THREE.Vector2; pose: ScenePreset["pose"] };

function toLive(p: ScenePreset): LiveScene {
  const live = { glowPos: new THREE.Vector2(...p.glowPos), pose: { ...p.pose } } as LiveScene;
  for (const k of COLOUR_KEYS) live[k] = new THREE.Color(p[k]);
  for (const k of NUMBER_KEYS) live[k] = p[k];
  return live;
}

// --- Shaders --------------------------------------------------------------

const DITHER = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
`;

/** Ribbon centre line and surface, shared by the vertex shader. */
const RIBBON_SURFACE = /* glsl */ `
  uniform float uTime, uLength, uWidth, uAmp, uFreq, uTwist, uTwistFreq, uPhase, uBillow;
  uniform vec3 uPointer;
  uniform float uPointerAmt;

  vec3 spine(float u) {
    float k = 6.2831853 * uFreq;
    float y = uAmp * sin(u * k + uTime * 0.33 + uPhase)
            + uAmp * 0.3 * sin(u * k * 2.1 - uTime * 0.26 + uPhase * 1.7);
    float z = uAmp * 0.65 * cos(u * k * 0.8 + uTime * 0.21 + uPhase);
    return vec3((u - 0.5) * uLength, y, z);
  }

  vec3 surface(float u, float v) {
    vec3 c = spine(u);
    vec3 along = normalize(spine(u + 0.001) - c);
    vec3 side = normalize(cross(along, vec3(0.0, 0.0, 1.0)));
    vec3 up = normalize(cross(side, along));
    float roll = uTwist * sin(u * 6.2831853 * uTwistFreq + uTime * 0.17 + uPhase) + 0.35;
    vec3 across = side * cos(roll) + up * sin(roll);
    float width = uWidth * (0.8 + 0.2 * sin(u * 8.0 + uTime * 0.19 + uPhase));
    vec3 p = c + across * (v - 0.5) * width;
    vec3 face = normalize(cross(along, across));
    p += face * uBillow * sin(v * 4.7 + u * 13.0 - uTime * 0.55 + uPhase) * (0.35 + 0.65 * v);
    float d = length(p.xy - uPointer.xy);
    p.z += uPointerAmt * 0.6 * exp(-d * d / 5.0);
    return p;
  }
`;

const RIBBON_VERTEX = /* glsl */ `
  ${RIBBON_SURFACE}
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vTangentV;
  varying vec3 vViewPos;
  varying float vEdge;

  void main() {
    vec3 p = surface(uv.x, uv.y);
    vec3 T = normalize(surface(uv.x + 0.0015, uv.y) - p);
    vec3 N = normalize(cross(T, normalize(surface(uv.x, uv.y + 0.01) - p)));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vViewPos = mv.xyz;
    vNormalV = normalize(normalMatrix * N);
    vTangentV = normalize(normalMatrix * T);
    vUv = uv;
    vEdge = abs(uv.y - 0.5) * 2.0;
    gl_Position = projectionMatrix * mv;
  }
`;

const RIBBON_FRAGMENT = /* glsl */ `
  uniform vec3 uShadow, uMid, uHigh, uLightDir;
  uniform float uOpacity, uSheer;
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vTangentV;
  varying vec3 vViewPos;
  varying float vEdge;

  void main() {
    vec3 V = normalize(-vViewPos);
    vec3 N = normalize(vNormalV);
    if (dot(N, V) < 0.0) N = -N;
    vec3 L = normalize(uLightDir);
    vec3 T = normalize(vTangentV);

    float ndl = dot(N, L);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float diffuse = smoothstep(-0.35, 1.0, ndl);
    float rim = pow(1.0 - ndv, 3.0);

    // Anisotropic sheen: streaks run along the fibres, as on satin.
    vec3 H = normalize(L + V);
    vec3 B = normalize(cross(N, T));
    float nh = max(dot(N, H), 0.0);
    float th = dot(T, H) / 0.55;
    float bh = dot(B, H) / 0.13;
    float sheen = exp(-2.0 * (th * th + bh * bh) / (1.0 + nh));

    vec3 col = mix(uShadow, uMid, pow(diffuse, 1.25));
    col = mix(col, uHigh, clamp(sheen * 0.62 + rim * 0.18, 0.0, 1.0));
    col += uMid * pow(max(-ndl, 0.0), 2.0) * 0.3;   // light through the cloth
    col *= gl_FrontFacing ? 1.0 : 0.76;              // the back face is darker

    float selvedge = smoothstep(0.86, 0.975, vEdge) * (1.0 - smoothstep(0.975, 1.0, vEdge));
    col += uHigh * selvedge * (0.12 + sheen * 0.2);

    float alpha = mix(uSheer, 1.0, rim) * uOpacity;
    alpha *= 1.0 - smoothstep(0.93, 1.0, vEdge);
    alpha *= smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
    gl_FragColor = vec4(min(col, vec3(1.0)), alpha);
    #include <colorspace_fragment>
  }
`;

const BACKDROP_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`;

const BACKDROP_FRAGMENT = /* glsl */ `
  uniform vec3 uTop, uBottom, uGlow;
  uniform vec2 uGlowPos;
  uniform float uGlowStrength, uVignette, uAspect;
  varying vec2 vUv;
  ${DITHER}
  void main() {
    vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, vUv.y));
    vec2 d = (vUv - uGlowPos) * vec2(uAspect, 1.0);
    col = mix(col, uGlow, uGlowStrength * exp(-dot(d, d) * 1.6));
    vec2 c = (vUv - 0.5) * vec2(min(uAspect, 2.2), 1.0);
    col *= 1.0 - uVignette * smoothstep(0.45, 1.25, length(c));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  }
`;

// --- Engine ---------------------------------------------------------------

type Pointer = { x: number; y: number; tx: number; ty: number; amount: number; target: number; world: THREE.Vector3 };

/**
 * All per-frame state lives here, outside React: the eased mood, the pointer,
 * the materials and the ribbon group. Components only mount meshes and call
 * `step` each frame.
 */
class SilkEngine {
  live = toLive(scenes.home);
  targets = Object.fromEntries(Object.entries(scenes).map(([k, v]) => [k, toLive(v)])) as Record<SceneName, LiveScene>;
  pointer: Pointer = { x: 0, y: 0, tx: 0, ty: 0, amount: 0, target: 0, world: new THREE.Vector3() };
  time = 6;
  group: THREE.Group | null = null;

  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private ndc = new THREE.Vector2();
  private lightDir = new THREE.Vector3();
  private localPointer = new THREE.Vector3();

  backdrop = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTop: { value: this.live.top },
      uBottom: { value: this.live.bottom },
      uGlow: { value: this.live.glow },
      uGlowPos: { value: this.live.glowPos },
      uGlowStrength: { value: 0 },
      uVignette: { value: 0 },
      uAspect: { value: 1 },
    },
  });

  ribbons = RIBBONS.map(
    (r) =>
      new THREE.ShaderMaterial({
        vertexShader: RIBBON_VERTEX,
        fragmentShader: RIBBON_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uLength: { value: RIBBON_LENGTH },
          uWidth: { value: r.width },
          uAmp: { value: r.amp },
          uFreq: { value: r.freq },
          uTwist: { value: r.twist },
          uTwistFreq: { value: r.twistFreq },
          uPhase: { value: r.phase },
          uBillow: { value: r.billow },
          uPointer: { value: new THREE.Vector3() },
          uPointerAmt: { value: 0 },
          uShadow: { value: this.live.shadow },
          uMid: { value: this.live.mid },
          uHigh: { value: this.live.high },
          uLightDir: { value: this.lightDir },
          uOpacity: { value: 0 },
          uSheer: { value: 0.3 },
        },
      }),
  );

  attach(group: THREE.Group | null) {
    this.group = group;
  }

  pointerMove(e: PointerEvent, canvas: HTMLCanvasElement) {
    if (e.pointerType !== "mouse" || reducedMotion()) return;
    const r = canvas.getBoundingClientRect();
    const p = this.pointer;
    p.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    p.ty = -((e.clientY - r.top) / r.height) * 2 + 1;
    p.target = Math.abs(p.tx) <= 1 && Math.abs(p.ty) <= 1 ? 1 : 0;
  }

  pointerLeave() {
    this.pointer.target = 0;
  }

  /** Advance one frame. */
  step(delta: number, width: number, height: number, camera: THREE.Camera) {
    const dt = Math.min(delta, 0.05);
    const still = reducedMotion();
    this.easeMood(dt, still);
    this.easePointer(dt, camera);
    const aspect = width / Math.max(height, 1);
    const u = this.backdrop.uniforms;
    u.uGlowStrength.value = this.live.glowStrength;
    u.uVignette.value = this.live.vignette;
    u.uAspect.value = aspect;
    this.moveRibbons(dt, still, aspect);
    // The camera leans a little towards the mouse.
    const k = 1 - Math.exp(-dt * 1.6);
    camera.position.x += (this.pointer.x * 0.18 - camera.position.x) * k;
    camera.position.y += (this.pointer.y * 0.12 - camera.position.y) * k;
    camera.lookAt(0, 0, 0);
  }

  /** Ease every value towards the page's mood; stay dirty until settled. */
  private easeMood(dt: number, still: boolean) {
    const live = this.live;
    const target = this.targets[sceneState.preset] ?? this.targets.home;
    const k = still ? 1 : 1 - Math.exp(-dt * 2.8);
    const kPose = still ? 1 : 1 - Math.exp(-dt * 2);
    for (const c of COLOUR_KEYS) live[c].lerp(target[c], k);
    for (const n of NUMBER_KEYS) live[n] += (target[n] - live[n]) * k;
    for (const p of POSE_KEYS) live.pose[p] += (target.pose[p] - live.pose[p]) * kPose;
    live.glowPos.lerp(target.glowPos, k);
    const moving =
      COLOUR_KEYS.some((c) => {
        const a = live[c];
        const b = target[c];
        return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) > 0.002;
      }) ||
      NUMBER_KEYS.some((n) => Math.abs(live[n] - target[n]) > 0.002) ||
      POSE_KEYS.some((p) => Math.abs(live.pose[p] - target.pose[p]) > 0.002);
    // Visible silk keeps drifting, so keep drawing.
    sceneState.dirty = moving || (live.opacity > 0.004 && !still);
  }

  /** The eased mouse, and where it meets the z = 0 plane. */
  private easePointer(dt: number, camera: THREE.Camera) {
    const p = this.pointer;
    const k = 1 - Math.exp(-dt * 2.6);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    p.amount += (p.target - p.amount) * (1 - Math.exp(-dt * 1.8));
    this.ndc.set(p.x, p.y);
    this.ray.setFromCamera(this.ndc, camera);
    this.ray.ray.intersectPlane(this.plane, p.world);
  }

  private moveRibbons(dt: number, still: boolean, aspect: number) {
    const g = this.group;
    if (!g) return;
    const live = this.live;
    if (!still) this.time += dt * live.speed;
    g.visible = live.opacity > 0.004;
    if (!g.visible) return;
    // Pose is in screen units: x across the width, y across the height.
    const halfWidth = HALF_HEIGHT * aspect;
    const { x, y, rot, scale } = live.pose;
    const fit = THREE.MathUtils.clamp(aspect / 1.25, 0.62, 1);
    g.position.set(x * halfWidth, y * HALF_HEIGHT, 0);
    g.rotation.z = rot;
    g.scale.set(scale * fit * Math.max(1, aspect / 1.78), scale * fit, scale * fit);
    g.updateMatrixWorld();
    const p = this.pointer;
    this.lightDir.set(-0.62 + p.x * 0.5, 0.7 + p.y * 0.3, 0.32).normalize();
    this.localPointer.copy(p.world);
    g.worldToLocal(this.localPointer);
    this.ribbons.forEach((m, i) => {
      const u = m.uniforms;
      u.uTime.value = this.time;
      u.uPointer.value.copy(this.localPointer);
      u.uPointerAmt.value = p.amount;
      u.uOpacity.value = live.opacity * RIBBONS[i].opacity;
      u.uSheer.value = Math.min(1, live.sheer * RIBBONS[i].sheer);
    });
  }

  dispose() {
    this.backdrop.dispose();
    this.ribbons.forEach((m) => m.dispose());
  }
}

// --- Components -----------------------------------------------------------

export default function SilkBackground({ quality = "high" }: { quality?: "high" | "low" }) {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <WebGLFallback>
        <Canvas
          frameloop="demand"
          dpr={quality === "high" ? [1, 2] : [1, 1.5]}
          camera={{ position: [0, 0, CAMERA_Z], fov: CAMERA_FOV, near: 0.5, far: 60 }}
          gl={{ antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.NoToneMapping;
          }}
        >
          <FrameDriver />
          <Scene quality={quality} />
        </Canvas>
      </WebGLFallback>
    </div>
  );
}

/** Without WebGL, a still gradient in the same colours. */
class WebGLFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_80%_at_30%_20%,var(--color-navy-700),var(--color-navy-950)_75%)]" />
    ) : (
      this.props.children
    );
  }
}

/** Requests a frame whenever the scene says it is still moving. */
function FrameDriver() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    const markDirty = () => (sceneState.dirty = true);
    const tick = () => {
      if (!document.hidden && sceneState.dirty) invalidate();
      raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("resize", markDirty);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", markDirty);
    };
  }, [invalidate]);
  return null;
}

function Scene({ quality }: { quality: "high" | "low" }) {
  const [engine] = useState(() => new SilkEngine());
  const gl = useThree((s) => s.gl);
  const [segU, segV] = quality === "high" ? [640, 56] : [300, 28];
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, segU, segV), [segU, segV]);

  useLayoutEffect(() => {
    const move = (e: PointerEvent) => engine.pointerMove(e, gl.domElement);
    const leave = () => engine.pointerLeave();
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [engine, gl]);

  useFrame(({ size, camera }, delta) => engine.step(delta, size.width, size.height, camera));

  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => () => engine.dispose(), [engine]);

  return (
    <>
      <mesh material={engine.backdrop} renderOrder={-10} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <group ref={(g) => engine.attach(g)}>
        {RIBBONS.map((r, i) => (
          <mesh key={i} geometry={geometry} material={engine.ribbons[i]} position-z={r.z} renderOrder={i} frustumCulled={false} />
        ))}
      </group>
    </>
  );
}
