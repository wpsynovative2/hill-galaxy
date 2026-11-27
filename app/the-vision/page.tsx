import type { Metadata } from "next";
import { Page } from "@/components/ui/page";
import { Chapters } from "@/components/vision/chapters";
import { chapters } from "@/content/vision";

export const metadata: Metadata = {
  title: "The Vision",
  description: "Hill Galaxy Phase II in six chapters: the tower, the homes, the amenities floor and the neighbourhood.",
};

export default function VisionPage() {
  return (
    <Page tone="dark" immersive>
      <Chapters chapters={chapters} prevHref="/" nextHref="/tower" />
    </Page>
  );
}
