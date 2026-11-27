import type { StaticImageData } from "next/image";
import { renders } from "./renders";
import { amenities } from "./project";

export const site = {
  name: "Hill Galaxy",
  fullName: "Hill Galaxy Phase II",
  tagline: "Where the world revolves around you",
  locality: "Mira Road (E)",
  description:
    "Hill Galaxy Phase II by RR Builders: a 26-storey tower of 1 BHK and 2 BHK homes near J.P. North, Mira Road (E). MahaRERA P51700080892.",
  disclaimer:
    "Plans, layouts, specifications, amenities, images and other details on this site are indicative and for representational purposes only. The developer may change any of them during construction, in line with applicable laws, rules and regulations. Nothing here constitutes an offer or a contract. All homes are governed by the terms of the agreement for sale between the allottee and the developer.",
};

/** Logos are stored as alpha masks and painted in the current text colour. */
export const logos = {
  hillGalaxy: { src: "/brand/hill-galaxy-logo.png", width: 945, height: 517, label: "Hill Galaxy Phase 2" },
  rrBuilders: { src: "/brand/rr-builders-logo.png", width: 1046, height: 238, label: "Project by RR Builders" },
  skyler: {
    src: "/brand/skyler-logo.png",
    width: 1008,
    height: 251,
    label: "Strategic partner: Skyler Real Estate Advisory",
  },
};

export type Tone = "dark" | "light";

export type SiteRoute = {
  id: string;
  path: string;
  label: string;
  hint: string;
  tone: Tone;
  preview: { src: StaticImageData; alt: string };
};

export const routes: SiteRoute[] = [
  {
    id: "home",
    path: "/",
    label: "Home",
    hint: "Return to the start",
    tone: "dark",
    preview: renders.eveningSignage,
  },
  {
    id: "vision",
    path: "/the-vision",
    label: "The Vision",
    hint: "Hill Galaxy Phase II in six chapters",
    tone: "dark",
    preview: renders.eveningGolden,
  },
  {
    id: "tower",
    path: "/tower",
    label: "The Tower",
    hint: "Turn it through 360°, by day or evening",
    tone: "dark",
    preview: renders.dayFront,
  },
  {
    id: "residences",
    path: "/residences",
    label: "Residences",
    hint: "Every floor plan, from the podium to the 26th",
    tone: "light",
    preview: renders.eveningStreet,
  },
  {
    id: "specifications",
    path: "/specifications",
    label: "Specifications",
    hint: "The building at a glance",
    tone: "dark",
    preview: renders.dayCorner,
  },
  {
    id: "amenities",
    path: "/amenities",
    label: "Amenities",
    hint: "A whole floor of life beyond home",
    tone: "dark",
    preview: { src: amenities[0].image, alt: amenities[0].name },
  },
  {
    id: "location",
    path: "/location",
    label: "Location",
    hint: "Near J.P. North, Mira Road (E)",
    tone: "light",
    preview: renders.eveningAerial,
  },
  {
    id: "gallery",
    path: "/gallery",
    label: "Gallery",
    hint: "The tower and its amenities",
    tone: "dark",
    preview: renders.eveningWest,
  },
  {
    id: "film",
    path: "/film",
    label: "Film",
    hint: "Walkthrough, drone view and short film",
    tone: "dark",
    preview: renders.dayEast,
  },
  {
    id: "e-brochure",
    path: "/e-brochure",
    label: "E-Brochure",
    hint: "Read it page by page, or download the PDF",
    tone: "light",
    preview: renders.eveningSignage,
  },
  {
    id: "about",
    path: "/about-us",
    label: "About Us",
    hint: "RR Builders and the people behind the project",
    tone: "dark",
    preview: renders.dayWest,
  },
];

/** Pages listed in the menu, in tour order. */
export const menuRoutes = routes.filter((r) => r.id !== "home");

export function routeById(id: string): SiteRoute {
  const route = routes.find((r) => r.id === id);
  if (!route) throw new Error(`Unknown route id "${id}"`);
  return route;
}

export function routeForPath(pathname: string): SiteRoute | undefined {
  return routes.find((r) => r.path === pathname);
}

/** 1-based position in the menu, or 0 for pages outside it. */
export function menuNumber(id: string): number {
  return menuRoutes.findIndex((r) => r.id === id) + 1;
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "9892970134" → "98929 70134" */
export const formatPhone = (n: string) => `${n.slice(0, 5)} ${n.slice(5)}`;
