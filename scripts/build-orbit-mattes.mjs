// Draws the tower's mask for every orbit frame, for the change of light on /tower.
//
//   node scripts/build-orbit-mattes.mjs [inputDir]
//
// Projects public/models/tower.glb through the render camera in
// scripts/orbit-camera.json, and takes out the trees standing in front of the
// podium (read from the "RENDER DAY" frames in inputDir, default ../Inputes).
//
// Writes public/orbit/matte/<NNN>.webp: white where the tower is.

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const RENDERS = path.join(path.resolve(process.argv[2] ?? path.join(ROOT, "..", "Inputes")), "RENDER DAY");
const OUTPUT = path.join(ROOT, "public", "orbit", "matte");
const CAMERA = JSON.parse(readFileSync(path.join(import.meta.dirname, "orbit-camera.json"), "utf8"));

const WIDTH = 1280;
const HEIGHT = 720;
const SAMPLES = 2; // per pixel, each way
const DECK = 18.2; // metres: trees only ever reach the podium below this
const W = WIDTH * SAMPLES;
const H = HEIGHT * SAMPLES;

async function triangles() {
  globalThis.self ??= globalThis;
  const file = readFileSync(path.join(ROOT, "public", "models", "tower.glb"));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
  scene.updateMatrixWorld(true);
  const points = [];
  const index = [];
  const v = new Vector3();
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { position } = mesh.geometry.attributes;
    const base = points.length / 3;
    for (let i = 0; i < position.count; i++) points.push(...v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
    const order = mesh.geometry.index;
    for (let i = 0; i < (order?.count ?? position.count); i++) index.push(base + (order ? order.getX(i) : i));
  });
  return { points: Float64Array.from(points), index: Uint32Array.from(index) };
}

const rad = (d) => (d * Math.PI) / 180;

/** Pixel positions of every point, seen from one frame of the orbit. */
function project(points, frame) {
  const az = rad(CAMERA.azimuth[frame]);
  const look = az + rad(CAMERA.yaw);
  const pitch = rad(CAMERA.pitch);
  const eye = [CAMERA.centre[0] + CAMERA.radius * Math.sin(az), CAMERA.height, CAMERA.centre[1] + CAMERA.radius * Math.cos(az)];
  const [s, c] = [Math.sin(look), Math.cos(look)];
  const focal = (CAMERA.focal * W) / 1920;
  const out = new Float32Array((points.length / 3) * 2);
  for (let i = 0, o = 0; i < points.length; i += 3, o += 2) {
    const x = points[i] - eye[0];
    const y = points[i + 1] - eye[1];
    const z = points[i + 2] - eye[2];
    const ahead = -(x * s + z * c);
    const depth = ahead * Math.cos(pitch) + y * Math.sin(pitch);
    out[o] = W / 2 + (focal * (x * c - z * s)) / depth;
    out[o + 1] = H / 2 - (focal * (y * Math.cos(pitch) - ahead * Math.sin(pitch))) / depth;
  }
  return out;
}

/** Fill one triangle by half-planes, over its bounding box. */
function fill(mask, bit, ax, ay, bx, by, cx, cy) {
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
  const x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
  const y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (!area) return;
  const sign = Math.sign(area);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      if (
        ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) * sign >= 0 &&
        ((cx - bx) * (py - by) - (cy - by) * (px - bx)) * sign >= 0 &&
        ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) * sign >= 0
      )
        mask[y * W + x] |= bit;
    }
}

/** Trees in the day render: dark, and no warmer than they are green. */
async function foliage(frame) {
  const file = path.join(RENDERS, `NewLevelSequence.${String(frame).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`Missing ${file}`);
  const { data } = await sharp(file).removeAlpha().resize(WIDTH, HEIGHT).blur(2).raw().toBuffer({ resolveWithObject: true });
  const trees = Buffer.alloc(WIDTH * HEIGHT);
  for (let i = 0; i < trees.length; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    trees[i] = g >= r && g > b && r + g + b < 330 ? 255 : 0;
  }
  // Close the gaps between leaves, drop specks.
  const closed = await sharp(trees, { raw: { width: WIDTH, height: HEIGHT, channels: 1 } }).blur(4).threshold(110).blur(1).toColourspace("b-w").raw().toBuffer();
  return closed;
}

const { points, index } = await triangles();
mkdirSync(OUTPUT, { recursive: true });
let bytes = 0;
for (let frame = 0; frame < CAMERA.azimuth.length; frame++) {
  const at = project(points, frame);
  const mask = new Uint8Array(W * H);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 2, index[t + 1] * 2, index[t + 2] * 2];
    const low = Math.max(points[index[t] * 3 + 1], points[index[t + 1] * 3 + 1], points[index[t + 2] * 3 + 1]) < DECK;
    fill(mask, low ? 1 : 2, at[a], at[a + 1], at[b], at[b + 1], at[c], at[c + 1]);
  }
  const trees = await foliage(frame);
  const matte = Buffer.alloc(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      let hits = 0;
      let podium = 0;
      for (let k = 0; k < SAMPLES * SAMPLES; k++) {
        const m = mask[(y * SAMPLES + (k >> 1)) * W + x * SAMPLES + (k & 1)];
        if (m) hits++;
        if (m === 1) podium++;
      }
      const i = y * WIDTH + x;
      matte[i] = ((hits - (podium * trees[i]) / 255) * 255) / (SAMPLES * SAMPLES);
    }
  const info = await sharp(matte, { raw: { width: WIDTH, height: HEIGHT, channels: 1 } })
    .blur(0.6)
    .webp({ quality: 80, effort: 6 })
    .toFile(path.join(OUTPUT, `${String(frame).padStart(3, "0")}.webp`));
  bytes += info.size;
}
console.log(`${CAMERA.azimuth.length} mattes, ${(bytes / 1024).toFixed(0)} KB`);
