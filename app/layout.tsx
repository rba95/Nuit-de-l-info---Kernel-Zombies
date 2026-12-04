import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SmoothScroll from "@/components/SmoothScroll";
import TimelineRail from "@/components/TimelineRail";
import MuseumState from "@/components/MuseumState";
import VitrineDialog from "@/components/VitrineDialog";
import PageCannon from "@/components/PageCannon";
import MemoryBar from "@/components/MemoryBar";
import RemoteControl from '@/components/RemoteControl';
import "./globals.css";

const display = Inter({ subsets: ["latin"], variable: "--f-display", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], weight: ["600", "700"], style: ["normal", "italic"], variable: "--f-serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Les Archives de demain · Kernel Zombies", template: "%s · Les Archives de demain" },
  description:
    "Musée des réussites de l’Humanité (2006–2046) : table de consultation d’archives, galerie chronologique, canon sur la page et Casse-site 2D.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-era="2026" suppressHydrationWarning className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <head>
        <link rel="stylesheet" href="/arcade/canon.css" />
      </head>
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
        <MemoryBar />
        <RemoteControl />
        <div className="grain" aria-hidden="true" />
        <div className="cursor" aria-hidden="true">
          <span className="cursor-label" />
        </div>
      </body>
    </html>
  );
}
