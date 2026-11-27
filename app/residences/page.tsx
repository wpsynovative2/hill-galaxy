import type { Metadata } from "next";
import { Page } from "@/components/ui/page";
import { FloorExplorer } from "@/components/residences/floor-explorer";

export const metadata: Metadata = {
  title: "Residences",
  description:
    "Floor plans for every level of Hill Galaxy Phase II, from podium parking and the amenities floor to the 26th, with room sizes for each home.",
};

export default function ResidencesPage() {
  return (
    <Page tone="light">
      <FloorExplorer />
    </Page>
  );
}
