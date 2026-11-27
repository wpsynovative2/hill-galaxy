import type { Metadata } from "next";
import { Page } from "@/components/ui/page";
import { OrbitViewer } from "@/components/tower/orbit-viewer";

export const metadata: Metadata = {
  title: "The Tower",
  description: "Turn Hill Galaxy Phase II through 360°, by day or evening.",
};

export default function TowerPage() {
  return (
    <Page tone="dark" immersive>
      <OrbitViewer />
      <div className="pointer-events-none absolute left-(--gutter) top-[calc(var(--header-h)+1.5rem)] max-w-sm">
        <h1 className="display text-[clamp(2.1rem,4.4vw,4.25rem)] text-ivory">The Tower</h1>
        <p className="mt-3 text-ivory/80 max-sm:hidden">26 storeys, in the round. Drag to turn it, or switch between day and evening.</p>
      </div>
    </Page>
  );
}
