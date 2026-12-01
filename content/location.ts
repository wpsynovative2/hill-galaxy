import points from "./map-points.json";
import { location } from "./project";

/*
 * The live map. Coordinates live in map-points.json; after changing any of
 * them, run `node scripts/fetch-routes.mjs` to redraw the routes along roads.
 * TODO(client): the site pin is indicative (Kashimira, near J.P. North); send
 * the exact Google Maps pin or plot coordinates.
 * Place positions and routes are from OpenStreetMap; distances are from the brochure.
 */
type LngLat = [number, number];
const pins: Record<string, { lngLat: number[] }> = points.places;
const pin = (id: string) => pins[id]?.lngLat as LngLat | undefined;

export const site = { lngLat: points.site as LngLat, name: "Hill Galaxy Phase II", address: location.address };

export const headline = ["The city at", "your command,", "connectivity at", "your convenience."];

export type MapPlace = { id: string; name: string; distance: string; group: string; lngLat?: LngLat };

export const placeGroups = [
  { id: "transit", label: "Metro & rail" },
  { id: "roads", label: "Roads" },
  { id: "everyday", label: "Nearby" },
];

export const places: MapPlace[] = [
  ...location.places.map((p) => ({ ...p, lngLat: pin(p.id) })),
  { id: "mira-road-station", name: "Mira Road railway station", distance: "≈ 3 km", group: "transit", lngLat: pin("mira-road-station") },
];
