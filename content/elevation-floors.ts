import elevation from "@/assets/renders/elevation-cutout.webp";
import { TOP_FLOOR } from "./project";

/*
 * Floors on the elevation render (assets/renders/elevation-cutout.webp,
 * 1371 x 2200), as outlines that follow the facade.
 *
 * The render's verticals are parallel, so along any vertical line of the
 * facade a storey is the same number of pixels on every floor, and that number
 * only depends on how far the wall is from the camera. Each entry in `facade`
 * is one wall, left to right, with the storey height measured at both of its
 * edges. Heights of the slabs follow from the horizon.
 */
export const elevationImage = { src: elevation, alt: "Elevation of Hill Galaxy Phase II, from the podium to the crown" };

type Point = [x: number, y: number];

const HORIZON = 1888.6;
/** The camera's height, in storeys (floor 1's slab would be 1). */
const EYE = 1.8;

/** x and storey height at the left edge, then at the right edge, of every wall. */
const facade: [number, number, number, number][] = [
  [399, 65.42, 480, 66.2], // left wing
  [480, 66.2, 496, 65.29], // its return
  [496, 65.29, 527.5, 65.6], // set back
  [527.5, 65.6, 552, 64.55], // recess
  [552, 64.55, 579, 64.77], // fins
  [579, 64.59, 637, 65.11], // balconies
  [637, 65.31, 697, 65.8], // fins and windows
  [697, 66.5, 762, 67.04], // balconies with the refuge boxes
  [762, 67.28, 837, 67.98], // screen and fins
  [837, 69.63, 949.7, 70.72], // signage wing
  [949.7, 70.17, 963, 68.8], // right side: balconies
  [963, 68.8, 970, 68.65],
  [970, 68.65, 982, 67.78],
  [982, 65.18, 993, 64.1], // balconies
  [993, 64.1, 1017, 64.1],
  [1017, 64.1, 1028, 63.4],
  [1028, 62.2, 1038, 61.5],
];

const slab = (storey: number, n: number) => HORIZON - storey * (n - EYE);

/** The line of floor n's slab across the facade. */
const slabLine = (n: number): Point[] =>
  facade.flatMap(([x0, s0, x1, s1]): Point[] => [
    [x0, slab(s0, n)],
    [x1, slab(s1, n)],
  ]);

/** Refuge floors carry a projecting box in front of the middle balconies. */
const isRefuge = (n: number) => n % 5 === 0 && n < TOP_FLOOR;
const BOX = { left: 697, right: 764, column: 7 };
const boxTop = (n: number): Point[] => [
  [BOX.left, 1592 - 66.69 * (n - 5)],
  [BOX.right, 1590.5 - 67.37 * (n - 5)],
];

/** Top edge of floor n: the slab above, with the refuge box standing over it. */
function ceiling(n: number): Point[] {
  const line = slabLine(n + 1);
  if (!isRefuge(n)) return line;
  const at = BOX.column * 2;
  const wall = facade[BOX.column + 1];
  // The box is a little wider than its balcony: it overlaps the screen beside it.
  const beside: Point = [BOX.right, slab(wall[1] + ((wall[3] - wall[1]) * (BOX.right - wall[0])) / (wall[2] - wall[0]), n + 1)];
  return [...line.slice(0, at), ...boxTop(n), beside, ...line.slice(at + 3)];
}

/** The terrace deck, which hides the foot of floor 4. */
const deck: Point[] = [
  [399, 1728],
  [979, 1713.3],
  [1038, 1731.5],
];

// The podium, traced on the render.
const amenitiesTop: Point[] = [
  [317, 1745],
  [700, 1737.3],
  [986.7, 1731],
  [1087, 1757],
];
const amenitiesFoot: Point[] = [
  [331, 1844],
  [512, 1844],
  [512, 1804.5],
  [669.3, 1803.5],
  [669.3, 1841.6],
  [977.8, 1840],
  [1075.6, 1847],
];
const parkingTop: Point[] = [
  [398, 1844],
  [512, 1844],
  [512, 1804.5],
  [669.3, 1803.5],
  [669.3, 1841.6],
  [977.8, 1840],
  [1024.9, 1843.5],
];
const secondFoot: Point[] = [
  [398, 1940.4],
  [491, 1940.7],
  [686, 1942.6],
  [890, 1943.8],
  [930, 1944],
  [948, 1942.2],
  [985.6, 1940.4],
  [1024.9, 1937.3],
];
const firstFoot: Point[] = [
  [398, 2037.3],
  [491, 2038.2],
  [672, 2039.5],
  [676, 2030.5],
  [748, 2030],
  [757, 2045.6],
  [834, 2046.2],
  [930, 2049],
  [948, 2044.4],
  [985.6, 2038.4],
  [1024.9, 2030],
];

function edges(n: number): [top: Point[], foot: Point[]] {
  if (n === 1) return [secondFoot, firstFoot];
  if (n === 2) return [parkingTop, secondFoot];
  if (n === 3) return [amenitiesTop, amenitiesFoot];
  return [ceiling(n), n === 4 ? deck : ceiling(n - 1)];
}

/** Each floor's outline on the elevation, as an SVG path in the image's pixels. */
export const elevationFloors: { n: number; path: string }[] = Array.from({ length: TOP_FLOOR }, (_, i) => {
  const [top, foot] = edges(i + 1);
  const points = [...top, ...[...foot].reverse()];
  return { n: i + 1, path: `M${points.map(([x, y]) => `${x},${y.toFixed(1)}`).join("L")}Z` };
});
