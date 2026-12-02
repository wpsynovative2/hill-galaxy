// Builds the location map's 3D tower from the artist's GLB.
//
//   node scripts/build-tower-model.mjs [input.glb]
//
// input defaults to "../Inputes/ELEVATION 02.glb" (a 648 MB Unreal export,
// 17.5M triangles, half scale, leaning). This script:
//   - levels it and puts it in real metres, using the plot's own transform
//   - drops the room labels, the mannequin, the sky and window hardware
//   - simplifies the window frames, glass and railings; walls stay exact
//   - paints it in a handful of flat colours and writes public/models/tower.glb
//
// The result stands on y = 0, centred on the podium, with its front facing +z.

import { closeSync, mkdirSync, openSync, readSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const ROOT = path.resolve(import.meta.dirname, "..");
const INPUT = path.resolve(process.argv[2] ?? path.join(ROOT, "..", "Inputes", "ELEVATION 02.glb"));
const OUTPUT = path.join(ROOT, "public", "models", "tower.glb");

// Podium centre and ground level in the levelled model, in metres.
const ORIGIN = [-2.25, -0.5, -8.2];

// sRGB, matched to the day renders.
const PALETTE = {
  wall: "#e3c8a3",
  slab: "#d4b78f",
  column: "#a07c5c",
  trim: "#ebe3d5",
  glass: "#748794",
  metal: "#5a4d43",
  panel: "#c4c0b8",
  track: "#a3564c",
  deck: "#b5aea2",
};

const LABELS = /^(AREA_|BED|BED_ROOM|C_B|CAR_LIFT|CHAJJA|DUCT|ELE_DUCT|FIRE|FIRE_DUC|FITNESS_|INDOOR_G|KIDS_PLA|KITCHEN|LIFT|LIVING|MULTI_PU|REFUGE_A|RERA_ARE|STACK_PA|S_S|TERRACE_|TOILET|W_C)/;
const CLUTTER = /^(SKM_Quinn|Ultra_|SM_Stairs|Curtain)/;
const HARDWARE = /^(Lock|Gonds|Cage_in)$/;
// Bought-in meshes far denser than the map can show: [triangles to aim for, error allowed].
const DENSE = [
  [/^SM_Windowframe/, 48, 0.05],
  [/^SM_WindowSill/, 48, 0.05],
  [/^uploads_files_6782203/, 72, 0.08],
  [/^uploads_files_3158526/, 48, 0.05],
  [/^double_french/, 60, 0.05],
  [/^Balustrada/, 60, 0.05],
  [/^model/, 160, 0.05],
];

function colour(mesh, material) {
  if (/^Cube/.test(mesh) && material === "WHITE") return "column";
  if (/Miror|Glass/.test(material)) return "glass";
  if (/Metal_|Stainless/.test(material)) return "metal";
  if (/^(WHITE|outer_wall|Silicone|Cage_out|Frame_out|Material$)/.test(material)) return "trim";
  if (/RollingShutter|MI_sf4jce1b|BasicShape/.test(material)) return "panel";
  if (/running_track/.test(material)) return "track";
  if (/MI_skpuvro|MI_uenobapfw/.test(material)) return "deck";
  if (material === "WorldGridMaterial") return /Windowframe|WindowSill|uploads/.test(mesh) ? "glass" : "slab";
  return "wall";
}

// --- Read the GLB, accessor by accessor -------------------------------------
const fd = openSync(INPUT, "r");
const bytes = (offset, length) => {
  const b = new Uint8Array(length);
  readSync(fd, b, 0, length, offset);
  return b.buffer;
};
const jsonLength = new DataView(bytes(12, 4)).getUint32(0, true);
const gltf = JSON.parse(new TextDecoder().decode(bytes(20, jsonLength)));
const BIN = 20 + jsonLength + 8;
const ARRAYS = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function accessor(i) {
  const a = gltf.accessors[i];
  const view = gltf.bufferViews[a.bufferView];
  const Type = ARRAYS[a.componentType];
  const length = a.count * SIZE[a.type] * Type.BYTES_PER_ELEMENT;
  if (view.byteStride && view.byteStride * a.count !== length) throw new Error("Interleaved accessors are not supported");
  return new Type(bytes(BIN + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), length));
}

