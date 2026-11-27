import type { Metadata } from "next";
import { GalleryViewer } from "@/components/gallery/gallery-viewer";
import { Page } from "@/components/ui/page";
import { gallery, galleryFilters } from "@/content/gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Hill Galaxy Phase II by day and evening, and the amenities floor.",
};

export default function GalleryPage() {
  return (
    <Page tone="dark" immersive>
      <GalleryViewer items={gallery} filters={galleryFilters} />
    </Page>
  );
}
