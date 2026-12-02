import type { StaticImageData } from "next/image";
import unit1 from "@/assets/plans/units/unit-1.webp";
import unit2 from "@/assets/plans/units/unit-2.webp";
import unit3 from "@/assets/plans/units/unit-3.webp";
import unit4 from "@/assets/plans/units/unit-4.webp";
import unit5 from "@/assets/plans/units/unit-5.webp";
import unit6 from "@/assets/plans/units/unit-6.webp";
import shapes from "./unit-outlines.json";
import type { PlanHome } from "./project";

/*
 * Each home on the typical floor plan: its outline, traced on the plan image in
 * pixels, and its own plan, cut out along that outline (scripts/process_inputs.py).
 */
export const planSize = shapes.plan as [number, number];

const images: Record<string, StaticImageData> = { "1": unit1, "2": unit2, "3": unit3, "4": unit4, "5": unit5, "6": unit6 };

export type UnitPlan = {
  image: StaticImageData;
  /** Outline on the floor plan, as SVG points. */
  points: string;
  /** Where the cut-out sits on the floor plan: x, y, width and height. */
  box: [number, number, number, number];
  labels: { name: string; x: number; y: number }[];
};

export const unitPlans: Record<string, UnitPlan> = Object.fromEntries(
  Object.entries(shapes.homes).map(([id, { outline, labels }]) => {
    const xs = outline.map(([x]) => x);
    const ys = outline.map(([, y]) => y);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    return [
      id,
      {
        image: images[id],
        points: outline.map((p) => p.join(",")).join(" "),
        box: [left, top, Math.max(...xs) + 1 - left, Math.max(...ys) + 1 - top],
        labels: labels.map(([name, x, y]) => ({ name: String(name), x: Number(x), y: Number(y) })),
      },
    ];
  }),
);

/** The size of each room, placed under the name printed on the unit's plan. */
export function roomSizes(home: PlanHome) {
  const left = [...home.rooms];
  return (unitPlans[home.id]?.labels ?? []).flatMap(({ name, x, y }) => {
    const i = left.findIndex((r) => r.name === name);
    if (i < 0) return [];
    const [room] = left.splice(i, 1);
    return [{ x, y, size: room.size.replace(" × ", "×"), small: name === "Toilet" }];
  });
}
