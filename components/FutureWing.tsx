"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { type Creation, roomById, rooms } from "@/lib/museum";
import GenArt from "./GenArt";
import DamageLayer from "./DamageLayer";
import PieceArt from "./PieceArt";
import { useMuseum } from "./MuseumState";
import { pieceById } from "@/lib/museum";

type Visitor = { id: string; title: string; text: string };
const STORE = "couloir-du-temps:pieces";
const FLOOR = 12; // un souvenir ne disparaît jamais complètement

export default function FutureWing({
  list,
  id = "aile-2",
  kicker = "Réserve 2046 · futurs possibles",
  title = (
    <>
      Ce que nous <em>avons vu</em> là-bas
    </>
  ),
  donate = true,
}: {
  list: Creation[];
  id?: string;
  kicker?: string;
  title?: React.ReactNode;
  donate?: boolean;
}) {
  const [memory, setMemory] = useState<Record<string, number>>(() => Object.fromEntries(list.map((c) => [c.id, 100])));
  const [frozen, setFrozen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [pieces, setPieces] = useState<Visitor[]>([]);
  const ref = useRef<HTMLElement>(null);
  const { restore } = useMuseum();

  // « Réduire les animations » : souvenirs figés par défaut
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setFrozen(true);
    if (!donate) return;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]");
      if (Array.isArray(saved)) setPieces(saved);
    } catch {}
  }, [donate]);

  // Les souvenirs ne s’effacent que lorsque le visiteur est dans l’aile
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (frozen || !visible) return;
    const t = setInterval(() => {
      setMemory((m) => {
        const next = { ...m };
        list.forEach((c, i) => (next[c.id] = Math.max(FLOOR, m[c.id] - (0.8 + ((i * 37) % 7) / 6))));
        return next;
      });
    }, 250);
    return () => clearInterval(t);
  }, [frozen, visible, list]);

  const average = Math.round(Object.values(memory).reduce((a, b) => a + b, 0) / list.length);

  function revive(cid: string, t: string) {
    setMemory((m) => ({ ...m, [cid]: 100 }));
    restore();
    setAnnounce(`Souvenir ravivé : ${t}.`);
  }

  function reviveAll() {
    setMemory(Object.fromEntries(list.map((c) => [c.id, 100])));
    restore();
    setAnnounce("Tous les souvenirs sont ravivés.");
  }

  function save(next: Visitor[]) {
    setPieces(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {}
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const t = String(data.get("title") ?? "").trim();
    const text = String(data.get("text") ?? "").trim();
    if (!t) return;
    save([{ id: crypto.randomUUID(), title: t, text }, ...pieces]);
    setAnnounce(`Votre pièce « ${t} » est exposée dans la réserve 2046.`);
    form.reset();
  }

  return (
    <section className="wing2" id={id} ref={ref} aria-labelledby={`${id}-titre`}>
      <div className="wing2-head" data-year="2046">
        <p className="kicker" data-reveal>
          {kicker}
        </p>
        <h2 id={`${id}-titre`} data-reveal>
          {title}
        </h2>
        <p className="wing2-lede" data-reveal>
          Ces créations n’existent pas encore. Elles s’effacent de votre mémoire à mesure que vous les regardez :
          survolez-les ou ravivez-les avant qu’il ne soit trop tard.
        </p>
        <div className="meter" data-reveal>
          <p className="mono meter-label">
            Mémoire du futur <strong>{average}%</strong>
          </p>
          <span className="meter-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${average / 100})` }} />
          </span>
          <button type="button" className="button" onClick={reviveAll}>
            Tout raviver
          </button>
          <button type="button" className="button" aria-pressed={frozen} onClick={() => setFrozen((f) => !f)}>
            {frozen ? "Reprendre l’effacement" : "Figer les souvenirs"}
          </button>
        </div>
      </div>

      <ul className="relics">
        {list.map((c) => {
          const m = memory[c.id];
          const room = roomById(c.room);
          return (
            <li key={c.id} className="relic" style={{ ["--m" as string]: m / 100, ["--room" as string]: room.color }} data-cursor="Se souvenir">
              <a className="relic-art" id={`trace-${c.id}`} href={`#piece-${c.id}`} aria-label={`Ouvrir la vitrine : ${c.title}`} data-cursor="Ouvrir">
                <DamageLayer surface={c.id}/>
                <PieceArt piece={pieceById(c.id)!} />
              </a>
              <div className="relic-top mono">
                <span className="relic-room">
                  <span style={{ background: room.color }} /> Porte {room.door} · {room.name}
                </span>
                <span>{c.year}</span>
              </div>
              <div className="relic-fade">
                <h3>{c.title}</h3>
                <p>{c.text}</p>
                <p className="relic-seed">
                  <span className="mono">Dès 2026 →</span> {c.seed}
                </p>
              </div>
              <div className="relic-foot">
                <span className="mono relic-mem" aria-hidden="true">
                  mémoire {Math.round(m)}%
                </span>
                <button type="button" className="button" onClick={() => revive(c.id, c.title)}>
                  Raviver<span className="sr-only"> le souvenir : {c.title}</span>
                </button>
              </div>
            </li>
          );
        })}
        {pieces.map((p) => (
          <li key={p.id} className="relic relic-visitor">
            <div className="relic-art">
              <GenArt seed={p.id} color={rooms[p.title.length % rooms.length].color} label="DON D’UN VISITEUR" />
            </div>
            <div className="relic-top mono">
              <span>Don d’un visiteur</span>
              <span>2046</span>
            </div>
            <div className="relic-fade">
              <h3>{p.title}</h3>
              {p.text && <p>{p.text}</p>}
            </div>
            <div className="relic-foot">
              <span className="mono relic-mem">conservé</span>
              <button type="button" className="button" onClick={() => save(pieces.filter((x) => x.id !== p.id))}>
                Retirer<span className="sr-only"> la pièce : {p.title}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      {donate && (
        <form className="donate" onSubmit={submit} data-reveal>
          <div>
            <p className="mono">Une pièce manque à la collection</p>
            <h3 className="donate-title">
              Déposez <em>votre</em> création de 2046
            </h3>
          </div>
          <label>
            <span className="mono">Nom de l’objet</span>
            <input name="title" required maxLength={80} placeholder="Ex. : le banc qui recharge les fauteuils roulants" />
          </label>
          <label>
            <span className="mono">À quoi sert-il ? Pour qui ?</span>
            <textarea name="text" rows={3} maxLength={280} placeholder="Quel problème résout-il près de chez vous ?" />
          </label>
          <button type="submit" className="button primary" data-cursor="Exposer">
            Exposer dans la réserve →
          </button>
          <p className="mono donate-note">Votre pièce reste dans ce navigateur uniquement.</p>
        </form>
      )}

      <p className="sr-only" role="status">
        {announce}
      </p>
    </section>
  );
}
