"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import { useMenu } from "@/components/shell/site-shell";
import { ChevronLeft, ChevronRight, Download } from "@/components/ui/icons";

export function BrochureReader({
  pages,
  title,
  pdf,
  pdfSize,
}: {
  pages: StaticImageData[];
  title: string;
  pdf: string;
  pdfSize: string;
}) {
  const { open } = useMenu();
  const [page, setPage] = useState(0);
  const go = (p: number) => setPage(Math.max(0, Math.min(pages.length - 1, p)));

  useEffect(() => {
    if (open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setPage((p) => Math.min(pages.length - 1, p + 1));
      if (e.key === "ArrowLeft") setPage((p) => Math.max(0, p - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pages.length]);

  return (
    <div className="flex flex-col gap-5 lg:h-full">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[clamp(2.2rem,4vw,3.6rem)]">E-Brochure</h1>
          <p className="mt-3 text-tone-muted">{title}, page by page.</p>
        </div>
        <a href={pdf} download className="btn btn-solid">
          <Download />
          Download PDF ({pdfSize})
        </a>
      </div>

      {/* Size containment: needs a definite height, so fixed on mobile and flex-filled on desktop. */}
      <div className="relative flex h-[62vw] items-center justify-center lg:h-auto lg:min-h-0 lg:flex-1 [container-type:size]">
        <div
          className="relative shadow-[0_30px_70px_-20px_rgba(11,16,34,.45)]"
          style={{
            width: `min(100cqw, calc(100cqh * ${pages[0].width / pages[0].height}))`,
            aspectRatio: `${pages[0].width} / ${pages[0].height}`,
          }}
        >
          {pages.map((src, i) =>
            Math.abs(i - page) <= 1 ? (
              <Image
                key={i}
                src={src}
                alt={i === page ? `Brochure page ${i + 1} of ${pages.length}` : ""}
                fill
                sizes="(min-width: 1024px) 80vw, 100vw"
                quality={85}
                placeholder="blur"
                className={`object-contain transition-opacity duration-500 ease-silk ${i === page ? "opacity-100" : "opacity-0"}`}
              />
            ) : null,
          )}
        </div>
      </div>

      <div className="flex items-center justify-center gap-4">
        <button type="button" className="icon-btn" onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous page">
          <ChevronLeft />
        </button>
        <ol className="no-scrollbar flex gap-2 overflow-x-auto py-1" data-scrollable aria-label="Pages">
          {pages.map((src, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Page ${i + 1}`}
                aria-current={i === page ? "page" : undefined}
                className={`relative block h-10 w-14 overflow-hidden rounded-[2px] transition-[opacity,box-shadow] duration-300 sm:h-12 sm:w-[4.25rem] ${
                  i === page ? "opacity-100 shadow-[0_0_0_1.5px_var(--color-midnight-900)]" : "opacity-50 hover:opacity-90"
                }`}
              >
                <Image src={src} alt="" fill sizes="68px" className="object-cover" />
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="icon-btn" onClick={() => go(page + 1)} disabled={page === pages.length - 1} aria-label="Next page">
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
