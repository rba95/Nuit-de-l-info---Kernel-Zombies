"use client";

import { useEffect } from "react";
import { getLenis, gsap, prefersMotion } from "@/lib/lenis";

const WIDE = "(min-width: 900px) and (prefers-reduced-motion: no-preference)";

/** Animations propres au hall : écran de chargement, titre, frise horizontale et faille temporelle. */
export default function HomeMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const loader = document.querySelector<HTMLElement>(".loader");
    if (!prefersMotion()) {
      loader?.classList.add("is-gone");
      return;
    }
    const lenis = getLenis();
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Écran de chargement : une seule fois par visite
      let seen = false;
      try {
        seen = sessionStorage.getItem("couloir:intro") === "1";
        sessionStorage.setItem("couloir:intro", "1");
      } catch {}

      const intro = gsap.timeline();
      if (!seen && loader) {
        lenis?.stop();
        const count = loader.querySelector(".loader-count");
        const years = { v: 2006 };
        intro
          .to(years, {
            v: 2046,
            duration: 1.8,
            ease: "power2.inOut",
            onUpdate: () => count && (count.textContent = String(Math.round(years.v))),
          })
          .to(".loader-bar", { scaleX: 1, duration: 1.8, ease: "power2.inOut" }, 0)
          .to(loader, { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "+=0.15")
          .add(() => {
            loader.classList.add("is-gone");
            lenis?.start();
          });
      } else loader?.classList.add("is-gone");

      intro
        .from(".hero-title .char", { yPercent: 115, duration: 1.1, ease: "expo.out", stagger: 0.03 }, seen ? 0 : "-=0.45")
        .from(".hero-kicker, .hero-bottom > *, .hero-cta", { opacity: 0, y: 24, duration: 0.8, stagger: 0.08 }, "-=0.8")
        .from(".hero-orbit", { opacity: 0, scale: 0.85, duration: 1.6, ease: "expo.out" }, "<");

      gsap.to(".hero-title", {
        yPercent: -20,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(".hero-orbit", { rotate: 60, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

      // La Faille : 2026 bascule vers 2046
      const num = document.querySelector<HTMLElement>(".rift-num");
      const rift = document.querySelector<HTMLElement>(".rift");
      if (num) num.textContent = "2026";
      gsap
        .timeline({
          scrollTrigger: {
            trigger: ".rift",
            start: "top top",
            end: "+=180%",
            pin: true,
            refreshPriority: 1, // après la frise (2), avant les apparitions (0)
            scrub: 0.6,
            onUpdate: (self) => {
              if (num) num.textContent = String(2026 + Math.round(self.progress * 20));
              rift?.classList.toggle("is-glitch", self.progress > 0.05 && self.progress < 0.95);
            },
          },
        })
        .fromTo(".rift", { backgroundColor: "#0c0c0d", color: "#ebe5d8" }, { backgroundColor: "#ebe5d8", color: "#0c0c0d", ease: "none" })
        .fromTo(".rift-num", { scale: 0.7 }, { scale: 1.05, ease: "none" }, 0)
        .fromTo(".rift-ring", { scale: 0.2, opacity: 0 }, { scale: 2.4, opacity: 1, ease: "none", stagger: 0.1 }, 0);

      return () => root.classList.remove("is-ready");
    });

    // Frise des vingt ans en galerie horizontale épinglée (grands écrans)
    mm.add(WIDE, () => {
      const section = document.querySelector<HTMLElement>(".frise")!;
      const track = section.querySelector<HTMLElement>("[data-hscroll]")!;
      const cards = gsap.utils.toArray<HTMLElement>(".fcard", track);
      const yearEl = section.querySelector(".frise-year");
      const fill = section.querySelector(".frise-progress-fill");
      const distance = () => track.scrollWidth - window.innerWidth;

      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          refreshPriority: 2,
          invalidateOnRefresh: true,
          onRefresh: (self) => (track.dataset.start = String(self.start)),
          onUpdate: (self) => {
            const i = Math.min(cards.length - 1, Math.floor(self.progress * cards.length));
            if (yearEl) yearEl.textContent = cards[i].dataset.y ?? "";
            gsap.set(fill, { scaleX: self.progress });
          },
        },
      });

      cards.forEach((card) => {
        const img = card.querySelector(".ph-frame img, .ph-frame svg");
        if (img)
          gsap.fromTo(
            img,
            { xPercent: -10, scale: 1.25 },
            { xPercent: 10, scale: 1.25, ease: "none", scrollTrigger: { trigger: card, containerAnimation: tween, start: "left right", end: "right left", scrub: true } },
          );
      });

      // Clavier : amener la carte focalisée à l’écran
      const onFocus = (e: FocusEvent) => {
        const card = (e.target as HTMLElement).closest<HTMLElement>(".fcard");
        const st = tween.scrollTrigger;
        if (!card || !st) return;
        lenis?.scrollTo(st.start + card.offsetLeft - window.innerWidth * 0.3, { immediate: true });
      };
      track.addEventListener("focusin", onFocus);
      return () => {
        track.removeEventListener("focusin", onFocus);
        delete track.dataset.start;
      };
    });

    return () => mm.revert();
  }, []);

  return null;
}
