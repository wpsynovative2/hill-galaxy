"use client";

import { useRouter } from "next/navigation";
import { useMenu } from "@/components/shell/site-shell";
import { useStepper } from "@/lib/use-stepper";

/** Scrolling, swiping or pressing ↓/↑ on this page moves to the next or previous page. */
export function StepToRoute({ next, prev }: { next?: string; prev?: string }) {
  const router = useRouter();
  const { open } = useMenu();
  useStepper({
    enabled: !open,
    onNext: () => {
      if (next) router.push(next);
    },
    onPrev: () => {
      if (prev) router.push(prev);
    },
  });
  return null;
}
