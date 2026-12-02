// Converts the Unreal Engine orbit renders into web-ready WebP files.
//
//   node scripts/process-renders.mjs [inputDir]
//
// inputDir defaults to ../Inputes and must contain "RENDER DAY" and
// "RENDER EVENING", each a full 360° orbit of NewLevelSequence.NNNN.png frames.
//
// Writes:
//   public/orbit/<set>/<width>/<NNN>.webp   frames for the tower viewer
//   assets/renders/<name>.webp              stills, imported by next/image

import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const INPUT = path.resolve(process.argv[2] ?? path.join(ROOT, "..", "Inputes"));

const SETS = { day: "RENDER DAY", evening: "RENDER EVENING" };

// Keep in sync with ORBIT in content/orbit.ts
const FRAME_SIZES = [
  { width: 1920, quality: 90 },
  { width: 1024, quality: 84 },
];

// Hand-picked angles from the orbit, used as page and gallery stills.
const STILLS = [
  ["evening-signage", "evening", 30],
  ["evening-golden", "evening", 24],
  ["evening-street", "evening", 6],
  ["evening-aerial", "evening", 60],
  ["evening-west", "evening", 75],
  ["day-front", "day", 0],
  ["day-corner", "day", 18],
  ["day-podium", "day", 45],
  ["day-east", "day", 60],
  ["day-west", "day", 75],
];

const pad = (n, len) => String(n).padStart(len, "0");

async function pool(items, size, worker) {
  let next = 0;
  const run = async () => {
    while (next < items.length) await worker(items[next++]);
  };
  await Promise.all(Array.from({ length: size }, run));
}

async function framesFor(folder) {
  const dir = path.join(INPUT, folder);
  const files = (await readdir(dir)).filter((f) => f.toLowerCase().endsWith(".png")).sort();
  if (files.length === 0) throw new Error(`No PNG frames found in ${dir}`);
  return files.map((f) => path.join(dir, f));
}

let written = 0;
let bytes = 0;

async function write(pipeline, out) {
  await mkdir(path.dirname(out), { recursive: true });
  const info = await pipeline.toFile(out);
  written += 1;
  bytes += info.size;
}

const counts = {};
for (const [set, folder] of Object.entries(SETS)) {
  const frames = await framesFor(folder);
  counts[set] = frames.length;
  const jobs = frames.flatMap((src, i) => FRAME_SIZES.map((size) => ({ src, i, ...size })));
  await pool(jobs, 6, ({ src, i, width, quality }) =>
    write(
      sharp(src).resize({ width }).webp({ quality, smartSubsample: true, effort: 5 }),
      path.join(ROOT, "public", "orbit", set, String(width), `${pad(i, 3)}.webp`),
    ),
  );
  console.log(`${set}: ${frames.length} frames × ${FRAME_SIZES.length} sizes`);

  for (const [name, , frame] of STILLS.filter(([, s]) => s === set)) {
    await write(
      sharp(frames[frame]).webp({ quality: 86, effort: 6 }),
      path.join(ROOT, "assets", "renders", `${name}.webp`),
    );
  }
}

if (counts.day !== counts.evening) {
  console.warn(`Warning: day has ${counts.day} frames but evening has ${counts.evening}.`);
}
console.log(`Wrote ${written} files, ${(bytes / 1024 / 1024).toFixed(1)} MB in total.`);
