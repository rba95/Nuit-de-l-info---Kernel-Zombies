import Link from "next/link";
import { creations, items, itemsSorted, rooms, roomById, itemsOf, type RoomId } from "@/lib/museum";
import HomeMotion from "@/components/HomeMotion";
import FutureWing from "@/components/FutureWing";
import MuseumMap from "@/components/MuseumMap";
import ExhibitImage from "@/components/ExhibitImage";
import Split from "@/components/Split";
import Outro from "@/components/Outro";

const covers: Record<RoomId, string> = {
  cosmos: "webb",
  vivant: "arnm",
  numerique: "sycamore",
  matiere: "lhc",
  planete: "solar-impulse",
};

const marquee = "Cosmos · Vivant · Numérique & IA · Matière & Énergie · Planète & Mobilité · Réserve 2046 · Le temps presse · ";

export default function Home() {
  const firstOfYear = new Set<string>();
  const seen = new Set<number>();
  for (const it of itemsSorted)
    if (!seen.has(it.year)) {
      seen.add(it.year);
      firstOfYear.add(it.id);
    }

  return (
    <>
      <HomeMotion />

      <div className="loader" aria-hidden="true">
        <span className="loader-label">Retour de 2046</span>
        <span className="loader-count">2006</span>
        <span className="loader-bar" />
      </div>

      <main id="contenu">
        {/* ——— Entrée ——— */}
        <section className="hero">
          <svg className="hero-orbit" viewBox="0 0 600 600" aria-hidden="true">
            {[280, 230, 180, 130].map((r, i) => (
              <circle key={r} cx="300" cy="300" r={r} fill="none" stroke="currentColor" strokeOpacity={0.12 + i * 0.04} strokeDasharray={i % 2 ? "3 9" : undefined} />
            ))}
            {rooms.map((room, i) => {
              const a = (i / rooms.length) * Math.PI * 2 - Math.PI / 2;
              const r = 280 - (i % 2) * 50;
              return <circle key={room.id} cx={300 + Math.cos(a) * r} cy={300 + Math.sin(a) * r} r={9} fill={room.color} />;
            })}
          </svg>
          <p className="mono hero-kicker">Musée de l’innovation scientifique et technologique — 20ᵉ édition</p>
          <h1 className="hero-title">
            <span className="line">
              <Split text="Le Couloir" />
            </span>
            <span className="line line-serif">
              <Split text="du Temps" />
            </span>
          </h1>
          <div className="hero-bottom">
            <p className="hero-lede">
              Vous revenez de 2046. Vos souvenirs du futur s’effacent déjà. Poussez les cinq portes du musée, traversez
              vingt ans de découvertes réelles, puis franchissez la faille.
            </p>
            <dl className="hero-stats mono">
              <div>
                <dt>Pièces</dt>
                <dd>{items.length}</dd>
              </div>
              <div>
                <dt>Portes</dt>
                <dd>{rooms.length}</dd>
              </div>
              <div>
                <dt>Créations 2046</dt>
                <dd>{creations.length}</dd>
              </div>
            </dl>
          </div>
          <div className="hero-cta">
            <a href="#plan" className="pill" data-cursor="Plan">
              Ouvrir le plan
            </a>
            <a href="#frise" className="pill pill-ghost" data-cursor="Frise">
              Remonter le temps →
            </a>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            <span>{marquee.repeat(3)}</span>
            <span>{marquee.repeat(3)}</span>
          </div>
        </div>

        {/* ——— Plan ——— */}
        <section className="plan" id="plan" aria-labelledby="plan-titre">
          <div className="sec-head">
            <p className="mono" data-reveal>
              Plan du musée — niveau 0
            </p>
            <h2 id="plan-titre" data-split>
              <Split text="Choisissez votre porte" />
            </h2>
          </div>
          <MuseumMap />
        </section>

        {/* ——— Les cinq portes ——— */}
        <section className="doors" aria-labelledby="portes-titre">
          <div className="sec-head">
            <p className="mono" data-reveal>
              Les cinq portes
            </p>
            <h2 id="portes-titre" className="sr-only">
              Les cinq portes
            </h2>
          </div>
          <ul className="doors-list">
            {rooms.map((r) => {
              const cover = items.find((i) => i.id === covers[r.id])!;
              const list = itemsOf(r.id);
              return (
                <li key={r.id} data-reveal>
                  <Link href={`/salle/${r.id}`} className="door" style={{ ["--room" as string]: r.color }} data-cursor="Entrer">
                    <span className="door-arch">
                      <ExhibitImage item={cover} credit={false} />
                      <span className="door-leaf door-leaf-l" aria-hidden="true" />
                      <span className="door-leaf door-leaf-r" aria-hidden="true" />
                      <span className="door-letter" aria-hidden="true">
                        {r.door}
                      </span>
                    </span>
                    <span className="door-info">
                      <span className="mono">
                        Porte {r.door} · {list.length} pièces · {list[0].year}–{list.at(-1)!.year}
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
                <p className="mono">Aile I — Archives réelles · toutes portes confondues</p>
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
              {itemsSorted.map((it, i) => {
                const r = roomById(it.room);
                return (
                  <li
                    key={it.id}
                    className="fcard"
                    id={`f-${it.id}`}
                    data-y={it.year}
                    data-year={firstOfYear.has(it.id) ? it.year : undefined}
                    style={{ ["--room" as string]: r.color }}
                  >
                    <ExhibitImage item={it} credit={false} className="fcard-img" />
                    <div className="fcard-body">
                      <p className="mono fcard-meta">
                        <span className="fcard-year">{it.year}</span>
                        <span>
                          N° {String(i + 1).padStart(2, "0")} · Porte {r.door}
                        </span>
                      </p>
                      <h3>{it.title}</h3>
                      <p>{it.why}</p>
                      <Link className="mono fcard-link" href={`/salle/${r.id}#${it.id}`} data-cursor="Voir">
                        Salle {r.name} →
                      </Link>
                    </div>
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
              Ici s’arrêtent les archives. Au-delà, tout ce que vous verrez est <em>imaginé</em> : des futurs possibles,
              pas des promesses.
            </p>
          </div>
        </section>

        {/* ——— Aile II : 2046 ——— */}
        <FutureWing list={creations} />

        <Outro />
      </main>
    </>
  );
}
