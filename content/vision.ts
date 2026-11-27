import type { StaticImageData } from "next/image";
import elevationCutout from "@/assets/renders/elevation-cutout.webp";
import { amenities } from "./project";
import { renders } from "./renders";

export type Chapter = {
  id: string;
  /** Short name in the chapter index. */
  label: string;
  title: string;
  body: string;
  image: { src: StaticImageData; alt: string };
  /** "cutout" shows a transparent render standing on the page instead of filling it. */
  layout?: "cover" | "cutout";
  links?: { label: string; href: string }[];
};

export const chapters: Chapter[] = [
  {
    id: "arrival",
    label: "Arrival",
    title: "Where the world revolves around you",
    body: "Hill Galaxy Phase II is a 26-storey tower by RR Builders, near J.P. North in Mira Road (E).",
    image: renders.eveningSignage,
  },
  {
    id: "tower",
    label: "The tower",
    title: "Twenty-six storeys",
    body: "A slim tower rising from a two-level parking podium, its warm facade turning gold as the sun goes down.",
    image: {
      src: elevationCutout,
      alt: "Elevation of Hill Galaxy Phase II: the full tower above its podium, the name running up the facade",
    },
    layout: "cutout",
  },
  {
    id: "homes",
    label: "Homes",
    title: "1 BHK and 2 BHK homes",
    body: "Spacious RERA carpet layouts, six homes to a typical floor, and 1 BHK + 1 BHK jodi options for families who need more room.",
    image: renders.dayCorner,
  },
  {
    id: "amenities",
    label: "Amenities",
    title: "A whole floor for living well",
    body: "The 3rd floor holds a gym, a multipurpose hall, indoor games and a kids' play area, ringed by a 2 m jogging track.",
    image: { src: amenities[0].image, alt: "The amenities floor: pool tables, arcade games and a lounge beside the play area" },
  },
  {
    id: "location",
    label: "Location",
    title: "Everything a few steps away",
    body: "The metro is five minutes on foot, the Western Express Highway two minutes by car, and Dahisar Check Naka about ten.",
    image: renders.eveningAerial,
  },
  {
    id: "home",
    label: "Your home",
    title: "Find your home here",
    body: "Turn the tower, then choose a floor to see its plan and the size of every room.",
    image: renders.eveningGolden,
    links: [
      { label: "Turn the tower", href: "/tower" },
      { label: "See the floor plans", href: "/residences" },
    ],
  },
];
