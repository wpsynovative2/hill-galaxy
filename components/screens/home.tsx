import { DeveloperLogo, HillGalaxyLogo } from "@/components/brand/logos";
import { ArrowLong } from "@/components/ui/icons";
import { site } from "@/content/site";
import { useExperience } from "@/lib/experience";

/** The title card: the wordmark draws itself on a satin plaque. Enter opens the menu. */
export function HomeScreen() {
  const { openMenu } = useExperience();
  return (
    <section className="page page-scroll flex flex-col items-center justify-center-safe pt-(--gutter) text-center" aria-label={site.label}>
      <span data-reveal="line-v" className="hairline-v absolute top-0 left-1/2 h-[12vh] short:hidden" aria-hidden="true" />
      <p data-reveal="" className="eyebrow text-gold-300">
        Presenting
      </p>
      <h1 tabIndex={-1} className="relative mt-[clamp(1.25rem,4vh,2.5rem)] w-[min(100%,clamp(min(100%,18rem),32vw,30rem),72vh)] outline-none short:mt-4">
        <span
          data-reveal="fade"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[1.25rem] border border-gold-300/70 bg-[linear-gradient(115deg,color-mix(in_srgb,var(--color-cream-50)_95%,transparent)_0%,color-mix(in_srgb,var(--color-gold-100)_93%,transparent)_38%,color-mix(in_srgb,var(--color-cream-50)_96%,transparent)_52%,color-mix(in_srgb,var(--color-gold-200)_92%,transparent)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,.8),inset_0_-12px_30px_-18px_color-mix(in_srgb,var(--color-gold-600)_35%,transparent),0_30px_60px_-32px_color-mix(in_srgb,var(--color-ink)_70%,transparent)] backdrop-blur-md"
        />
        <span className="relative block px-[clamp(1.5rem,4vw,3.5rem)] py-[clamp(1.1rem,3vw,2.4rem)] short:py-3">
          <HillGalaxyLogo colour drawable data-reveal="draw" className="block h-auto w-full" />
        </span>
        <span className="visually-hidden">{site.label}</span>
      </h1>
      <div className="mt-[clamp(1.5rem,5vh,3rem)] flex flex-col items-center short:mt-4">
        <p data-reveal="" className="max-w-[46ch] text-[clamp(0.68rem,0.9vw,0.9rem)] leading-[2] font-medium tracking-[0.26em] text-ivory/85 uppercase">
          {site.tagline}
        </p>
      </div>
      <div data-reveal="" className="relative mt-[clamp(1.5rem,5vh,3.5rem)] p-4 short:mt-3">
        <button type="button" onClick={openMenu} aria-label="Enter and explore Hill Galaxy" className="enter-lux group">
          <span>Enter</span>
          <ArrowLong className="h-2.5 w-9 fill-none stroke-current stroke-[1.1] transition-[translate] duration-700 ease-silk group-hover:translate-x-1.5" />
        </button>
        <p className="mt-4 text-[0.56rem] tracking-[0.4em] text-gold-300/60 uppercase">Explore the residences</p>
      </div>
      <span data-reveal="fade" className="absolute top-[clamp(1rem,4vh,2.5rem)] left-(--gutter)">
        <DeveloperLogo />
      </span>
    </section>
  );
}
