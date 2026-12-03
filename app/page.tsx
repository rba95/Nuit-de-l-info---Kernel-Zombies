import Link from "next/link";
import DamageLayer from "@/components/DamageLayer";
import { creations, guide, items, itemsOf, pieceById, pieces, rooms, roomById, type RoomId } from "@/lib/museum";
import HomeMotion from "@/components/HomeMotion";
import FutureWing from "@/components/FutureWing";
import MuseumMap from "@/components/MuseumMap";
import ExhibitImage from "@/components/ExhibitImage";
import PieceArt from "@/components/PieceArt";
import Knot from "@/components/Knot";
import Atelier from "@/components/Atelier";
import Split from "@/components/Split";
import Outro from "@/components/Outro";

const covers: Record<RoomId, string> = {
  cosmos: "webb",
  vivant: "arnm",
  numerique: "sycamore",
  matiere: "lhc",
  planete: "solar-impulse",
};

const guideLabels = ["Regarder plus loin avec James Webb", "Changer d’échelle avec l’Accord de Paris", "Imaginer un refuge climatique en 2046"];

const marquee = "Cosmos · Vivant · Numérique & IA · Matière & Énergie · Planète & Mobilité · Réserve 2046 · Vos souvenirs s’effacent · ";

export default function Home() {
  const real = pieces.filter((p) => !p.fiction);
  const seen = new Set<number>();

  return (
    <>
      <HomeMotion />

      <div className="loader" aria-hidden="true">
        <span className="loader-label">Kernel Zombies · retour de 2046</span>
        <span className="loader-count">2006</span>
        <span className="loader-bar" />
      </div>

      <main id="contenu">
        {/* ——— Hall ——— */}
        <section className="hero corners" id="hall" aria-labelledby="titre">
          <div className="architecture">
            <div className="hero-inner">
              <div className="intro">
                <p className="kicker hero-kicker">Exposition permanente / 2006 — 2046</p>
                <h1 id="titre" className="hero-title">
                  <span className="line">
                    <Split text="Les Archives" />
                  </span>
                  <span className="line line-em">
                    <Split text="de demain." />
                  </span>
                </h1>
                <p className="invitation hero-fade">
                  Vous revenez de 2046. Vos souvenirs s’effacent. Traversez quarante ans de réussites humaines, poussez les
                  cinq portes du musée et choisissez ce que vous voulez transmettre.
                </p>
                <div className="actions hero-fade">
                  <a className="button primary" href="#etape-1" data-cursor="Entrer">
                    Entrer dans le musée
                  </a>
                  <a className="button" href="#plan">
                    Explorer le plan
                  </a>
                  <Link className="button" href="/fps">Visiter en FPS</Link>
                </div>
              </div>
              <Knot />
            </div>
          </div>
          <div className="timeline mono hero-fade" aria-label="Chronologie du musée, de 2006 à 2046">
            <span>2006</span>
            <i aria-hidden="true" />
            <a className="period" href="#frise">
              Archives documentées
            </a>
            <i aria-hidden="true" />
            <span>2026</span>
            <i aria-hidden="true" />
            <a className="period period-plain" href="#aile-2">
              Futurs possibles
            </a>
            <i aria-hidden="true" />
            <span>2046</span>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            <span>{marquee.repeat(3)}</span>
            <span>{marquee.repeat(3)}</span>
          </div>
        </div>

        {/* ——— Visite guidée ——— */}
        <section className="visit-floor architecture corners" id="visite" aria-labelledby="titre-visite">
          <div className="guide">
            <div>
              <p className="kicker" data-reveal>
                Parcours conseillé · 3 étapes
              </p>
              <h2 id="titre-visite" data-split>
                <Split text="Trois objets," /> <Split text="une traversée" />
              </h2>
            </div>
            <ol>
              {guide.map((id, i) => {
                const p = pieceById(id)!;
                return (
                  <li key={id} data-reveal>
                    <a href={`#etape-${i + 1}`} data-cursor="Ouvrir">
                      <PieceArt piece={p} className="guide-art" />
                      <span className="step" aria-hidden="true">
                        0{i + 1}
                      </span>
                      {guideLabels[i]}
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ——— Plan ——— */}
        <section className="plan corners" id="plan" aria-labelledby="plan-titre">
          <div className="sec-head">
            <p className="kicker" data-reveal>
              Parcours libre · niveau 0
            </p>
            <h2 id="plan-titre" data-split>
              <Split text="Le plan du musée" />
            </h2>
            <p className="mono sec-meta" data-reveal>
              {rooms.length} portes · {items.length} archives · {creations.length} futurs possibles · 2006 — 2046
            </p>
          </div>
          <MuseumMap />

          <ul className="doors-list" aria-label="Les cinq portes">
            {rooms.map((r) => {
              const cover = items.find((i) => i.id === covers[r.id])!;
              const list = itemsOf(r.id);
              return (
                <li key={r.id} data-reveal>
                  <Link href={`/salle/${r.id}`} className="door" style={{ ["--room" as string]: r.color }} data-cursor="Entrer">
                    <span className="door-arch" id={`trace-porte-${r.id}`}>
                      <ExhibitImage item={cover} credit={false} />
                      <span className="door-leaf door-leaf-l" aria-hidden="true" />
                      <span className="door-leaf door-leaf-r" aria-hidden="true" />
                      <span className="door-letter" aria-hidden="true">
                        {r.door}
                      </span>
                      <DamageLayer surface={"porte-"+r.id}/>
                    </span>
                    <span className="door-info">
                      <span className="mono">
                        Porte {r.door} · {list.length} pièces
                      </span>
                      <span className="door-name">{r.name}</span>
                      <em className="door-tag">{r.tagline}</em>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ——— Frise horizontale ——— */}
        <section className="frise" id="frise" aria-labelledby="frise-titre">
          <div className="frise-pin">
            <div className="frise-head">
              <div>
                <p className="kicker">Archives documentées · toutes portes</p>
                <h2 id="frise-titre">
                  Vingt ans <em>qui ont compté</em>
                </h2>
              </div>
              <p className="frise-counter mono" aria-hidden="true">
                <span className="frise-year">2006</span>
                <span className="frise-progress">
                  <span className="frise-progress-fill" />
                </span>
                <span>2026</span>
              </p>
            </div>
            <ol className="frise-track" data-hscroll>
              {real.map((p) => {
                const r = roomById(p.room);
                const first = !seen.has(p.year);
                seen.add(p.year);
                return (
                  <li key={p.id} className="fcard" data-y={p.year} data-year={first ? p.year : undefined} style={{ ["--room" as string]: r.color }}>
                    <a className="card corners" href={`#piece-${p.id}`} data-cursor={p.vitrine ? "Animer" : "Ouvrir"}>
                      <PieceArt piece={p} className="card-art" />
                      <DamageLayer surface={p.id}/>
                      <time className="date" dateTime={String(p.year)}>
                        {p.year}
                      </time>
                      <span className="label">
                        <small>
                          Porte {r.door} · {r.name} · Archive réelle{p.vitrine ? " · Animée" : ""}
                        </small>
                        <span className="card-title">{p.title}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ——— La Faille ——— */}
        <section className="rift" id="faille" aria-labelledby="faille-titre">
          <div className="rift-pin">
            <span className="rift-rings" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="rift-ring" />
              ))}
            </span>
            <p className="mono">La Faille — vingt ans en un pas</p>
            <h2 id="faille-titre" className="rift-year" aria-label="De 2026 à 2046">
              <span className="rift-num" aria-hidden="true">
                2046
              </span>
            </h2>
            <p className="rift-lede">
              Ici s’arrêtent les archives. Au-delà, tout ce que vous verrez est <em>imaginé</em> : des futurs possibles, pas
              des promesses.
            </p>
          </div>
        </section>

        {/* ——— Réserve 2046 ——— */}
        <FutureWing list={creations} />

        {/* ——— Atelier ——— */}
        <section className="visit-floor architecture corners" aria-labelledby="titre-atelier">
          <div className="sec-head">
            <p className="kicker" data-reveal>
              Atelier
            </p>
            <h2 id="titre-atelier" data-split>
              <Split text="Garder, transmettre" />
            </h2>
          </div>
          <Atelier />
        </section>

        <Outro />
      </main>
    </>
  );
}
