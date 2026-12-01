import type { StaticImageData } from "next/image";
import podiumPlan from "@/assets/plans/podium-parking.webp";
import amenitiesPlan from "@/assets/plans/recreational-floor.webp";

export type LayoutItem = { id: number; name: string; x: number; y: number };
export type LayoutView = {
  id: "podium" | "amenities";
  label: string;
  subtitle: string;
  image: StaticImageData;
  alt: string;
  groups: { title: string; items: LayoutItem[] }[];
};

// Marker positions are percentages of each plan image, placed by eye.
export const layouts: LayoutView[] = [
  {
    id: "podium",
    label: "Podium Parking Layout",
    subtitle: "Parking levels 1 and 2, 2D plan",
    image: podiumPlan,
    alt: "Podium parking plan for the 1st and 2nd floors: parking bays around the lift core and two staircases",
    groups: [
      {
        title: "Podium · Levels 1 & 2",
        items: [
          { id: 1, name: "Car Parking, North", x: 22, y: 21 },
          { id: 2, name: "Car Parking, East", x: 74, y: 21 },
          { id: 3, name: "Car Parking, South", x: 24, y: 66 },
          { id: 4, name: "Drive-in Bays", x: 42, y: 79 },
          { id: 5, name: "Lift Lobby · 3 Lifts", x: 49, y: 32 },
          { id: 6, name: "Staircases", x: 66, y: 63 },
        ],
      },
    ],
  },
  {
    id: "amenities",
    label: "Amenities Floor Layout",
    subtitle: "Layout, level 3",
    image: amenitiesPlan,
    alt: "3rd floor plan: kids' play and indoor games area, fitness centre and multipurpose area inside a jogging track",
    groups: [
      {
        title: "Level 3",
        items: [
          { id: 1, name: "Kids’ Play & Indoor Games · 990 sq.ft", x: 21, y: 41 },
          { id: 2, name: "Fitness Centre · 990 sq.ft", x: 44, y: 63 },
          { id: 3, name: "Multipurpose Area · 1,590 sq.ft", x: 76, y: 39 },
        ],
      },
      {
        title: "All around",
        items: [
          { id: 4, name: "2 m Wide Jogging Track", x: 53, y: 10 },
          { id: 5, name: "Lifts & Staircases", x: 47, y: 33 },
        ],
      },
    ],
  },
];

export const layoutById = (id: string | null) => layouts.find((l) => l.id === id) ?? layouts[0];
