import { floorTypeFor, floorTypes, type PlanHome } from "./project";

/** Floors with homes, lowest first. */
export const residentialFloors = floorTypes.filter((t) => t.residential).flatMap((t) => t.floors).sort((a, b) => a - b);
export const firstHomeFloor = residentialFloors[0];

export const floorLabel = (n: number) => {
  const type = floorTypeFor(n);
  return type.residential ? `Floor ${n}` : `${type.label}`;
};

// --- Units ----------------------------------------------------------------

/** Feet-and-inches like 15'1" to feet. */
const feet = (s: string) => {
  const m = s.match(/(\d+)'(\d+)?/);
  return m ? Number(m[1]) + Number(m[2] ?? 0) / 12 : 0;
};
/** Sum of the room areas printed on the plan: an indicative figure, not a RERA carpet area. */
const roomArea = (h: PlanHome) =>
  Math.round(
    h.rooms.reduce((sum, r) => {
      const [a, b] = r.size.split("×").map(feet);
      return sum + a * b;
    }, 0),
  );

export type Feature = "corner" | "two-toilets";
export const featureLabels: Record<Feature, string> = { corner: "Corner home", "two-toilets": "Two toilets" };

export type Unit = {
  id: string;
  /** Unit number as on the door: floor and home. */
  unit: string;
  floor: number;
  home: string;
  configuration: "1 BHK" | "2 BHK";
  bedrooms: number;
  area: number;
  features: Feature[];
};

// Homes 1, 2, 4 and 5 sit at the corners of the typical floor (plan markers at x 20 and 80).
const corners = new Set(["1", "2", "4", "5"]);
const typical = floorTypes.find((t) => t.id === "typical")!;

/**
 * SAMPLE unit list, built from the typical floor plan: every typical floor,
 * six homes each. TODO(client): replace with the sales inventory (unit,
 * configuration, RERA carpet, availability), including the 4th and refuge floors.
 */
export const units: Unit[] = typical.floors.flatMap((floor) =>
  (typical.homes ?? []).map((h) => ({
    id: `${floor}-${h.id}`,
    unit: `${floor}${h.id.padStart(2, "0")}`,
    floor,
    home: h.id,
    configuration: "1 BHK" as const,
    bedrooms: h.rooms.filter((r) => r.name === "Bedroom").length,
    area: roomArea(h),
    features: [...(corners.has(h.id) ? (["corner"] as const) : []), "two-toilets" as const],
  })),
);

export const unitFloors = [...new Set(units.map((u) => u.floor))].sort((a, b) => a - b);
