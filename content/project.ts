import type { StaticImageData } from "next/image";

// Source: Inputes/ (brochure PDF, DETAILS/, floor plans, films).
// Regenerate the images with `python scripts/process_inputs.py`.

import amenitiesFloor from "@/assets/amenities/amenities-floor.webp";
import multipurposeHall from "@/assets/amenities/multipurpose-hall.webp";
import indoorGames from "@/assets/amenities/indoor-games.webp";
import playArea from "@/assets/amenities/play-area.webp";
import joggingTrack from "@/assets/amenities/jogging-track.webp";
import gymnasium from "@/assets/amenities/gymnasium.webp";

import typicalFloorsPlan from "@/assets/plans/typical-floors.webp";
import refugeFloorsPlan from "@/assets/plans/refuge-floors.webp";
import fourthFloorPlan from "@/assets/plans/fourth-floor.webp";
import recreationalFloorPlan from "@/assets/plans/recreational-floor.webp";
import podiumParkingPlan from "@/assets/plans/podium-parking.webp";
import oneBhkIsometric from "@/assets/plans/one-bhk-isometric.webp";

import walkthroughPoster from "@/assets/film/walkthrough.webp";
import dronePoster from "@/assets/film/drone.webp";
import shortFilmPoster from "@/assets/film/short-film.webp";

import page1 from "@/assets/brochure/page-1.webp";
import page2 from "@/assets/brochure/page-2.webp";
import page3 from "@/assets/brochure/page-3.webp";
import page4 from "@/assets/brochure/page-4.webp";
import page5 from "@/assets/brochure/page-5.webp";
import page6 from "@/assets/brochure/page-6.webp";
import page7 from "@/assets/brochure/page-7.webp";
import page8 from "@/assets/brochure/page-8.webp";

// ---------------------------------------------------------------------------
// Developer, registration and contact
// ---------------------------------------------------------------------------

export const developer = {
  name: "RR Builders",
  partner: "Skyler Real Estate Advisory",
  headOffice: "503, Thawar Apt, above Canara Bank, Main Carter Road, Borivali (E), Mumbai 400066",
  siteOffice: "105, Hill Galaxy Phase I, near J.P. North, Mira Road (E), Thane 401107",
  phones: ["9892970134", "9867931373"],
};

export const rera = {
  number: "P51700080892",
  // Decoded from the QR code in DETAILS/rera bar code.png.
  url: "https://maharerait.mahaonline.gov.in/ProjectSummaryView/ProjectSummaryQRCodeView?id=Q2VydGlmaWNhdGVObz1QNTE3MDAwODA4OTImU2NhbnR5cGU9UmVnaXN0cmF0aW9uQ2VydGlmaWNhdGVRUlNjYW4=",
  qr: "/brand/maharera-qr.png",
};

// ---------------------------------------------------------------------------
// Building facts (brochure pages 2–3 and the floor plans)
// ---------------------------------------------------------------------------

export const facts: { term: string; detail: string }[] = [
  { term: "Height", detail: "26 storeys" },
  { term: "Homes", detail: "1 BHK and 2 BHK, with 1 BHK + 1 BHK jodi options" },
  { term: "Carpet areas", detail: "Spacious RERA carpet layouts" },
  { term: "Typical floor", detail: "Six homes around a central lobby" },
  { term: "Lifts", detail: "Three lifts and two staircases" },
  { term: "Parking", detail: "Podium parking on the 1st and 2nd floors" },
  { term: "Amenities", detail: "The whole 3rd floor, ringed by a jogging track" },
  { term: "Refuge areas", detail: "On the 5th, 10th, 15th, 20th and 25th floors" },
];

// ---------------------------------------------------------------------------
// Amenities (brochure pages 4–5, areas from the 3rd floor plan)
// ---------------------------------------------------------------------------

export type Amenity = {
  id: string;
  name: string;
  description: string;
  image: StaticImageData;
  location: string;
};

export const amenities: Amenity[] = [
  {
    id: "amenities-floor",
    name: "Dedicated amenities floor",
    description: "The whole 3rd floor is set aside for residents, with space to play, train and gather.",
    image: amenitiesFloor,
    location: "3rd floor",
  },
  {
    id: "multipurpose-hall",
    name: "Multipurpose hall",
    description: "1,590 sq.ft. for celebrations, meetings and society events.",
    image: multipurposeHall,
    location: "3rd floor",
  },
  {
    id: "gymnasium",
    name: "Gymnasium",
    description: "A 990 sq.ft. fitness centre with cardio machines and free weights.",
    image: gymnasium,
    location: "3rd floor",
  },
  {
    id: "indoor-games",
    name: "Indoor games",
    description: "Pool, table tennis, foosball and arcade games under one roof.",
    image: indoorGames,
    location: "3rd floor",
  },
  {
    id: "play-area",
    name: "Kids' play area",
    description: "Slides, a climbing frame and a ball pool, sharing 990 sq.ft. with the games area.",
    image: playArea,
    location: "3rd floor",
  },
  {
    id: "jogging-track",
    name: "Jogging track",
    description: "A 2 m wide track that runs around the edge of the amenities floor.",
    image: joggingTrack,
    location: "3rd floor",
  },
];

