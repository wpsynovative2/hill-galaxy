import type { StaticImageData } from "next/image";

// Stills picked from the orbit renders in ../Inputes.
// Regenerate with `node scripts/process-renders.mjs`.
import eveningSignage from "@/assets/renders/evening-signage.webp";
import eveningGolden from "@/assets/renders/evening-golden.webp";
import eveningStreet from "@/assets/renders/evening-street.webp";
import eveningAerial from "@/assets/renders/evening-aerial.webp";
import eveningWest from "@/assets/renders/evening-west.webp";
import dayFront from "@/assets/renders/day-front.webp";
import dayCorner from "@/assets/renders/day-corner.webp";
import dayPodium from "@/assets/renders/day-podium.webp";
import dayEast from "@/assets/renders/day-east.webp";
import dayWest from "@/assets/renders/day-west.webp";

export type TimeOfDay = "day" | "evening";

export type Render = {
  src: StaticImageData;
  alt: string;
  time: TimeOfDay;
};

export const renders = {
  eveningSignage: {
    src: eveningSignage,
    alt: "Hill Galaxy at sunset, the facade lit gold with the project name running up the tower",
    time: "evening",
  },
  eveningGolden: {
    src: eveningGolden,
    alt: "The tower glowing in the late sun above the trees, the city spread out behind it",
    time: "evening",
  },
  eveningStreet: {
    src: eveningStreet,
    alt: "The tower at dusk seen across the treetops, the landscaped plot at its base",
    time: "evening",
  },
  eveningAerial: {
    src: eveningAerial,
    alt: "The tower at dusk between its neighbours, seen from above the grounds",
    time: "evening",
  },
  eveningWest: {
    src: eveningWest,
    alt: "Evening light across the tower and the low skyline beyond",
    time: "evening",
  },
  dayFront: {
    src: dayFront,
    alt: "Hill Galaxy in daylight, rising from its landscaped plot",
    time: "day",
  },
  dayCorner: {
    src: dayCorner,
    alt: "The corner of the tower in daylight, lawns and paths around the podium",
    time: "day",
  },
  dayPodium: {
    src: dayPodium,
    alt: "The podium and gardens at the foot of the tower in daylight",
    time: "day",
  },
  dayEast: {
    src: dayEast,
    alt: "The tower in daylight standing clear of the buildings around it",
    time: "day",
  },
  dayWest: {
    src: dayWest,
    alt: "The full height of the tower against a bright sky",
    time: "day",
  },
} satisfies Record<string, Render>;

export type RenderKey = keyof typeof renders;
