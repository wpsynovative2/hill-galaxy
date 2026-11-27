import type { Metadata } from "next";
import { AmenityViewer } from "@/components/amenities/amenity-viewer";
import { Page } from "@/components/ui/page";
import { amenities } from "@/content/project";

export const metadata: Metadata = {
  title: "Amenities",
  description:
    "A dedicated amenities floor at Hill Galaxy Phase II: gymnasium, multipurpose hall, indoor games, kids' play area and a jogging track.",
};

export default function AmenitiesPage() {
  return (
    <Page tone="dark" immersive>
      <AmenityViewer amenities={amenities} />
    </Page>
  );
}