// ---------------------------------------------------------------------------
// Floors and plans
// ---------------------------------------------------------------------------

export type Room = { name: string; size: string };
export type PlanHome = {
  id: string;
  /** Marker position on the plan image, in percent. */
  x: number;
  y: number;
  rooms: Room[];
};

export type FloorType = {
  id: "typical" | "refuge" | "fourth" | "recreational" | "parking";
  label: string;
  /** Floors that share this plan. */
  floors: number[];
  floorsText: string;
  summary: string;
  plan: StaticImageData;
  planAlt: string;
  residential: boolean;
  homes?: PlanHome[];
};

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Room sizes as printed on the typical floor plan in the brochure (page 7).
const typicalHomes: PlanHome[] = [
  {
    id: "1",
    x: 20,
    y: 58,
    rooms: [
      { name: "Living", size: "15'1\" × 9'6\"" },
      { name: "Bedroom", size: "11'6\" × 9'6\"" },
      { name: "Kitchen", size: "8'0\" × 7'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
    ],
  },
  {
    id: "2",
    x: 20,
    y: 36,
    rooms: [
      { name: "Living", size: "15'1\" × 9'6\"" },
      { name: "Bedroom", size: "11'6\" × 9'6\"" },
      { name: "Kitchen", size: "8'0\" × 7'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
    ],
  },
  {
    id: "3",
    x: 65,
    y: 31,
    rooms: [
      { name: "Living", size: "9'6\" × 15'1\"" },
      { name: "Bedroom", size: "9'6\" × 10'4\"" },
      { name: "Kitchen", size: "7'0\" × 8'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
    ],
  },
  {
    id: "4",
    x: 80,
    y: 36,
    rooms: [
      { name: "Living", size: "15'1\" × 9'6\"" },
      { name: "Bedroom", size: "11'6\" × 9'6\"" },
      { name: "Kitchen", size: "8'0\" × 7'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
    ],
  },
  {
    id: "5",
    x: 80,
    y: 58,
    rooms: [
      { name: "Living", size: "15'0\" × 9'6\"" },
      { name: "Bedroom", size: "11'6\" × 9'6\"" },
      { name: "Kitchen", size: "8'0\" × 7'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
    ],
  },
  {
    id: "6",
    x: 57,
    y: 55,
    rooms: [
      { name: "Living", size: "9'6\" × 15'1\"" },
      { name: "Bedroom", size: "9'6\" × 11'0\"" },
      { name: "Kitchen", size: "7'0\" × 8'0\"" },
      { name: "Toilet", size: "7'0\" × 5'0\"" },
      { name: "Toilet", size: "7'0\" × 4'0\"" },
    ],
  },
];

export const floorTypes: FloorType[] = [
  {
    id: "typical",
    label: "Typical floor",
    floors: [...range(6, 9), ...range(11, 14), ...range(16, 19), ...range(21, 24), 26],
    floorsText: "6th–9th, 11th–14th, 16th–19th, 21st–24th and 26th floors",
    summary: "Six homes around a central lobby with three lifts. Select a home to see its room sizes.",
    plan: typicalFloorsPlan,
    planAlt: "Typical residential floor plan: six homes around a central passage, lifts and two staircases",
    residential: true,
    homes: typicalHomes,
  },
  {
    id: "refuge",
    label: "Refuge floor",
    floors: [5, 10, 15, 20, 25],
    floorsText: "5th, 10th, 15th, 20th and 25th floors",
    summary: "Homes laid out as on a typical floor, with a refuge area beside the lobby.",
    plan: refugeFloorsPlan,
    planAlt: "Refuge floor plan: homes around the central passage with a refuge area beside the lifts",
    residential: true,
  },
  {
    id: "fourth",
    label: "4th floor",
    floors: [4],
    floorsText: "4th floor",
    summary: "The first floor of homes, set above the podium with terraces around it.",
    plan: fourthFloorPlan,
    planAlt: "4th floor plan: homes around the central passage, with terraces on every side",
    residential: true,
  },
  {
    id: "recreational",
    label: "Recreational floor",
    floors: [3],
    floorsText: "3rd floor",
    summary:
      "A 990 sq.ft. fitness centre, a 1,590 sq.ft. multipurpose area and a 990 sq.ft. kids' play and indoor games area, ringed by a 2 m jogging track.",
    plan: recreationalFloorPlan,
    planAlt: "3rd floor plan: kids' play and indoor games area, fitness centre and multipurpose area inside a jogging track",
    residential: false,
  },
  {
    id: "parking",
    label: "Podium parking",
    floors: [1, 2],
    floorsText: "1st and 2nd floors",
    summary: "Two levels of podium parking, served by the same lifts as the homes.",
    plan: podiumParkingPlan,
    planAlt: "1st and 2nd floor plan: podium parking around the lift core and staircases",
    residential: false,
  },
];

export const TOP_FLOOR = 26;

export function floorTypeFor(floor: number): FloorType {
  const type = floorTypes.find((t) => t.floors.includes(floor));
  if (!type) throw new Error(`No plan for floor ${floor}`);
  return type;
}

export const isometric = {
  image: oneBhkIsometric,
  alt: "Cut-away 3D view of a furnished 1 BHK home: living and dining, bedroom, kitchen and two toilets",
};

export const configurations = "1 BHK and 2 BHK homes, with 1 BHK + 1 BHK jodi options";

// ---------------------------------------------------------------------------
// Location (brochure pages 3 and 8)
// ---------------------------------------------------------------------------

export type Place = { id: string; name: string; distance: string; group: string };

export const connectivityGroups = [
  { id: "transit", label: "Metro" },
  { id: "roads", label: "Roads" },
  { id: "everyday", label: "Everyday" },
];

export const location = {
  address: "Hill Galaxy Phase II, near J.P. North, Kashimira, Mira Road (E), Thane 401107",
  // Google Maps place next to the brochure's map pin. TODO(client): confirm, or send the exact Maps link.
  mapQuery: "Hill Galaxy Phase 2, Mira Road East, Mira Bhayandar, Maharashtra 401107",
  places: [
    { id: "metro", name: "Metro station", distance: "5 min walk", group: "transit" },
    { id: "metro-upcoming", name: "Upcoming metro station", distance: "Close by", group: "transit" },
    { id: "weh", name: "Western Express Highway", distance: "2 min drive", group: "roads" },
    { id: "highway", name: "National highway", distance: "Walking distance", group: "roads" },
    { id: "dahisar", name: "Dahisar Check Naka", distance: "10 min drive", group: "roads" },
    { id: "schools", name: "Schools and college", distance: "Close by", group: "everyday" },
    { id: "banks", name: "Major banks", distance: "Close by", group: "everyday" },
    { id: "market", name: "Daily market and shopping", distance: "Close by", group: "everyday" },
    { id: "gardens", name: "Two large gardens", distance: "Close by", group: "everyday" },
  ] satisfies Place[],
};

export const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(location.mapQuery)}&output=embed`;
export const mapLinkUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.mapQuery)}`;

// ---------------------------------------------------------------------------
// Films (re-encoded from Inputes/*.mp4)
// ---------------------------------------------------------------------------

export type Film = {
  id: string;
  title: string;
  description: string;
  duration: string;
  src: string;
  poster: StaticImageData;
  portrait?: boolean;
};

export const films: Film[] = [
  {
    id: "walkthrough",
    title: "Walkthrough",
    description: "A 3D walkthrough of Hill Galaxy Phase II.",
    duration: "5:17",
    src: "/film/walkthrough.mp4",
    poster: walkthroughPoster,
  },
  {
    id: "drone",
    title: "Drone view",
    description: "The site and the neighbourhood around it, from the air.",
    duration: "3:55",
    src: "/film/drone.mp4",
    poster: dronePoster,
  },
  {
    id: "short-film",
    title: "Short film",
    description: "A one-minute introduction to Hill Galaxy Phase II.",
    duration: "1:02",
    src: "/film/short-film.mp4",
    poster: shortFilmPoster,
    portrait: true,
  },
];

// ---------------------------------------------------------------------------
// E-brochure
// ---------------------------------------------------------------------------

export const brochure = {
  title: "Hill Galaxy Phase II e-brochure",
  pdf: "/brochure/hill-galaxy-phase-2-e-brochure.pdf",
  pdfSize: "20.7 MB",
  pages: [page1, page2, page3, page4, page5, page6, page7, page8],
};
