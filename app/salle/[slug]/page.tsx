import type { Metadata } from "next";
import Link from "next/link";
import DamageLayer from "@/components/DamageLayer";
import { notFound } from "next/navigation";
import { creationsOf, itemsOf, pieceById, rooms, type RoomId } from "@/lib/museum";
import PieceArt from "@/components/PieceArt";
import FutureWing from "@/components/FutureWing";
import MuseumMap from "@/components/MuseumMap";
import Split from "@/components/Split";
import Outro from "@/components/Outro";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return rooms.map((r) => ({ slug: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const room = rooms.find((r) => r.id === slug);
  return room ? { title: `Porte ${room.door} · ${room.name}`, description: room.intro } : {};
}

export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const index = rooms.findIndex((r) => r.id === slug);
  if (index < 0) notFound();
  const room = rooms[index];
  const list = itemsOf(room.id as RoomId);
  const prev = rooms[(index + rooms.length - 1) % rooms.length];
  const next = rooms[(index + 1) % rooms.length];
  const seen = new Set<number>();

  return (
    <div className="room" style={{ ["--room" as string]: room.color }}>
      <div className="door-intro" aria-hidden="true">
        <span className="door-intro-l" />
        <span className="door-intro-r" />
        <span className="door-intro-letter">{room.door}</span>
      </div>

      <main id="contenu">
        <section className="room-hero">
          <div className="room-hero-text">
            <p className="kicker room-kicker">
              Porte {room.door} — {room.tagline}
            </p>
            <h1 className="room-title" data-split>
              <Split text={room.name} />
            </h1>
            <p className="room-intro" data-reveal>
              {room.intro}
            </p>
            <Link href={`/fps?salle=${room.id}`} className="button">Entrer en FPS dans cette salle</Link>
            <dl className="hero-stats mono" data-reveal>
              <div>
                <dt>Pièces</dt>
                <dd>{list.length}</dd>
              </div>
              <div>
                <dt>Période</dt>
                <dd>
                  {list[0].year}–{String(list.at(-1)!.year).slice(2)}
                </dd>
              </div>
              <div>
                <dt>En 2046</dt>
                <dd>{creationsOf(room.id).length}</dd>
              </div>
            </dl>
          </div>
          <div className="room-map" data-reveal>
            <p className="mono">Vous êtes ici</p>
            <MuseumMap current={room.id} compact />
          </div>
          <span className="room-letter" aria-hidden="true">
            {room.door}
          </span>
        </section>

        <ol className="exhibits">
          {list.map((it, i) => {
            const first = !seen.has(it.year);
            seen.add(it.year);
            return (
              <li key={it.id} id={it.id} className="exhibit" data-year={first ? it.year : undefined}>
                <a id={`trace-${it.id}`} className="exhibit-media corners" href={`#piece-${it.id}`} data-clip data-parallax data-cursor={pieceById(it.id)?.vitrine ? "Animer" : "Ouvrir"}>
                  <PieceArt piece={pieceById(it.id)!} />
                  <DamageLayer surface={it.id}/>
                  <span className="exhibit-open mono">{pieceById(it.id)?.vitrine ? "▶ Animer la vitrine" : "Ouvrir la vitrine"}</span>
                </a>
                <div className="exhibit-text">
                  <p className="exhibit-year" aria-hidden="true">
                    {it.year}
                  </p>
                  <p className="mono exhibit-meta" data-reveal>
                    <span>
                      {room.door}-{String(i + 1).padStart(2, "0")}
                    </span>
                    <span>{it.year}</span>
                  </p>
                  <h2 data-reveal>{it.title}</h2>
                  <p data-reveal>{it.text}</p>
                  <p className="exhibit-why" data-reveal>
                    <em>{it.why}</em>
                  </p>
                  <a className="mono exhibit-src" href={it.source.href} data-cursor="Source" data-reveal>
                    Source · {it.source.label} ↗
                  </a>
                </div>
              </li>
            );
          })}
        </ol>

        <FutureWing
          list={creationsOf(room.id)}
          id="salle-2046"
          donate={false}
          kicker={`Porte ${room.door} en 2046 · fiction prospective`}
          title={
            <>
              Et dans <em>vingt ans</em> ?
            </>
          }
        />

        <nav className="room-nav" aria-label="Autres portes">
          <Link href={`/salle/${prev.id}`} className="room-nav-link" style={{ ["--room" as string]: prev.color }} data-cursor="Porte">
            <span className="mono">← Porte {prev.door}</span>
            <span className="room-nav-name">{prev.name}</span>
          </Link>
          <Link href="/#plan" className="room-nav-plan mono">
            Retour au plan
          </Link>
          <Link href={`/salle/${next.id}`} className="room-nav-link is-next" style={{ ["--room" as string]: next.color }} data-cursor="Porte">
            <span className="mono">Porte {next.door} →</span>
            <span className="room-nav-name">{next.name}</span>
          </Link>
        </nav>

        <Outro />
      </main>
    </div>
  );
}
