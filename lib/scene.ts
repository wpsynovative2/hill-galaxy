/**
 * The silk background's moods. Each page names one; the background eases from
 * the current mood to the new one over a second or two. Colours are hex,
 * glow position is in screen UV (0..1 from bottom left).
 */
export type ScenePose = { x: number; y: number; rot: number; scale: number };
export type ScenePreset = {
  top: string;
  bottom: string;
  glow: string;
  glowPos: [number, number];
  glowStrength: number;
  vignette: number;
  /** Silk colours: in shade, mid-tone and the sheen. */
  shadow: string;
  mid: string;
  high: string;
  /** Silk visibility; 0 hides the ribbons and leaves the gradient. */
  opacity: number;
  sheer: number;
  pose: ScenePose;
  speed: number;
};

/** A gradient-only mood: the ribbons rest out of sight. */
const backdrop = (
  top: string,
  bottom: string,
  glow: string,
  glowPos: [number, number],
  glowStrength = 0.5,
  vignette = 0.5,
): ScenePreset => ({
  top,
  bottom,
  glow,
  glowPos,
  glowStrength,
  vignette,
  shadow: "#2a160e",
  mid: "#8e643a",
  high: "#f0d2a0",
  opacity: 0,
  sheer: 0.3,
  pose: { x: 0, y: -0.9, rot: 0, scale: 1 },
  speed: 0.6,
});

export const scenes = {
  home: {
    top: "#2c1b1f",
    bottom: "#120b0d",
    glow: "#5c3f3e",
    glowPos: [0.5, 0.52],
    glowStrength: 0.8,
    vignette: 0.55,
    shadow: "#2a160e",
    mid: "#946a3d",
    high: "#f2d5a3",
    opacity: 0.92,
    sheer: 0.42,
    pose: { x: 0, y: -0.04, rot: -0.12, scale: 1 },
    speed: 0.8,
  },
  gilded: {
    top: "#dab686",
    bottom: "#b5895a",
    glow: "#efd6ab",
    glowPos: [0.78, 0.72],
    glowStrength: 0.5,
    vignette: 0.28,
    shadow: "#74502f",
    mid: "#c29462",
    high: "#fdeccf",
    opacity: 0.95,
    sheer: 0.56,
    pose: { x: 0, y: -0.14, rot: -0.06, scale: 1.08 },
    speed: 0.7,
  },
  aboutGold: {
    top: "#dfbd8f",
    bottom: "#c9a274",
    glow: "#f2dcb4",
    glowPos: [0.5, 0.8],
    glowStrength: 0.35,
    vignette: 0.16,
    shadow: "#9a7148",
    mid: "#cfa673",
    high: "#f8e8c8",
    opacity: 0.45,
    sheer: 0.5,
    pose: { x: 0.05, y: -0.68, rot: -0.05, scale: 1.05 },
    speed: 0.55,
  },
  arrival: {
    top: "#cfa97b",
    bottom: "#8a6340",
    glow: "#f1dcb4",
    glowPos: [0.5, 0.12],
    glowStrength: 0.45,
    vignette: 0.32,
    shadow: "#5a3b24",
    mid: "#b88b5c",
    high: "#fbe8c6",
    opacity: 0.95,
    sheer: 0.5,
    pose: { x: 0.04, y: -0.6, rot: -0.08, scale: 1.12 },
    speed: 0.6,
  },
  cover: backdrop("#23161a", "#0f090a", "#3f2a2c", [0.3, 0.7], 0.6, 0.6),
  heart: backdrop("#1f1417", "#0e0809", "#3a272b", [0.7, 0.5], 0.5, 0.6),
  homebuyers: backdrop("#4f353b", "#382629", "#5f4449", [0.25, 0.5], 0.35, 0.45),
  plum: backdrop("#553a40", "#3c292e", "#6b4e54", [0.72, 0.6], 0.45, 0.4),
  brochure: backdrop("#e2c394", "#b38758", "#f6e3bd", [0.5, 0.2], 0.55, 0.32),
  tower: backdrop("#24171b", "#0e090a", "#4d3438", [0.64, 0.42], 0.7, 0.55),
  residences: backdrop("#2a1a1e", "#110a0c", "#553a3a", [0.62, 0.45], 0.6, 0.5),
  cream: backdrop("#f8f3de", "#ebe0bb", "#fffaf0", [0.25, 0.8], 0.45, 0.14),
  amenities: backdrop("#2b1b1f", "#100a0b", "#523838", [0.5, 0.5], 0.6, 0.55),
  views: backdrop("#1a1012", "#0b0607", "#3a2427", [0.5, 0.5], 0.4, 0.6),
  gallery: backdrop("#26181c", "#0f090a", "#4a3134", [0.5, 0.45], 0.6, 0.55),
  menu: backdrop("#26181c", "#0c0708", "#50363a", [0.74, 0.5], 0.7, 0.6),
} satisfies Record<string, ScenePreset>;

export type SceneName = keyof typeof scenes;

/** Shared, mutable state read by the background every frame. */
export const sceneState = {
  preset: "home" as SceneName,
  menuOpen: false,
  /** A page is on its way out. */
  leaving: false,
  /** Something changed; render the next frame. */
  dirty: true,
};

export function setScene(name: SceneName) {
  if (!scenes[name]) return;
  sceneState.preset = name;
  sceneState.dirty = true;
}
