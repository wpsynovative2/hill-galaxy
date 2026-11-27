import type { Metadata } from "next";
import { Connectivity } from "@/components/location/connectivity";
import { ArrowUpRight, MapPin, Phone } from "@/components/ui/icons";
import { Page, PageHeading } from "@/components/ui/page";
import { connectivityGroups, developer, location, mapEmbedUrl, mapLinkUrl } from "@/content/project";
import { formatPhone } from "@/content/site";

export const metadata: Metadata = {
  title: "Location",
  description:
    "Hill Galaxy Phase II, near J.P. North, Mira Road (E): five minutes' walk to the metro, two minutes' drive to the Western Express Highway.",
};

export default function LocationPage() {
  return (
    <Page tone="light">
      <div className="grid grid-cols-1 gap-10 px-(--gutter) pb-10 pt-[calc(var(--header-h)+1.5rem)] lg:h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:pb-8">
        <div className="no-scrollbar flex flex-col lg:min-h-0 lg:overflow-y-auto" data-scrollable>
          <PageHeading title="Location" subtitle="In the heart of Mira Road (E): everything you need is a few steps away." />

          <p className="mt-8 flex max-w-[42ch] gap-3 leading-relaxed">
            <MapPin className="mt-1 shrink-0 text-tone-accent" />
            {location.address}
          </p>

          <div className="mt-8">
            <Connectivity groups={connectivityGroups} places={location.places} />
          </div>

          <div className="mt-8 grid gap-6 text-[0.9rem] sm:grid-cols-2">
            <div>
              <p className="text-tone-muted">Site office</p>
              <p className="mt-1 leading-relaxed">{developer.siteOffice}</p>
            </div>
            <div>
              <p className="text-tone-muted">Bookings and site visits</p>
              <ul className="mt-1 space-y-1">
                {developer.phones.map((phone) => (
                  <li key={phone}>
                    <a href={`tel:+91${phone}`} className="inline-flex items-center gap-2 underline-offset-4 hover:underline">
                      <Phone className="text-tone-accent" />
                      {formatPhone(phone)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <figure className="flex min-h-[26rem] flex-col gap-3 lg:min-h-0">
          <div className="relative flex-1 overflow-hidden rounded-sm border border-tone-line bg-parchment">
            <iframe
              title="Map showing Hill Galaxy Phase II, Mira Road (E)"
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 h-full w-full grayscale-[35%]"
            />
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-3 text-[0.8rem] text-tone-muted">
            Map location is indicative.
            <a href={mapLinkUrl} target="_blank" rel="noreferrer" className="btn min-h-10! px-4!">
              Open in Google Maps
              <ArrowUpRight />
            </a>
          </figcaption>
        </figure>
      </div>
    </Page>
  );
}
