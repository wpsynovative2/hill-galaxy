import Image from "next/image";
import Link from "next/link";
import { Page } from "@/components/ui/page";
import { renders } from "@/content/renders";

export default function NotFound() {
  return (
    <Page tone="dark" immersive>
      <Image src={renders.eveningWest.src} alt="" fill sizes="100vw" placeholder="blur" className="object-cover opacity-40" />
      <div className="relative flex h-full flex-col items-start justify-center px-(--gutter)">
        <h1 className="display text-[clamp(2.2rem,5vw,4.5rem)]">Page not found</h1>
        <p className="mt-4 max-w-[40ch] text-tone-muted">This address does not match a page on the site. Open the menu, or start again from the home page.</p>
        <Link href="/" className="btn btn-solid mt-8">
          Go to the home page
        </Link>
      </div>
    </Page>
  );
}
