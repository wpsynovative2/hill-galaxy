import gymnasium from "@/assets/amenities/gymnasium.webp";
import { renders } from "./renders";

/*
 * Specifications, from the brochure and the floor plans. TODO(client):
 * room-by-room finishes (flooring, kitchen, bathrooms, doors, windows,
 * electrical) once the specification sheet is shared.
 */
export const specifications = [
  {
    id: "tower",
    title: "The Tower",
    tagline: "Where the world revolves around you",
    image: renders.eveningGolden.src.src,
    alt: renders.eveningGolden.alt,
    items: [
      "A 26-storey tower in Mira Road East",
      "Two levels of podium parking, on the 1st and 2nd floors",
      "A full amenities floor on level 3",
      "Refuge areas on the 5th, 10th, 15th, 20th and 25th floors",
      "Three lifts and two staircases",
    ],
  },
  {
    id: "residences",
    title: "Residences",
    tagline: "Homes planned around the way you live",
    image: renders.dayCorner.src.src,
    alt: renders.dayCorner.alt,
    items: [
      "1 BHK and 2 BHK homes, with 1 BHK + 1 BHK jodi options",
      "Six homes around a central lobby on every typical floor",
      "Living, bedroom, kitchen and two toilets in every 1 BHK",
      "Chajjas shading the windows on every floor",
    ],
  },
  {
    id: "amenities",
    title: "Amenities",
    tagline: "A whole floor of life beyond home",
    image: gymnasium.src,
    alt: "The fitness centre on the amenities floor",
    items: [
      "Fitness centre, 990 sq.ft",
      "Multipurpose area, 1,590 sq.ft",
      "Kids’ play and indoor games area, 990 sq.ft",
      "A 2 m wide jogging track around the floor",
    ],
  },
  {
    id: "convenience",
    title: "Location & Convenience",
    tagline: "Close to everything that keeps life moving",
    image: renders.dayEast.src.src,
    alt: renders.dayEast.alt,
    items: [
      "A five-minute walk to the metro station",
      "Two minutes’ drive to the Western Express Highway",
      "Ten minutes to Dahisar Check Naka",
      "Schools, banks and daily markets close by",
      "MahaRERA registered: P51700080892",
    ],
  },
];
