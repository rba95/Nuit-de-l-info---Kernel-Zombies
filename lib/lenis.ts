"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

export const prefersMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

/** Instance unique du défilement fluide, partagée par toutes les pages (null si « réduire les animations »). */
export function getLenis() {
  if (typeof window === "undefined" || !prefersMotion()) return null;
  if (!lenis) {
    lenis = new Lenis({ anchors: { offset: -40 }, lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis!.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  return lenis;
}

/** Défile jusqu’à une position, avec ou sans Lenis. */
export function scrollToY(y: number) {
  const l = getLenis();
  if (l) l.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y });
}

export { gsap, ScrollTrigger };