// --- Matrices, column-major --------------------------------------------------
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
function local({ matrix, translation: t = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1], scale: s = [1, 1, 1] }) {
  if (matrix) return matrix;
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
// Every piece shares the plot's rotation and scale; undoing them levels the tower.
const plot = gltf.nodes.find((n) => n.name?.startsWith("_MainPlot_mesh_"));
const R = local({ rotation: plot.rotation });
const k = 1 / plot.scale[0];
const LEVEL = [R[0] * k, R[4] * k, R[8] * k, 0, R[1] * k, R[5] * k, R[9] * k, 0, R[2] * k, R[6] * k, R[10] * k, 0, ...ORIGIN.map((v) => -v), 1];

// --- Simplify each mesh once, then place every copy --------------------------
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const baseName = (s) => s.split(".")[0].replace(/[._]?\d+$/, "").replace(/\d+$/, "");
const simplified = new Map();

function geometry(mesh, primitive, key) {
  if (simplified.has(key)) return simplified.get(key);
  let position = accessor(primitive.attributes.POSITION);
  let index = primitive.indices === undefined ? Uint32Array.from({ length: position.length / 3 }, (_, i) => i) : Uint32Array.from(accessor(primitive.indices));
  const rule = DENSE.find(([name]) => name.test(mesh.name));
  if (rule && index.length / 3 > rule[1]) {
    // Weld by position first, so it can collapse across normal and UV seams.
    const seen = new Map();
    const welded = [];
    const remap = new Uint32Array(position.length / 3);
    for (let i = 0; i < remap.length; i++) {
      const p = position.subarray(i * 3, i * 3 + 3);
      const id = `${p[0].toFixed(4)},${p[1].toFixed(4)},${p[2].toFixed(4)}`;
      if (!seen.has(id)) {
        seen.set(id, welded.length / 3);
        welded.push(...p);
      }
      remap[i] = seen.get(id);
    }
    position = new Float32Array(welded);
    index = index.map((i) => remap[i]);
    const [, triangles, error] = rule;
    index = MeshoptSimplifier.simplify(index, position, 3, triangles * 3, error, ["Prune"])[0];
    if (index.length > triangles * 6) index = MeshoptSimplifier.simplifySloppy(index, position, 3, null, triangles * 3, error * 2)[0];
  }
  simplified.set(key, { position, index });
  return simplified.get(key);
}

const soups = Object.fromEntries(Object.keys(PALETTE).map((name) => [name, []]));
function place(nodeIndex, parent) {
  const node = gltf.nodes[nodeIndex];
  const world = multiply(parent, local(node));
  const mesh = gltf.meshes[node.mesh];
  if (mesh && !LABELS.test(mesh.name) && !CLUTTER.test(mesh.name)) {
    const m = multiply(LEVEL, world);
    const mirrored = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0;
    mesh.primitives.forEach((primitive, n) => {
      const material = baseName(gltf.materials[primitive.material]?.name ?? "none");
      if (HARDWARE.test(material)) return;
      const soup = soups[colour(mesh.name, material)];
      const { position, index } = geometry(mesh, primitive, `${node.mesh}/${n}`);
      for (let t = 0; t < index.length; t += 3)
        for (const corner of mirrored ? [0, 2, 1] : [0, 1, 2]) {
          const [x, y, z] = position.subarray(index[t + corner] * 3, index[t + corner] * 3 + 3);
          soup.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
        }
    });
  }
  for (const child of node.children ?? []) place(child, world);
}
for (const root of gltf.scenes[0].nodes) place(root, IDENTITY);
closeSync(fd);

// --- Quantise, weld, compress and write --------------------------------------
const low = [Infinity, Infinity, Infinity];
const high = [-Infinity, -Infinity, -Infinity];
for (const soup of Object.values(soups))
  for (let i = 0; i < soup.length; i++) {
    low[i % 3] = Math.min(low[i % 3], soup[i]);
    high[i % 3] = Math.max(high[i % 3], soup[i]);
  }
const step = Math.max(...high.map((h, i) => h - low[i])) / 65535;
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

const out = {
  asset: { version: "2.0", generator: "build-tower-model.mjs" },
  extensionsUsed: ["KHR_mesh_quantization", "EXT_meshopt_compression"],
  extensionsRequired: ["KHR_mesh_quantization", "EXT_meshopt_compression"],
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: "tower", mesh: 0, translation: low, scale: [step, step, step] }],
  meshes: [{ name: "tower", primitives: [] }],
  materials: [],
  accessors: [],
  bufferViews: [],
  buffers: [{ byteLength: 0 }, { byteLength: 0, extensions: { EXT_meshopt_compression: { fallback: true } } }],
};
const chunks = [];
let offset = 0;
let rawOffset = 0;
function view(data, count, stride, mode, target) {
  const packed = MeshoptEncoder.encodeGltfBuffer(data, count, stride, mode);
  out.bufferViews.push({
    buffer: 1,
    byteOffset: rawOffset,
    byteLength: data.byteLength,
    ...(mode === "ATTRIBUTES" && { byteStride: stride }),
    target,
    extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: offset, byteLength: packed.byteLength, byteStride: stride, count, mode } },
  });
  const pad = (4 - (packed.byteLength % 4)) % 4;
  chunks.push(packed, new Uint8Array(pad));
  offset += packed.byteLength + pad;
  rawOffset += data.byteLength;
  return out.bufferViews.length - 1;
}

