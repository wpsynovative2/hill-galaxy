import type { Metadata } from "next";
import { FilmPlayer } from "@/components/film/film-player";
import { Page } from "@/components/ui/page";
import { films } from "@/content/project";

export const metadata: Metadata = {
  title: "Film",
  description: "Watch the Hill Galaxy Phase II walkthrough, the drone view of the site and a short introduction.",
};

export default function FilmPage() {
  return (
    <Page tone="dark">
      <div className="px-(--gutter) pb-10 pt-[calc(var(--header-h)+1.5rem)] lg:h-dvh lg:pb-8">
        <FilmPlayer films={films} />
      </div>
    </Page>
  );
}
