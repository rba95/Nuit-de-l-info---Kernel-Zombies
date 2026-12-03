"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { YEARS, itemsSorted, roomById } from "@/lib/museum";
import { getLenis, ScrollTrigger, scrollToY } from "@/lib/lenis";

const ALL = [...YEARS, 2046];
// Couleur de chaque année : celle de la salle de sa première pièce
const yearColor = Object.fromEntries(
  ALL.map((y) => {
    const it = itemsSorted.find((i) => i.year === y);
    return [y, it ? roomById(it.room).color : y === 2046 ? "var(--blue-l)" : "var(--muted)"];
  }),
);

/** Position de défilement où l’élément devient « actif ». Gère la galerie horizontale épinglée. */
function positionOf(el: HTMLElement) {
  const track = el.closest<HTMLElement>("[data-hscroll]");
  if (track?.dataset.start) return Number(track.dataset.start) + el.offsetLeft - window.innerWidth * 0.35;
  return el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.35;
}

/** Frise chronologique fixée sur le côté : montre l’année en cours et permet d’y sauter. */
export default function TimelineRail() {
  const pathname = usePathname();
  const [targets, setTargets] = useState<Record<number, number>>({});
  const [active, setActive] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const targetsRef = useRef(targets);
  targetsRef.current = targets;

  useEffect(() => {
    const compute = () => {
      const t: Record<number, number> = {};
      for (const y of ALL) {
        const el = document.querySelector<HTMLElement>(`[data-year="${y}"]`);
        if (el) t[y] = Math.max(0, positionOf(el));
      }
      setTargets(t);
    };
    const onScroll = () => {
      const y = window.scrollY;
      let cur: number | null = null;
      for (const yr of ALL) if (targetsRef.current[yr] !== undefined && targetsRef.current[yr] <= y + 2) cur = yr;
      setActive(cur);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? y / max : 0);
    };
    const first = setTimeout(() => {
      compute();
      onScroll();
    }, 400);
    ScrollTrigger.addEventListener("refresh", compute);
    window.addEventListener("resize", compute);
    window.addEventListener("scroll", onScroll, { passive: true });
    const lenis = getLenis();
    lenis?.on("scroll", onScroll);
    return () => {
      clearTimeout(first);
      ScrollTrigger.removeEventListener("refresh", compute);
      window.removeEventListener("resize", compute);
      window.removeEventListener("scroll", onScroll);
      lenis?.off("scroll", onScroll);
    };
  }, [pathname]);

  // Garder l’année active visible dans la frise mobile (défilante)
  useEffect(() => {
    document.querySelector(".rail-btn.is-active")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  return (
    <nav className="rail" aria-label="Frise chronologique">
      <span className="rail-progress" aria-hidden="true">
        <span style={{ transform: `scaleY(${progress})` }} />
      </span>
      <ol>
        {ALL.map((y) => {
          const has = targets[y] !== undefined;
          const big = y % 5 === 1 || y === 2026 || y === 2046;
          return (
            <li key={y} className={y === 2046 ? "rail-future" : undefined}>
              {y === 2046 && <span className="rail-gap mono" aria-hidden="true">faille</span>}
              <button
                type="button"
                className={`rail-btn ${active === y ? "is-active" : ""} ${big ? "is-big" : ""}`}
                style={{ ["--c" as string]: yearColor[y] }}
                disabled={!has}
                aria-current={active === y ? "step" : undefined}
                aria-label={has ? `Aller à ${y}` : `${y} : aucune pièce sur cette page`}
                onClick={() => scrollToY(targets[y] + 4)}
              >
                <span className="rail-dot" aria-hidden="true" />
                <span className="rail-year mono" aria-hidden="true">
                  {y}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
