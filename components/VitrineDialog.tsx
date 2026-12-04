"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { guide, pieceById, pieces, roomById, type Piece } from "@/lib/museum";
import { clamp, paintScene } from "@/lib/scenes";
import { getLenis } from "@/lib/lenis";
import { useMuseum } from "./MuseumState";
import PieceArt from "./PieceArt";

type Route = { piece: Piece; index: number; voyage: boolean } | { exit: true } | null;

const DURATION = 4500;
const STEP_TARGETS = [0.18, 0.54, 0.95] as const;

function parse(hash: string): Route {
  if (hash === "#transmission") return { exit: true };
  const step = /^#etape-([1-3])$/.exec(hash);
  if (step) {
    const index = Number(step[1]) - 1;
    const piece = pieceById(guide[index]);
    return piece ? { piece, index, voyage: true } : null;
  }
  const m = /^#piece-([\w-]+)$/.exec(hash);
  const piece = m ? pieceById(m[1]) : undefined;
  return piece ? { piece, index: pieces.indexOf(piece), voyage: false } : null;
}

const hashFor = (index: number, voyage: boolean) => (voyage ? `#etape-${index + 1}` : `#piece-${pieces[index].id}`);

/**
 * Vitrine interactive en 2 colonnes : scène animée ou photo zoomable avec étapes cliquables,
 * cartel documenté, carnet et navigation au clavier.
 */