let total = 0;
for (const [name, soup] of Object.entries(soups)) {
  const ids = new Map();
  const verts = [];
  const faces = [];
  for (let t = 0; t < soup.length; t += 9) {
    const face = [0, 3, 6].map((c) => {
      const q = [0, 1, 2].map((i) => Math.round((soup[t + c + i] - low[i]) / step));
      const id = q.join();
      if (!ids.has(id)) {
        ids.set(id, verts.length / 4);
        verts.push(...q, 0);
      }
      return ids.get(id);
    });
    if (face[0] !== face[1] && face[1] !== face[2] && face[0] !== face[2]) faces.push(...face);
  }
  if (!faces.length) continue;
  const index = Uint32Array.from(faces);
  const [remap, count] = MeshoptEncoder.reorderMesh(index, true, true);
  const position = new Uint16Array(count * 4);
  for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) position.set(verts.slice(i * 4, i * 4 + 4), remap[i] * 4);
  const min = [65535, 65535, 65535];
  const max = [0, 0, 0];
  for (let i = 0; i < position.length; i++)
    if (i % 4 < 3) {
      min[i % 4] = Math.min(min[i % 4], position[i]);
      max[i % 4] = Math.max(max[i % 4], position[i]);
    }
  out.accessors.push(
    { bufferView: view(new Uint8Array(position.buffer), count, 8, "ATTRIBUTES", 34962), componentType: 5123, count, type: "VEC3", min, max },
    { bufferView: view(new Uint8Array(index.buffer), index.length, 4, "TRIANGLES", 34963), componentType: 5125, count: index.length, type: "SCALAR" },
  );
  out.materials.push({ name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [...linear(PALETTE[name]), 1], metallicFactor: 0, roughnessFactor: 1 } });
  out.meshes[0].primitives.push({ attributes: { POSITION: out.accessors.length - 2 }, indices: out.accessors.length - 1, material: out.materials.length - 1 });
  total += index.length / 3;
  console.log(name.padEnd(8), String(index.length / 3).padStart(8), "triangles");
}
out.buffers[0].byteLength = offset;
out.buffers[1].byteLength = rawOffset;

const json = Buffer.from(JSON.stringify(out));
const jsonChunk = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const bin = Buffer.concat(chunks);
const header = Buffer.alloc(20);
header.write("glTF", 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + jsonChunk.length + 8 + bin.length, 8);
header.writeUInt32LE(jsonChunk.length, 12);
header.write("JSON", 16);
const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(bin.length, 0);
binHeader.write("BIN\0", 4);
mkdirSync(path.dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, Buffer.concat([header, jsonChunk, binHeader, bin]));
console.log("total", total, "triangles;", (statSync(OUTPUT).size / 1e6).toFixed(2), "MB; size (m)", high.map((h, i) => (h - low[i]).toFixed(1)).join(" x "), "from", low.map((v) => v.toFixed(1)).join(", "));
