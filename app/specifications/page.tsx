import type { Metadata } from "next";
import Image from "next/image";
import elevationCutout from "@/assets/renders/elevation-cutout.webp";
import { Credit, Page, PageHeading } from "@/components/ui/page";
import { facts } from "@/content/project";

export const metadata: Metadata = {
  title: "Specifications",
  description: "Hill Galaxy Phase II at a glance: 26 storeys, 1 BHK and 2 BHK homes, podium parking and a full amenities floor.",
};

export default function SpecificationsPage() {
  return (
    <Page tone="dark" className="overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_75%_at_78%_60%,var(--color-midnight-700),var(--color-midnight-900)_72%)]" />

      <div className="relative grid min-h-dvh grid-cols-1 gap-10 px-(--gutter) pb-12 pt-[calc(var(--header-h)+1.5rem)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:pb-8">
        <div className="max-w-2xl">
          <PageHeading title="Specifications" subtitle="The building at a glance, taken from the brochure and the floor plans." />

          <dl className="mt-10 border-t border-tone-line">
            {facts.map((fact, i) => (
              <div
                key={fact.term}
                className="rise grid grid-cols-[minmax(7.5rem,11rem)_1fr] gap-4 border-b border-tone-line py-[clamp(0.7rem,1.6vh,1.05rem)]"
                style={{ "--i": i, "--delay": "150ms" } as React.CSSProperties}
              >
                <dt className="text-[0.85rem] text-champagne-300">{fact.term}</dt>
                <dd className="text-[clamp(0.98rem,1.1vw,1.1rem)]">{fact.detail}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-6 max-w-[52ch] text-[0.85rem] leading-relaxed text-tone-muted">
            Room-by-room specifications for flooring, kitchens, bathrooms, doors, windows and electrical fittings will be added here.
          </p>
        </div>

        <figure className="relative mx-auto h-[min(80vh,46rem)] w-full max-w-md max-lg:h-[65vh]">
          <Image
            src={elevationCutout}
            alt="Elevation of Hill Galaxy Phase II: the full tower above its podium, the name running up the facade"
            fill
            loading="eager"
            sizes="(min-width: 1024px) 40vw, 90vw"
            className="object-contain object-bottom drop-shadow-[0_30px_60px_rgba(0,0,0,.45)]"
          />
          <Credit className="absolute -bottom-6 right-0" />
        </figure>
      </div>
    </Page>
  );
}
