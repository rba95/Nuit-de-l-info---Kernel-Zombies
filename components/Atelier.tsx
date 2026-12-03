"use client";

import { useRef, useState } from "react";
import { pieceById, pieces, type Piece } from "@/lib/museum";
import { useMuseum } from "./MuseumState";

const real = pieces.filter((p) => !p.fiction);

function shuffle<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Carnet de visite et jeu « À quelle date ? » (repris du site de Rayane). */
export default function Atelier() {
  return (
    <div className="atelier">
      <Carnet />
      <Quiz />
    </div>
  );
}

function Carnet() {
  const { saved, toggleSave, storageOk } = useMuseum();
  const list = saved.map(pieceById).filter((p): p is Piece => !!p).sort((a, b) => a.year - b.year);

  function exportTxt() {
    const text = list.map((p) =>
      [`${p.year} · ${p.fiction ? "Fiction prospective" : "Archive réelle"} · ${p.title}`, p.text, p.source?.href].filter(Boolean).join("\n"),
    );
    const blob = new Blob([["Les Archives de demain · Mon carnet", ...text].join("\n\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mon-carnet-2006-2046.txt";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="atelier-panel corners" id="carnet" aria-labelledby="titre-carnet">
      <p className="kicker">Carnet de visite</p>
      <h2 id="titre-carnet" tabIndex={-1}>
        Mes souvenirs
      </h2>
      <p className="atelier-lead" role="status">
        {list.length > 0
          ? `${list.length} ${list.length === 1 ? "souvenir conservé" : "souvenirs conservés"}`
          : "Ouvrez une vitrine pour en garder le souvenir."}
      </p>
      {list.length > 0 && (
        <ul className="souvenirs">
          {list.map((p) => (
            <li key={p.id}>
              <a href={`#piece-${p.id}`}>
                {p.year} · {p.title}
              </a>
              <button type="button" className="button" onClick={() => toggleSave(p.id)} aria-label={`Retirer « ${p.title} » du carnet`}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="button primary" disabled={list.length === 0} onClick={exportTxt}>
        Télécharger mon carnet
      </button>
      <p className="atelier-note">
        {storageOk ? "Votre carnet est enregistré dans ce navigateur." : "Le carnet est disponible pour cette visite. Téléchargez-le pour le garder."}
      </p>
    </section>
  );
}

function Quiz() {
  const [questions, setQuestions] = useState<Piece[]>([]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [choices, setChoices] = useState<number[]>([]);
  const [answer, setAnswer] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  function ask(list: Piece[], n: number) {
    const p = list[n];
    const years = [...new Set(real.map((r) => r.year))].filter((y) => y !== p.year);
    setChoices(shuffle([p.year, ...shuffle(years).slice(0, 2)]));
    setAnswer(null);
    setTimeout(() => titleRef.current?.focus(), 0);
  }

  function start() {
    const q = shuffle(real).slice(0, 5);
    setQuestions(q);
    setI(0);
    setScore(0);
    setDone(false);
    ask(q, 0);
  }

  function pick(y: number) {
    if (answer !== null) return;
    setAnswer(y);
    if (y === questions[i].year) setScore((s) => s + 1);
  }

  function next() {
    if (i + 1 < questions.length) {
      setI(i + 1);
      ask(questions, i + 1);
    } else {
      setDone(true);
      setTimeout(() => titleRef.current?.focus(), 0);
    }
  }

  const q = questions[i];
  const started = questions.length > 0;

  return (
    <section className="atelier-panel corners" id="defi" aria-labelledby="titre-defi">
      <p className="kicker">Jeu de mémoire</p>
      <h2 id="titre-defi">À quelle date ?</h2>
      {!started || done ? (
        <>
          {done ? (
            <h3 className="question" ref={titleRef} tabIndex={-1}>
              Votre score : {score} / {questions.length}
            </h3>
          ) : (
            <p className="atelier-lead">Cinq archives réelles tirées au hasard parmi {real.length}. Saurez-vous retrouver leurs dates ?</p>
          )}
          <button type="button" className="button primary" onClick={start}>
            {done ? "Rejouer au défi" : "Commencer le défi"}
          </button>
        </>
      ) : (
        <div>
          <p className="mono manche">
            Archive {i + 1} sur {questions.length}
          </p>
          <h3 className="question" ref={titleRef} tabIndex={-1}>
            {q.title} — en quelle année ?
          </h3>
          <div className="reponses" role="group" aria-label="Années proposées">
            {choices.map((y) => (
              <button
                key={y}
                type="button"
                className={`pill ${answer !== null && y === q.year ? "correct" : ""} ${answer === y && y !== q.year ? "incorrect" : ""}`}
                disabled={answer !== null}
                onClick={() => pick(y)}
              >
                {y}
              </button>
            ))}
          </div>
          <p role="status" className="verdict">
            {answer !== null && (answer === q.year ? "Bonne réponse. " : `L’archive date de ${q.year}. `) + (answer !== null ? q.text : "")}
          </p>
          {answer !== null && (
            <button type="button" className="button suite" onClick={next}>
              {i + 1 === questions.length ? "Voir mon score" : "Archive suivante"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
