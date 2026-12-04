"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ERAS, ERA_HALL, ERA_NAMES, type Era } from "@/lib/era";
import { pieceById } from "@/lib/museum";
import { clamp, paintScene } from "@/lib/scenes";
import { useMuseum } from "./MuseumState";
import Split from "./Split";

/**
 * Le hall selon l’époque (maquettes ui-2006, ui-2015, ui-2026, ui-2046).
 * Les quatre variantes de texte sont rendues côté serveur et le CSS (html[data-era]) n’affiche que la bonne :
 * aucun flash au chargement, même avant l’hydratation.
 */
export default function EraHall() {
  return (
    <section className="hero corners" id="hall" aria-labelledby="titre">
      <div className="architecture">
        <div className="hero-inner">
          <div className="intro">
            <p className="kicker hero-kicker era-kicker">
              {ERAS.map((e) => (
                <span key={e} data-only={e}>
                  {ERA_HALL[e].kicker}
                </span>
              ))}
            </p>
            <h1 id="titre" className="hero-title">
              <span className="line">
                <Split text="Les Archives" />
              </span>{" "}
              <span className="line line-em">
                <Split text="de demain." />
              </span>
            </h1>
            <p className="invitation hero-fade">
              {ERAS.map((e) => (
                <span key={e} data-only={e}>
                  {ERA_HALL[e].lede}
                </span>
              ))}
            </p>
            <div className="actions hero-fade">
              <a className="button primary" href="#etape-1" data-cursor="Entrer">
                Entrer dans le musée
              </a>
              <Link className="button" href="/fps">
                Mode FPS 3D
              </Link>
            </div>
          </div>
          <Showcase />
        </div>
      </div>
      <EraTimeline />
    </section>
  );
}

/** La pièce vedette de l’époque, animée dans son cadre (moniteur 2006, carte 2015, verre 2026, écran courbe 2046). */
function Showcase() {
  const { era } = useMuseum();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const piece = pieceById(ERA_HALL[era].featured);
    const scene = piece?.vitrine?.scene;
    if (!c || !scene) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let progress = reduced ? 1 : 0;
    let raf = 0;
    const start = performance.now();
    const paint = () => paintScene(c, scene, progress, false);
    const tick = (now: number) => {
      progress = clamp((now - start) / 3200);
      paint();
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    paint();
    if (!reduced) raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [era]);

  return (
    <figure className="showcase">
      <a className="showcase-frame" href={`#piece-${ERA_HALL[era].featured}`} data-cursor="Ouvrir" aria-label="Ouvrir la vitrine vedette de cette époque">
        <span className="showcase-hud" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <canvas ref={canvas} aria-hidden="true" />
      </a>
      <figcaption className="showcase-caption">
        {ERAS.map((e) => {
          const p = pieceById(ERA_HALL[e].featured)!;
          return (
            <span key={e} data-only={e}>
              <b>{p.year}</b> · {p.title}
            </span>
          );
        })}
      </figcaption>
    </figure>
  );
}

/** Frise-sélecteur : télémétrie (2006), stepper (2015), pointillés (2026), filament lumineux (2046). */
function EraTimeline() {
  const { era, setEra } = useMuseum();
  return (
    <div className="era-line hero-fade">
      <p className="era-line-label mono" aria-hidden="true">
        Telemetry
      </p>
      <div className="era-line-track" aria-hidden="true">
        <span className="era-line-fill" />
      </div>
      <ol className="era-stops" aria-label="Choisir une époque">
        {ERAS.map((e: Era) => (
          <li key={e} data-y={e}>
            <div className="era-tips" aria-hidden="true">
              {ERA_HALL[e].highlights.map((id) => {
                const p = pieceById(id)!;
                return (
                  <a key={id} className="era-tip" href={`#piece-${id}`} tabIndex={-1}>
                    {p.year} · {p.title}
                  </a>
                );
              })}
            </div>
            <button type="button" className="era-stop" aria-pressed={era === e} onClick={() => setEra(e)} aria-label={`Époque ${e} · ${ERA_NAMES[e]}`}>
              <span className="era-dot" aria-hidden="true" />
              <span className="era-year">{e}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
