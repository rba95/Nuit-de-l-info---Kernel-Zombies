import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SmoothScroll from "@/components/SmoothScroll";
import TimelineRail from "@/components/TimelineRail";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-display", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Le Couloir du Temps — Musée de l’innovation 2006–2046", template: "%s — Le Couloir du Temps" },
  description:
    "Un musée de l’innovation scientifique et technologique : cinq portes, vingt ans d’archives réelles de 2006 à 2026, et les créations imaginées pour 2046.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <body>
        <noscript>
          <style>{`.loader{display:none}`}</style>
        </noscript>
        <a className="skip" href="#contenu">
          Aller au contenu
        </a>
        <SiteHeader />
        <SmoothScroll />
        <TimelineRail />
        {children}
        <div className="grain" aria-hidden="true" />
        <div className="cursor" aria-hidden="true">
          <span className="cursor-label" />
        </div>
      </body>
    </html>
  );
}
