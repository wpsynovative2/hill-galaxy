import type { Metadata } from "next";
import Image from "next/image";
import { LogoMark } from "@/components/brand/logo-mark";
import { ArrowUpRight, Phone } from "@/components/ui/icons";
import { Credit, Page, PageHeading } from "@/components/ui/page";
import { developer, rera } from "@/content/project";
import { renders } from "@/content/renders";
import { formatPhone, logos } from "@/content/site";

export const metadata: Metadata = {
  title: "About Us",
  description: "Hill Galaxy Phase II is a project by RR Builders, with Skyler Real Estate Advisory as strategic partner.",
};

export default function AboutPage() {
  const image = renders.dayWest;

  return (
    <Page tone="dark">
      <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="relative px-(--gutter) pb-12 pt-[calc(var(--header-h)+1.5rem)] lg:flex lg:flex-col lg:justify-center lg:pb-10">
          <PageHeading
            title="About Us"
            subtitle="Hill Galaxy Phase II is a project by RR Builders, with Skyler Real Estate Advisory as strategic partner. The site office is at Hill Galaxy Phase I, near J.P. North."
          />

          <div className="mt-10 flex flex-wrap items-center gap-x-12 gap-y-6">
            <LogoMark logo={logos.rrBuilders} className="h-[clamp(2.2rem,3.2vw,3rem)]" />
            <LogoMark logo={logos.skyler} className="h-[clamp(2.2rem,3.2vw,3rem)]" />
          </div>

          <dl className="mt-10 grid max-w-2xl gap-x-10 gap-y-6 border-t border-tone-line pt-8 text-[0.92rem] sm:grid-cols-2">
            <div>
              <dt className="text-champagne-300">Head office</dt>
              <dd className="mt-1 leading-relaxed text-tone-muted">{developer.headOffice}</dd>
            </div>
            <div>
              <dt className="text-champagne-300">Site office</dt>
              <dd className="mt-1 leading-relaxed text-tone-muted">{developer.siteOffice}</dd>
            </div>
            <div>
              <dt className="text-champagne-300">Bookings and site visits</dt>
              <dd className="mt-1">
                <ul className="space-y-1">
                  {developer.phones.map((phone) => (
                    <li key={phone}>
                      <a href={`tel:+91${phone}`} className="inline-flex items-center gap-2 underline-offset-4 hover:underline">
                        <Phone className="text-champagne-300" />
                        {formatPhone(phone)}
                      </a>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="text-champagne-300">MahaRERA registration</dt>
              <dd className="mt-2 flex items-center gap-4">
                <Image src={rera.qr} alt="QR code linking to the MahaRERA registration" width={72} height={72} className="rounded-[2px] bg-white p-1" unoptimized />
                <a href={rera.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
                  {rera.number}
                  <ArrowUpRight />
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <figure className="relative min-h-[60vh] lg:min-h-0">
          <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1024px) 48vw, 100vw" placeholder="blur" className="object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-midnight-900/70 via-transparent to-midnight-900/50 lg:bg-linear-to-r lg:from-midnight-900 lg:via-midnight-900/10 lg:via-25% lg:to-transparent" />
          <Credit className="absolute bottom-5 right-(--gutter)" />
        </figure>
      </div>
    </Page>
  );
}
