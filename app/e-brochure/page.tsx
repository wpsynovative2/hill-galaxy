import type { Metadata } from "next";
import { BrochureReader } from "@/components/brochure/brochure-reader";
import { Page } from "@/components/ui/page";
import { brochure } from "@/content/project";

export const metadata: Metadata = {
  title: "E-Brochure",
  description: "Read the Hill Galaxy Phase II brochure page by page, or download the PDF.",
};

export default function BrochurePage() {
  return (
    <Page tone="light">
      <div className="px-(--gutter) pb-8 pt-[calc(var(--header-h)+1.5rem)] lg:h-dvh">
        <BrochureReader pages={brochure.pages} title={brochure.title} pdf={brochure.pdf} pdfSize={brochure.pdfSize} />
      </div>
    </Page>
  );
}
