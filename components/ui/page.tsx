import { ViewTransition, type ReactNode } from "react";
import type { Tone } from "@/content/site";

/**
 * Wraps every page: sets its tone and cross-fades it in and out on
 * navigation. Immersive pages fill exactly one screen and never scroll.
 */
export function Page({
  tone,
  immersive = false,
  className = "",
  children,
}: {
  tone: Tone;
  immersive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <main
        id="main"
        data-tone={tone}
        className={`relative bg-tone-bg text-tone-fg ${
          immersive ? "h-dvh overflow-hidden overscroll-none" : "min-h-dvh"
        } ${className}`}
      >
        {children}
      </main>
    </ViewTransition>
  );
}

export function PageHeading({
  title,
  subtitle,
  className = "",
}: {
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <h1 className="display text-[clamp(2.3rem,5.6vw,5.25rem)]">{title}</h1>
      {subtitle ? (
        <p className="mt-4 max-w-[38ch] text-[clamp(0.95rem,1.1vw,1.1rem)] leading-relaxed text-tone-muted">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/** Required on marketing imagery. */
export function Credit({ className = "", children = "Representational image" }: { className?: string; children?: ReactNode }) {
  return <p className={`credit pointer-events-none ${className}`}>{children}</p>;
}
