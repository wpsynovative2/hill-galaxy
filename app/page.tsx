import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LogoMark } from "@/components/brand/logo-mark";
import { StepToRoute } from "@/components/shell/step-to-route";
import { Credit, Page } from "@/components/ui/page";
import { rera } from "@/content/project";
import { renders } from "@/content/renders";
import { logos, site } from "@/content/site";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

export default function Home() {
  const hero = renders.eveningSignage;

  return (
    <Page tone="dark" immersive>
      <StepToRoute next="/the-vision" />

      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={hero.src}
          alt={hero.alt}
          fill
          loading="eager"
          fetchPriority="high"
          quality={85}
          sizes="100vw"
          placeholder="blur"
          className="settle object-cover object-[50%_40%]"
        />
      </div>
      {/* Shade for the header, the lockup on the left and the footer line. */}
      <div className="absolute inset-0 bg-linear-to-b from-midnight-950/70 via-transparent via-30% to-transparent" />
      <div className="absolute inset-0 bg-linear-to-t from-midnight-950/90 via-midnight-950/25 via-45% to-transparent lg:bg-linear-to-r lg:from-midnight-950/85 lg:via-midnight-950/35 lg:via-38% lg:to-transparent lg:to-60%" />

      <div className="relative flex h-full flex-col justify-end px-(--gutter) pb-[clamp(5.5rem,14vh,9rem)] lg:justify-center lg:pb-0">
        <div className="max-w-[34rem]">
          <LogoMark
            logo={logos.hillGalaxy}
            className="rise w-[clamp(9.5rem,17vw,15rem)] text-ivory drop-shadow-[0_2px_18px_rgba(6,9,20,.5)]"
            style={order(0)}
          />
          <p
            className="rise mt-[clamp(1.2rem,3.2vh,2.2rem)] text-balance font-display text-[clamp(1.5rem,2.6vw,2.5rem)] leading-[1.15] italic text-ivory"
            style={order(1)}
          >
            {site.tagline}
          </p>
          <span aria-hidden="true" className="draw-x mt-6 block h-px w-16 origin-left bg-champagne-300/80" style={order(2)} />
          <p className="rise mt-6 max-w-[36ch] leading-relaxed text-ivory/85" style={order(3)}>
            A 26-storey tower of 1 BHK and 2 BHK homes by RR Builders, near J.P. North in Mira Road (E).
          </p>
          <div className="rise mt-[clamp(1.5rem,4vh,2.5rem)] flex flex-wrap gap-3" style={order(4)}>
            <Link href="/tower" className="btn btn-solid">
              Turn the tower
            </Link>
            <Link href="/the-vision" className="btn border-ivory/40!">
              Discover Hill Galaxy
            </Link>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-(--gutter) pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <a href={rera.url} target="_blank" rel="noreferrer" className="credit pointer-events-auto hover:text-ivory">
          MahaRERA {rera.number}
        </a>
        <div aria-hidden="true" className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 sm:flex">
          <span className="text-[0.62rem] tracking-[0.2em] text-ivory/70">SCROLL</span>
          <span className="block h-10 w-px bg-ivory/20">
            <span className="block h-full w-px animate-[cue_2.6s_var(--ease-glide)_infinite] bg-champagne-300" />
          </span>
        </div>
        <Credit />
      </div>
    </Page>
  );
}
