import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SmoothScroll from "@/components/SmoothScroll";
import TimelineRail from "@/components/TimelineRail";
import MuseumState from "@/components/MuseumState";
import VitrineDialog from "@/components/VitrineDialog";
import PageCannon from "@/components/PageCannon";
import "./globals.css";

const display = Inter({ subsets: ["latin"], variable: "--f-display", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], weight: ["600", "700"], style: ["normal", "italic"], variable: "--f-serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Les Archives de demain · Kernel Zombies", template: "%s · Les Archives de demain" },
  description:
    "Un musée de l’innovation scientifique et technologique : cinq portes, vingt ans d’archives réelles de 2006 à 2026, et les créations imaginées pour 2046.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" style={{ colorScheme: "dark" }} className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <head><link rel="stylesheet" href="/arcade/canon.css" /></head>
      <body>
        <noscript>
          <style>{`.loader{display:none}`}</style>
        </noscript>
        <a className="skip" href="#contenu">
          Aller au contenu
        </a>
        <MuseumState>
          <SiteHeader />
          <SmoothScroll />
          <TimelineRail />
          {children}
          <VitrineDialog />
          <PageCannon />
        </MuseumState>
        <div className="grain" aria-hidden="true" />
        <div className="cursor" aria-hidden="true">
          <span className="cursor-label" />
        </div>
      </body>
    </html>
  );
}
