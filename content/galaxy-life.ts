import type { SceneName } from "@/lib/scene";
import { renders } from "./renders";

/** The six chapters of the Galaxy Life page. Framed chapters sit inside a gilt frame. */
export const chapters: { id: string; label: string; scene: SceneName; framed?: boolean }[] = [
  { id: "phase", label: "Our second phase", scene: "arrival", framed: true },
  { id: "arrival", label: "Has arrived", scene: "arrival", framed: true },
  { id: "landmark", label: "A landmark", scene: "gilded" },
  { id: "homebuyers", label: "Revolves around you", scene: "homebuyers" },
  { id: "desired", label: "Want more", scene: "homebuyers" },
  { id: "together", label: "All together", scene: "heart" },
];

export const galaxyLife = {
  phase: {
    lead: "Presenting the",
    line: "Of Hill Galaxy, Mira Road East",
    label: "Presenting the second phase of Hill Galaxy, Mira Road East",
  },
  arrival: {
    lead: "Mira Road’s",
    line: "Has arrived",
    label: "Mira Road’s Galaxy life has arrived",
  },
  landmark: {
    line: "A landmark made for those who think ahead.",
  },
  homebuyers: {
    title: ["Where", "the world", "revolves", "around you."],
    lead: ["Galaxy life is not a place.", "It is a way of living."],
    body: "A way of living where every need has a place, every plan has room to grow, and every day stays close to what matters.",
  },
  desired: {
    title: ["“The Galaxy life”", "made for those", "who want more"],
    qualities: [
      { name: "Connected", line: "A short walk to the metro, two minutes to the Western Express Highway." },
      { name: "Spacious", line: "1 BHK and 2 BHK homes, with jodi options for families that grow." },
      { name: "Elevated", line: "Twenty-six storeys, with open views across Mira Road East." },
      { name: "Social", line: "A whole amenities floor that brings neighbours and families together." },
      { name: "Assured", line: "Registered with MahaRERA, built by RR Builders." },
      { name: "Balanced", line: "Room for ambition, and time for wellness, family and yourself." },
    ],
  },
  together: {
    line: "Brings it all together.",
    close: ["Because a home is more than where you live.", "It is how you choose to live."],
    image: { src: renders.eveningGolden.src.src, alt: renders.eveningGolden.alt },
  },
};
