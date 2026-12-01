import { amenities as all } from "./project";

export const amenitiesIntro = { title: "Amenities", line: "A whole floor of indulgences, set aside for residents" };

const byId = (id: string) => all.find((a) => a.id === id)!;

/** Amenities in groups; each group's slides advance on their own. */
export const amenityGroups = [
  { id: "fitness", label: "Fitness", tagline: "Train. Run. Recharge.", note: "Kept fit, close to home", items: [byId("gymnasium"), byId("jogging-track")] },
  { id: "play", label: "Play", tagline: "Play. Laugh. Repeat.", note: "Where the young ones gather", items: [byId("play-area"), byId("indoor-games")] },
  {
    id: "community",
    label: "Community",
    tagline: "Gather. Celebrate. Belong.",
    note: "Space for every occasion",
    items: [byId("multipurpose-hall"), byId("amenities-floor")],
  },
];

/** Every amenity in order, with its group, for the overall count. */
export const amenityList = amenityGroups.flatMap((g) => g.items.map((a) => ({ ...a, group: g.id })));
