import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Chevron, DownloadIcon } from "@/components/ui/icons";
import { PageTitle } from "@/components/ui/page-title";
import { brochure } from "@/content/project";
import { pad2 } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const pages = brochure.pages;

/** The brochure a page at a time; each new page wipes in over the last like a turn. */
export function EBrochureScreen() {
  const [page, setPage] = useState(0);
  const [turn, setTurn] = useState<{ from: number; dir: number } | null>(null);
  const book = useRef<HTMLDivElement>(null);
  const last = pages.length - 1;

  const go = (d: number) => {
    const next = Math.max(0, Math.min(last, page + d));
    if (next === page) return;
    if (!prefersReducedMotion()) setTurn({ from: page, dir: d });
    setPage(next);
  };

  useLayoutEffect(() => {
    if (!turn) return;
    const forward = turn.dir > 0;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { duration: 0.8, ease: "power2.inOut" }, onComplete: () => setTurn(null) })
        .fromTo("[data-page-in]", { clipPath: forward ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", clearProps: "clipPath" }, 0)
        .fromTo("[data-edge]", { left: forward ? "100%" : "0%", autoAlpha: 1 }, { left: forward ? "0%" : "100%" }, 0)
        .to("[data-edge]", { autoAlpha: 0, duration: 0.25, ease: "power1.out" }, 0.62);
    }, book);
    return () => ctx.revert();
  }, [turn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.target as HTMLElement).closest?.("input, select")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const controls = (
    <>
      <div className="flex items-center gap-3">
        <button type="button" className="btn-icon" onClick={() => go(-1)} disabled={page === 0} aria-label="Previous page">
          <Chevron direction="left" />
        </button>
        <p className="min-w-[6.5rem] text-center text-[0.8rem] tracking-[0.12em] text-fg" aria-live="polite">
          <span className="visually-hidden">Page </span>
          <span className="num">{pad2(page + 1)}</span>
          <span className="text-muted">
            {" / "}
            <span className="num">{pad2(pages.length)}</span>
          </span>
        </p>
        <button type="button" className="btn-icon" onClick={() => go(1)} disabled={page === last} aria-label="Next page">
          <Chevron />
        </button>
      </div>
      <a href={brochure.pdf} download className="chip inline-flex items-center gap-2" aria-label={`Download the e-brochure (PDF, ${brochure.pdfSize})`}>
        <DownloadIcon className="size-3.5 fill-none stroke-current stroke-[1.6]" />
        Download PDF
      </a>
    </>
  );

  return (
    <section
      data-tone="light"
      className="page page-scroll grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] gap-6 split:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] split:grid-rows-[minmax(0,1fr)] split:gap-x-[5vw]"
    >
      <div className="flex flex-col gap-6 split:justify-center">
        <PageTitle id="e-brochure" title="E Brochure" subtitle="Hill Galaxy, page by page" />
        <div data-reveal="" className="hidden flex-col items-start gap-5 split:flex">
          {controls}
        </div>
      </div>
      <div ref={book} data-reveal="fade" className="relative min-h-0 [container-type:size]" aria-roledescription="carousel" aria-label="E-brochure">
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative" style={{ aspectRatio: `${pages[0].width} / ${pages[0].height}`, width: `min(100cqw, calc(100cqh * ${pages[0].width / pages[0].height}))` }}>
            {turn && (
              <Image src={pages[turn.from]} alt="" fill sizes="(min-width: 64rem) 45vw, 90vw" className="rounded-[2px] object-contain shadow-[0_30px_60px_-30px_color-mix(in_srgb,var(--color-navy-800)_60%,transparent)]" />
            )}
            <div data-page-in="" className="absolute inset-0">
              <Image
                key={page}
                src={pages[page]}
                alt={`${brochure.title}, page ${page + 1} of ${pages.length}`}
                fill
                sizes="(min-width: 64rem) 45vw, 90vw"
                loading={page === 0 ? "eager" : "lazy"}
                className="rounded-[2px] object-contain shadow-[0_30px_60px_-30px_color-mix(in_srgb,var(--color-navy-800)_60%,transparent)]"
              />
            </div>
            <span data-edge="" className="pointer-events-none invisible absolute inset-y-0 w-px bg-gold-300 shadow-[0_0_24px_6px_color-mix(in_srgb,var(--color-gold-300)_35%,transparent)]" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div data-reveal="" className="flex flex-wrap items-center justify-between gap-3 split:hidden">
        {controls}
      </div>
    </section>
  );
}
