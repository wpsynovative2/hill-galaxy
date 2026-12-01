import type { SceneName } from "@/lib/scene";
import podiumPlan from "@/assets/plans/podium-parking.webp";
import amenitiesPlan from "@/assets/plans/recreational-floor.webp";
import typicalPlan from "@/assets/plans/typical-floors.webp";
import gymnasium from "@/assets/amenities/gymnasium.webp";
import walkthroughPoster from "@/assets/film/walkthrough.webp";
import dronePoster from "@/assets/film/drone.webp";
import shortFilmPoster from "@/assets/film/short-film.webp";
import brochureCover from "@/assets/brochure/page-1.webp";
import { renders } from "./renders";

export const site = {
  name: "Hill Galaxy",
  fullName: "Hill Galaxy Phase II",
  label: "Hill Galaxy Phase II, Mira Road East",
  tagline: "Where the world revolves around you",
  locality: "Mira Road East",
  footerPlace: "Mira Road East · Thane",
  developer: "RR Builders",
  description:
    "Hill Galaxy Phase II by RR Builders: a 26-storey tower of 1 BHK and 2 BHK homes near J.P. North, Mira Road East. MahaRERA P51700080892.",
  disclaimer:
    "The images, layouts, and other details in this presentation are indicative and for representational purposes only. The developer reserves the right to make changes or improvements as required. Actual project features may differ from those depicted. This presentation does not constitute an offer or contract.",
  /** The agency credit in the bottom-left corner. */
  credit: "Synovative",
};

export type Tone = "dark" | "light";

export type RouteSub = {
  id: string;
  label: string;
  short: string;
  hint: string;
  path: string;
  preview: string;
  previewNote?: string;
};

export type SiteRoute = {
  id: string;
  path: string;
  label: string;
  hint: string;
  scene: SceneName;
  tone?: Tone;
  preview: string;
  previewNote?: string;
  /** Show the preview as a logo on a plain field rather than a photograph. */
  previewLogo?: boolean;
  /** Leave out of the numbered menu. */
  menu?: false;
  subs?: RouteSub[];
};

const IMPRESSION = "Architect’s impression";

export const layoutViews = [
  { id: "podium", label: "Podium Parking Layout", short: "Podium", hint: "Parking levels 1 and 2", preview: podiumPlan.src },
  { id: "amenities", label: "Amenities Floor Layout", short: "Amenities floor", hint: "Layout, level 3", preview: amenitiesPlan.src },
] as const;

export const filmViews = [
  { id: "walkthrough", label: "Walkthrough", short: "Walkthrough", hint: "A walk through Hill Galaxy", preview: walkthroughPoster.src },
  { id: "drone", label: "Drone View", short: "Drone", hint: "The site from the air", preview: dronePoster.src },
  { id: "short-film", label: "Short Film", short: "Short film", hint: "Hill Galaxy in a minute", preview: shortFilmPoster.src },
] as const;

export const routes: SiteRoute[] = [
  { id: "home", path: "/", label: "Home", hint: "Return to Hill Galaxy", scene: "home", preview: renders.eveningSignage.src.src, menu: false },
  {
    id: "about",
    path: "/about-us",
    label: "About Us",
    hint: "RR Builders, building homes in Mira Road",
    scene: "plum",
    preview: "/brand/rr-builders-logo.png",
    previewLogo: true,
  },
  {
    id: "vision",
    path: "/galaxy-life",
    label: "Galaxy Life",
    hint: "The vision",
    scene: "arrival",
    preview: renders.eveningGolden.src.src,
    previewNote: IMPRESSION,
  },
  {
    id: "tower",
    path: "/tower",
    label: "The Tower",
    hint: "Architecture in the round",
    scene: "tower",
    preview: renders.eveningWest.src.src,
    previewNote: IMPRESSION,
  },
  {
    id: "residences",
    path: "/residences",
    label: "Residences",
    hint: "Find your residence",
    scene: "residences",
    preview: renders.eveningAerial.src.src,
    previewNote: IMPRESSION,
  },
  {
    id: "layouts",
    path: "/layouts",
    label: "Layouts",
    hint: "Podium and amenities floor",
    scene: "brochure",
    tone: "light",
    preview: podiumPlan.src,
    subs: layoutViews.map((v) => ({ ...v, path: `/layouts?view=${v.id}` })),
  },
  {
    id: "floor-plans",
    path: "/floor-plans",
    label: "Floor Plans",
    hint: "Every home, floor by floor",
    scene: "cream",
    tone: "light",
    preview: typicalPlan.src,
  },
  {
    id: "specifications",
    path: "/specifications",
    label: "Specifications",
    hint: "Crafted in detail",
    scene: "plum",
    preview: renders.dayCorner.src.src,
    previewNote: IMPRESSION,
  },
  { id: "amenities", path: "/amenities", label: "Amenities", hint: "Life beyond home", scene: "amenities", preview: gymnasium.src },
  { id: "views", path: "/views", label: "Views", hint: "The city from above", scene: "views", preview: renders.dayEast.src.src },
  {
    id: "location",
    path: "/location",
    label: "Location",
    hint: "The city at your command",
    scene: "cream",
    tone: "light",
    preview: renders.dayFront.src.src,
  },
  {
    id: "gallery",
    path: "/gallery",
    label: "Gallery",
    hint: "Curated visions of Hill Galaxy",
    scene: "gallery",
    preview: renders.dayWest.src.src,
    previewNote: IMPRESSION,
  },
  {
    id: "films",
    path: "/films",
    label: "Films",
    hint: "Hill Galaxy on film",
    scene: "views",
    preview: walkthroughPoster.src,
    subs: filmViews.map((v) => ({ ...v, path: `/films?view=${v.id}` })),
  },
  {
    id: "e-brochure",
    path: "/e-brochure",
    label: "E Brochure",
    hint: "Hill Galaxy, page by page",
    scene: "brochure",
    tone: "light",
    preview: brochureCover.src,
  },
];

/** The numbered sections, in menu order. */
export const menuRoutes = routes.filter((r) => r.menu !== false);

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const menuIndex = (id: string) => menuRoutes.findIndex((r) => r.id === id);

/** The route a pathname belongs to; unknown paths fall back to home. */
export const routeForPath = (pathname: string) =>
  routes.find((r) => r.path !== "/" && (pathname === r.path || pathname.startsWith(r.path + "/"))) ?? routes[0];

/** Paths the site serves; anything else goes home. */
export const knownPath = (pathname: string) =>
  pathname === "/" || routes.some((r) => r.path !== "/" && (pathname === r.path || pathname.startsWith(r.path + "/")));
