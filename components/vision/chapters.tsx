"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { useMenu } from "@/components/shell/site-shell";
import { Credit } from "@/components/ui/page";
import type { Chapter } from "@/content/vision";
import { useStepper } from "@/lib/use-stepper";

const order = (i: number) => ({ "--i": i, "--delay": "120ms" }) as CSSProperties;

export function Chapters({ chapters, prevHref, nextHref }: { chapters: Chapter[]; prevHref: string; nextHref: string }) {
  const router = useRouter();
  const { open } = useMenu();
  const [index, setIndex] = useState(0);
  const chapter = chapters[index];

  useStepper({
    enabled: !open,
    onNext: () => (index < chapters.length - 1 ? setIndex(index + 1) : router.push(nextHref)),
    onPrev: () => (index > 0 ? setIndex(index - 1) : router.push(prevHref)),
  });

  return (
    <>
      {chapters.map((c, i) => (
        <div
          key={c.id}
          aria-hidden={i !== index}
          className={`absolute inset-0 transition-opacity duration-[1100ms] ease-silk ${i === index ? "opacity-100" : "opacity-0"}`}
        >
          {c.layout === "cutout" ? (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_68%_55%,var(--color-midnight-600),var(--color-midnight-900)_70%)]">
              <div className="absolute inset-y-[calc(var(--header-h)+0.5rem)] right-[6%] w-[min(42vw,30rem)] max-lg:inset-x-0 max-lg:top-[calc(var(--header-h)+0.5rem)] max-lg:bottom-[45%] max-lg:mx-auto max-lg:w-auto">
                <Image src={c.image.src} alt={c.image.alt} fill sizes="(min-width: 1024px) 42vw, 90vw" className="object-contain object-bottom drop-shadow-[0_30px_60px_rgba(0,0,0,.45)]" />
              </div>
            </div>
          ) : (
            <Image
              src={c.image.src}
              alt={c.image.alt}
              fill
              sizes="100vw"
              placeholder="blur"
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              className={`object-cover transition-transform duration-[2600ms] ease-silk ${i === index ? "scale-100" : "scale-[1.06]"}`}
            />
          )}
        </div>
      ))}

      <div className="absolute inset-0 bg-linear-to-t from-midnight-950/90 via-midnight-950/30 via-50% to-midnight-950/50 lg:bg-linear-to-r lg:from-midnight-950/85 lg:via-midnight-950/30 lg:via-45% lg:to-transparent" />
      <div className="absolute inset-y-0 right-0 hidden w-[30%] bg-linear-to-l from-midnight-950/70 to-transparent lg:block" />

      <section aria-live="polite" className="relative flex h-full items-end px-(--gutter) pb-[clamp(6rem,15vh,9rem)] lg:items-center lg:pb-0">
        <div key={chapter.id} className="max-w-[36rem]">
          <p className="rise text-[0.8rem] tracking-[0.08em] text-champagne-300" style={order(0)}>
            {index + 1} of {chapters.length}
          </p>
          <h1 className="rise mt-4 text-balance font-display text-[clamp(2rem,4.4vw,4.1rem)] leading-[1.05] text-ivory" style={order(1)}>
            {chapter.title}
          </h1>
          <p className="rise mt-5 max-w-[42ch] text-[clamp(1rem,1.15vw,1.15rem)] leading-relaxed text-ivory/85" style={order(2)}>
            {chapter.body}
          </p>
          {chapter.links ? (
            <div className="rise mt-8 flex flex-wrap gap-3" style={order(3)}>
              {chapter.links.map((link, i) => (
                <Link key={link.href} href={link.href} className={i === 0 ? "btn btn-solid" : "btn border-ivory/40!"}>
                  {link.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <nav
        aria-label="Chapters"
        className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-(--gutter) right-(--gutter) flex gap-1.5 lg:bottom-auto lg:left-auto lg:top-1/2 lg:w-44 lg:-translate-y-1/2 lg:flex-col lg:gap-0"
      >
        {chapters.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-current={i === index ? "step" : undefined}
            className="group flex flex-1 items-center gap-3 py-2 text-left text-[0.8rem] lg:flex-none"
          >
            <span
              className={`h-px flex-1 transition-[background-color,flex-basis] duration-500 lg:flex-none ${
                i === index ? "bg-champagne-300 lg:w-10" : "bg-ivory/30 group-hover:bg-ivory/60 lg:w-5"
              }`}
            />
            <span
              className={`hidden transition-colors duration-500 lg:inline ${
                i === index ? "text-ivory" : "text-ivory/55 group-hover:text-ivory/85"
              }`}
            >
              {c.label}
            </span>
            <span className="sr-only lg:hidden">{c.label}</span>
          </button>
        ))}
      </nav>

      <Credit className="absolute bottom-[max(3.25rem,calc(env(safe-area-inset-bottom)+2rem))] right-(--gutter) lg:bottom-5" />
    </>
  );
}
