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
  shadow: "#25150c",
  mid: "#84643c",
  high: "#e7d0a3",
  opacity: 0,
  sheer: 0.3,
  pose: { x: 0, y: -0.9, rot: 0, scale: 1 },
  speed: 0.6,
});

export const scenes = {
  home: {
    top: "#10172d",
    bottom: "#050916",
    glow: "#2a3555",
    glowPos: [0.5, 0.52],
    glowStrength: 0.8,
    vignette: 0.55,
    shadow: "#25150c",
    mid: "#8a6a3f",
    high: "#e9d3a6",
    opacity: 0.92,
    sheer: 0.42,
    pose: { x: 0, y: -0.04, rot: -0.12, scale: 1 },
    speed: 0.8,
  },
  gilded: {
    top: "#cfb588",
    bottom: "#aa895c",
    glow: "#e7d3ad",
    glowPos: [0.78, 0.72],
    glowStrength: 0.5,
    vignette: 0.28,
    shadow: "#6b4f2f",
    mid: "#b69464",
    high: "#f6eddc",
    opacity: 0.95,
    sheer: 0.56,
    pose: { x: 0, y: -0.14, rot: -0.06, scale: 1.08 },
    speed: 0.7,
  },
  aboutGold: {
    top: "#d4bc91",
    bottom: "#bea176",
    glow: "#e9dec5",
    glowPos: [0.5, 0.8],
    glowStrength: 0.35,
    vignette: 0.16,
    shadow: "#907149",
    mid: "#c3a676",
    high: "#f2e9d6",
    opacity: 0.45,
    sheer: 0.5,
    pose: { x: 0.05, y: -0.68, rot: -0.05, scale: 1.05 },
    speed: 0.55,
  },
  arrival: {
    top: "#c4a87d",
    bottom: "#816240",
    glow: "#e9ddc5",
    glowPos: [0.5, 0.12],
    glowStrength: 0.45,
    vignette: 0.32,
    shadow: "#533a23",
    mid: "#ad8b5e",
    high: "#f3ead5",
    opacity: 0.95,
    sheer: 0.5,
    pose: { x: 0.04, y: -0.6, rot: -0.08, scale: 1.12 },
    speed: 0.6,
  },
  cover: backdrop("#0d1325", "#040713", "#1b233d", [0.3, 0.7], 0.6, 0.6),
  heart: backdrop("#0b1121", "#040712", "#192139", [0.7, 0.5], 0.5, 0.6),
  homebuyers: backdrop("#232d4b", "#182037", "#2e3958", [0.25, 0.5], 0.35, 0.45),
  navy: backdrop("#273150", "#1a233b", "#364162", [0.72, 0.6], 0.45, 0.4),
  brochure: backdrop("#d8c296", "#a8875a", "#efe4cd", [0.5, 0.2], 0.55, 0.32),
  tower: backdrop("#0d1326", "#050712", "#222c49", [0.64, 0.42], 0.7, 0.55),
  residences: backdrop("#0f162c", "#050815", "#27314f", [0.62, 0.45], 0.6, 0.5),
  cream: backdrop("#f8f2e6", "#e9dfca", "#fdfaf4", [0.25, 0.8], 0.45, 0.14),
  amenities: backdrop("#10172c", "#050814", "#252f4d", [0.5, 0.5], 0.6, 0.55),
  views: backdrop("#080d1d", "#030510", "#171f39", [0.5, 0.5], 0.4, 0.6),
  gallery: backdrop("#0e1428", "#040713", "#202a47", [0.5, 0.45], 0.6, 0.55),
  menu: backdrop("#0e1428", "#040610", "#242e4c", [0.74, 0.5], 0.7, 0.6),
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
