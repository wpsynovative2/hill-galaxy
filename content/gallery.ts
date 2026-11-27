import type { StaticImageData } from "next/image";
import { amenities } from "./project";
import { renders } from "./renders";

export type GalleryCategory = "evening" | "day" | "amenities";

export type GalleryItem = {
  id: string;
  src: StaticImageData;
  alt: string;
  category: GalleryCategory;
};

export const galleryFilters: { id: GalleryCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "evening", label: "Evening" },
  { id: "day", label: "Day" },
  { id: "amenities", label: "Amenities" },
];

export const gallery: GalleryItem[] = [
  ...Object.entries(renders).map(([id, r]) => ({ id, src: r.src, alt: r.alt, category: r.time })),
  ...amenities.map((a) => ({ id: a.id, src: a.image, alt: a.name, category: "amenities" as const })),
];
