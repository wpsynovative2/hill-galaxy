import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import { SiteShell } from "@/components/shell/site-shell";
import { site } from "@/content/site";
import "./globals.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${site.fullName} | ${site.locality}`,
    template: `%s | ${site.fullName}`,
  },
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#0b1022",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${bodoni.variable} ${jost.variable} antialiased`}>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
