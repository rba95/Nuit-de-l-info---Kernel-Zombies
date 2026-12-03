"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getLenis, gsap, ScrollTrigger, prefersMotion } from "@/lib/lenis";

/** Défilement fluide, curseur et effets d’apparition communs à toutes les pages. */
export default function SmoothScroll() {
  const pathname = usePathname();

  // Curseur personnalisé (souris uniquement)
  useEffect(() => {
    getLenis();
    const root = document.documentElement;
    const cursor = document.querySelector<HTMLElement>(".cursor");
    const label = cursor?.querySelector<HTMLElement>(".cursor-label");
    if (!cursor || !prefersMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    root.classList.add("has-cursor");
    const x = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
    const y = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const t = (e.target as Element).closest<HTMLElement>("a, button, [data-cursor], input, textarea");
      const text = t?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
      cursor.classList.toggle("is-hover", !!t);
      cursor.classList.toggle("has-label", !!text);
      if (label) label.textContent = text;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      root.classList.remove("has-cursor");
    };
  }, []);

  // À chaque page : retour en haut et animations d’apparition
  useEffect(() => {
    const lenis = getLenis();
    if (!location.hash) lenis?.scrollTo(0, { immediate: true, force: true });
    if (!prefersMotion()) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, { y: 60, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
      });
      gsap.utils.toArray<HTMLElement>("[data-clip]").forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: "inset(18% 12% 18% 12%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 85%" } },
        );
      });
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const img = el.querySelector("img, svg");
        if (!img) return;
        gsap.fromTo(img, { yPercent: -8, scale: 1.18 }, { yPercent: 8, scale: 1.18, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
        gsap.from(el.querySelectorAll(".char"), {
          yPercent: 115,
          duration: 1,
          ease: "expo.out",
          stagger: 0.025,
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });
    });
    const t = setTimeout(() => ScrollTrigger.refresh(), 200);
    return () => {
      clearTimeout(t);
      ctx.revert();
    };
  }, [pathname]);

  return null;
}
