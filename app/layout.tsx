import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Experience from "@/components/shell/experience";
import { site } from "@/content/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${site.fullName} | ${site.locality}`,
    template: `%s | ${site.fullName}`,
  },
  description: site.description,
  // A private showcase: keep it out of search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1b1113",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

const fonts = ["billie-eilish", "gotham-book", "gotham-medium", "avenir-lt-std-black"];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN">
      <head>
        {fonts.map((f) => (
          <link key={f} rel="preload" href={`/placeholder/fonts/${f}.woff2`} as="font" type="font/woff2" crossOrigin="" />
        ))}
      </head>
      <body>
        {/* The presentation is one client-side experience; pages only set the address and title. */}
        <Suspense fallback={<div className="fixed inset-0 bg-espresso" />}>
          <Experience />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
