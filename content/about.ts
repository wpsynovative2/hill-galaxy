import { developer, rera } from "./project";

/*
 * About Us: RR Builders. Figures are facts about Hill Galaxy we can stand
 * behind; RR Builders' own company figures, project list and photographs are
 * still to come. TODO(client): years in business, homes delivered, full
 * project list with localities, logos.
 */

type Image = { src: string; srcSet?: string; alt: string };

export const legacy = {
  title: "Building homes, building trust",
  figures: [
    { value: 2, label: "Phases at Hill Galaxy" },
    { value: 26, label: "Storeys in Phase II" },
    { value: 6, label: "Homes on a typical floor" },
    { value: 3, label: "Lifts in the tower" },
    { value: 5, label: "Refuge floors" },
    { value: 1, label: "Floor given to amenities" },
    { value: 2, label: "Offices, Borivali & Mira Road" },
    { text: "1 & 2", label: "BHK homes, with jodi options" },
  ] as { value?: number; decimals?: number; plus?: boolean; text?: string; label: string }[],
  certifications: [
    { name: rera.number, scope: "MahaRERA · Hill Galaxy Phase II" },
    { name: "P51700012160", scope: "MahaRERA · Hill Galaxy Phase I" },
  ],
  // PLACEHOLDER image: replace with RR Builders' own photograph.
  image: {
    src: "/placeholder/about/legacy-skyline-1600.webp",
    srcSet: "/placeholder/about/legacy-skyline-1600.webp 1600w, /placeholder/about/legacy-skyline-2880.webp 2880w",
    alt: "A city of residential towers among trees at sunset",
  } satisfies Image,
};

export type ProjectStatus = "completed" | "ongoing" | "soon";

export type Locality = {
  name: string;
  /** Pin position in the map's own coordinates. */
  pin: [number, number];
  side: "left" | "right" | "above" | "below";
  projects: [name: string, status?: ProjectStatus][];
  comingSoon?: number;
  note?: string;
};

export const projectsMap = {
  title: "Rooted in Mira Road & Borivali",
  // PLACEHOLDER map artwork (plain outline of Mumbai).
  map: { src: "/placeholder/about/mumbai-map.svg", box: [1150, 15, 710, 1050] as const },
  regions: [
    {
      id: "western",
      name: "Western Suburbs",
      localities: [
        { name: "Mira Road", pin: [1418, 145], side: "right", projects: [["Hill Galaxy Phase I"], ["Hill Galaxy Phase II", "ongoing"]] },
        { name: "Borivali", pin: [1305, 200], side: "right", projects: [], note: "Head office" },
      ] satisfies Locality[],
    },
  ],
};

export const landmarks = {
  title: "Hill Galaxy, Mira Road East",
  disclaimer: "All projects MahaRERA registered",
  projects: [
    { name: "Hill Galaxy Phase I", locality: "Kashimira, Mira Road East", status: "Completed" },
    { name: "Hill Galaxy Phase II", locality: "Kashimira, Mira Road East", status: "Under construction" },
  ],
  offices: [
    { name: "Head office", address: developer.headOffice },
    { name: "Site office", address: developer.siteOffice },
  ],
  // PLACEHOLDER image.
  image: {
    src: "/placeholder/about/landmarks-hands-1600.webp",
    srcSet: "/placeholder/about/landmarks-hands-1600.webp 1600w, /placeholder/about/landmarks-hands-2880.webp 2880w",
    alt: "Cupped hands holding a city skyline lit by the setting sun",
  } satisfies Image,
};