export default function VitrineDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [route, setRoute] = useState<Route>(null);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const raf = useRef(0);
  const startedAt = useRef(0);
  const { saved, toggleSave, restore } = useMuseum();

  const piece = route && "piece" in route ? route.piece : null;
  const scene = piece?.vitrine?.scene;

  const go = useCallback((hash: string) => {
    if (location.hash !== hash) history.pushState(null, "", hash);
    setRoute(parse(hash));
  }, []);

  const close = useCallback(() => {
    history.replaceState(null, "", location.pathname + location.search);
    setRoute(null);
  }, []);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#piece-"], a[href^="#etape-"], a[href="#transmission"]');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      if (!dialog.current?.open) returnFocus.current = a;
      go(a.getAttribute("href")!);
    };
    const onHash = () => setRoute(parse(location.hash));
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    onHash();
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, [go]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (route && !d.open) {
      d.showModal();
      getLenis()?.stop();
    }
    if (!route && d.open) {
      d.close();
      getLenis()?.start();
      returnFocus.current?.focus({ preventScroll: true });
      returnFocus.current = null;
    }
    if (route) {
      d.scrollTop = 0;
      titleRef.current?.focus({ preventScroll: true });
      setPhotoZoom(false);
      restore();
    }
  }, [route, restore]);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setPlaying(false);
  }, []);

  const play = useCallback(
    (from = 0) => {
      cancelAnimationFrame(raf.current);
      if (reduced) {
        setProgress(1);
        return;
      }
      startedAt.current = performance.now() - DURATION * from;
      setPlaying(true);
      const tick = (now: number) => {
        const p = clamp((now - startedAt.current) / DURATION);
        setProgress(p);
        if (p < 1) raf.current = requestAnimationFrame(tick);
        else setPlaying(false);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [reduced],
  );

  useEffect(() => {
    if (scene) play(0);
    return () => cancelAnimationFrame(raf.current);
  }, [piece?.id, scene, play]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !scene) return;
    const paint = () => paintScene(c, scene, progress);
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
  }, [scene, progress]);

  useEffect(() => {
    if (!route || !("piece" in route)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && route.index < (route.voyage ? guide.length : pieces.length) - 1) {
        e.preventDefault();
        go(hashFor(route.index + 1, route.voyage));
      }
      if (e.key === "ArrowLeft" && route.index > 0) {
        e.preventDefault();
        go(hashFor(route.index - 1, route.voyage));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [route, go]);

  const step = progress < 0.34 ? 0 : progress < 0.73 ? 1 : 2;
  const room = piece ? roomById(piece.room) : null;
  const isSaved = piece ? saved.includes(piece.id) : false;
  const voyage = route && "piece" in route && route.voyage;
  const index = route && "piece" in route ? route.index : 0;
  const len = voyage ? guide.length : pieces.length;

  return (
    <dialog
      ref={dialog}
      id="vitrine"
      aria-labelledby="vitrine-titre"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      style={room ? { ["--room" as string]: room.color } : undefined}
    >
      <div className="dialog-bar">
        <p className="mono">
          {piece && room
            ? `Porte ${room.door} · ${room.name} / ${voyage ? `Étape ${index + 1} sur ${len}` : `Vitrine ${index + 1} sur ${len}`}`
            : "Sortie du musée"}
        </p>
        <button type="button" className="button close" onClick={close}>
          Fermer <span aria-hidden="true">×</span>
        </button>
      </div>

      <div className={`dialog-layout ${piece ? "" : "is-exit"}`}>
        {piece && (
          <section className="stage" aria-label="Animation et observation de la vitrine">
            {scene ? (
              <>
                <button type="button" className="glass" onClick={() => play(0)} aria-label={`Rejouer · ${piece.vitrine!.geste}`}>
                  <canvas ref={canvas} role="presentation" />
                </button>
                <div className="scrubber">
                  <label htmlFor="avancement" className="sr-only">
                    Avancement de l’animation
                  </label>
                  <input
                    type="range"
                    id="avancement"
                    min={0}
                    max={100}
                    value={Math.round(progress * 100)}
                    style={{ ["--progress" as string]: `${Math.round(progress * 100)}%` }}
                    onChange={(e) => {
                      stop();
                      setProgress(clamp(Number(e.target.value) / 100));
                    }}
                  />
                </div>
                <div className="stage-steps" role="group" aria-label="Étapes de la vitrine">
                  {piece.vitrine!.etapes.map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      className={`stage-step-btn mono ${step === idx ? "is-on" : ""}`}
                      onClick={() => {
                        stop();
                        setProgress(STEP_TARGETS[idx]);
                      }}
                    >
                      <span>0{idx + 1}</span>
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <div className="console actions">
                  <button type="button" className="button primary" onClick={() => play(0)}>
                    {reduced ? "Voir le résultat" : piece.vitrine!.geste}
                  </button>
                  {!reduced && progress < 1 && (
                    <button type="button" className="button" onClick={() => (playing ? stop() : play(progress))}>
                      {playing ? "Pause" : "Continuer"}
                    </button>
                  )}
                  <SaveButton on={isSaved} onClick={() => toggleSave(piece.id)} />
                </div>
                <div className="scene-note">
                  <p className="mono scene-step">
                    Phase 0{step + 1} · {piece.vitrine!.etapes[step]}
                  </p>
                  <p>{piece.vitrine!.legende}</p>
                </div>
              </>
            ) : (
              <>
                <div
                  className={`glass glass-photo ${photoZoom ? "is-zoomed" : ""}`}
                  style={{ ["--zx" as string]: `${zoomOrigin.x}%`, ["--zy" as string]: `${zoomOrigin.y}%` }}
                  onPointerMove={(e) => {
                    if (!photoZoom) return;
                    const r = e.currentTarget.getBoundingClientRect();
                    setZoomOrigin({
                      x: Math.max(10, Math.min(90, ((e.clientX - r.left) / r.width) * 100)),
                      y: Math.max(10, Math.min(90, ((e.clientY - r.top) / r.height) * 100)),
                    });
                  }}
                >
                  <PieceArt piece={piece} credit />
                </div>
                <div className="console actions">
                  <button
                    type="button"
                    className={`button ${photoZoom ? "primary" : ""}`}
                    aria-pressed={photoZoom}
                    onClick={() => setPhotoZoom((z) => !z)}
                  >
                    {photoZoom ? "Réduire l’image" : "Inspecter ×1.7"}
                  </button>
                  <SaveButton on={isSaved} onClick={() => toggleSave(piece.id)} />
                </div>
              </>
            )}
          </section>
        )}

        <div className="cartel reveal" key={piece?.id ?? "exit"}>
          {piece && room ? (
            <>
              <p className="kicker">
                {piece.year} · {piece.fiction ? "Fiction prospective" : "Archive réelle"}
                {piece.vitrine ? ` · ${piece.vitrine.objet}` : ""}
              </p>
              <h2 id="vitrine-titre" ref={titleRef} tabIndex={-1}>
                {piece.title}
              </h2>
              <p className="story">{piece.text}</p>
              <details open>
                <summary>{piece.question}</summary>
                <p>{piece.complement}</p>
              </details>
              {piece.source && (
                <p className="source">
                  <a href={piece.source.href} target="_blank" rel="noreferrer">
                    Source · {piece.source.label} ↗
                  </a>
                </p>
              )}
              <p className="source">
                <Link href={`/salle/${room.id}${piece.fiction ? "#salle-2046" : `#${piece.id}`}`} onClick={close}>
                  Entrer dans la salle {room.name} →
                </Link>
              </p>
              <nav className="actions" aria-label="Navigation entre les vitrines">
                {index > 0 && (
                  <a className="button" href={hashFor(index - 1, !!voyage)}>
                    ← Précédente
                  </a>
                )}
                <a className="button primary" href={index === len - 1 ? "#transmission" : hashFor(index + 1, !!voyage)}>
                  {index === len - 1 ? "Transmettre un souvenir" : voyage ? "Étape suivante →" : "Vitrine suivante →"}
                </a>
              </nav>
            </>
          ) : (
            <>
              <p className="kicker">Transmission · 2046</p>
              <h2 id="vitrine-titre" ref={titleRef} tabIndex={-1}>
                Quel souvenir garderez-vous ?
              </h2>
              <p className="story">
                Imaginez un objet qui aiderait quelqu’un près de chez vous en 2046. À qui le confieriez-vous ? Quel premier
                geste pourriez-vous faire cette année ?
              </p>
              <div className="actions">
                <Link href="/#carnet" className="button primary" onClick={close}>
                  Ouvrir mon carnet
                </Link>
                <Link href="/#casse-site" className="button" onClick={close}>
                  Jouer à Casse-site
                </Link>
                <Link href="/#aile-2" className="button" onClick={close}>
                  Déposer une création
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

function SaveButton({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="button save" aria-pressed={on} onClick={onClick}>
      {on ? "Dans mon carnet" : "Garder dans mon carnet"}
      <span className="switch" aria-hidden="true" />
    </button>
  );
}
