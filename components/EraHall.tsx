"use client";

import TimeGlobe from "./TimeGlobe";
import Split from "./Split";

/**
 * Hall d’entrée du musée 2D : présentation éditoriale à gauche et globe chronologique (2006 ↔ 2046) à droite.
 */
export default function EraHall() {
  return (
    <section className="hero corners" id="hall" aria-labelledby="titre">
      <div className="architecture">
        <div className="hero-inner">
          <div className="intro">
            <p className="kicker hero-kicker">Exposition permanente · 2006 — 2046</p>
            <h1 id="titre" className="hero-title">
              <span className="line">
                <Split text="Les Archives" />
              </span>{" "}
              <span className="line line-em">
                <Split text="de demain." />
              </span>
            </h1>
            <p className="invitation hero-fade">
              Vous revenez de 2046. Vos souvenirs s’effacent. Faites tourner le globe pour traverser quarante ans
              d’inventions, consultez les vitrines ou lancez une partie de Casse-site.
            </p>
            <div className="actions hero-fade">
              <a className="button primary" href="#archives" data-cursor="Consulter">
                Consulter les archives
              </a>
              <a className="button" href="#casse-site" data-cursor="Jouer">
                Jouer à Casse-site
              </a>
              <a className="button" href="#plan" data-cursor="Explorer">
                Explorer le plan
              </a>
            </div>
          </div>

          <TimeGlobe />
        </div>
      </div>

      <div className="era-line hero-fade" aria-label="Repères de la visite">
        <div className="era-line-track" aria-hidden="true" />
        <ol className="era-stops">
          <li>
            <a className="era-stop" href="#archives">
              Table d’archives
            </a>
          </li>
          <li>
            <a className="era-stop" href="#frise">
              Vingt ans (2006–2026)
            </a>
          </li>
          <li>
            <a className="era-stop" href="#faille">
              La Faille
            </a>
          </li>
          <li>
            <a className="era-stop" href="#casse-site">
              Casse-site 2D
            </a>
          </li>
        </ol>
      </div>
    </section>
  );
}
