"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { creationsOf, pieces, rooms, type Piece, type RoomId } from "@/lib/museum";
import { ERA_NAMES, isEra, type Era } from "@/lib/era";
import { strike } from "@/lib/impact";
import type { Engine } from "@/lib/fps3d/engine";
import { EraSwitch, useMuseum } from "./MuseumState";

/** Les 8 vitrines de la galerie : celles de la salle demandée, complétées par les vitrines animées. */
function galleryPieces(room: string): { label: string; list: Piece[] } {
  const animated = pieces.filter((p) => p.vitrine);
  let list: Piece[];
  let label: string;
  if (room === "reserve") {
    list = pieces.filter((p) => p.fiction);
    label = "Réserve 2046";
  } else if (rooms.some((r) => r.id === room)) {
    const id = room as RoomId;
    list = [...pieces.filter((p) => p.room === id && !p.fiction), ...creationsOf(id).map((c) => pieces.find((p) => p.id === c.id)!)];
    label = rooms.find((r) => r.id === id)!.name;
  } else {
    list = animated;
    label = "Hall des vitrines";
  }
  for (const p of animated) if (list.length < 8 && !list.includes(p)) list.push(p);
  return { label, list: list.slice(0, 8) };
}

export default function FpsGallery({ room }: { room: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const { era, setEra, memory, restore, saved, toggleSave } = useMuseum();
  const [{ label, list }] = useState(() => galleryPieces(room));
  const [locked, setLocked] = useState(false);
  const [touchMode, setTouchMode] = useState(false);
  const [started, setStarted] = useState(false);
  const [energy, setEnergy] = useState(100);
  const [target, setTarget] = useState<Piece | null>(null);
  const [scan, setScan] = useState<Piece | null>(null);
  const [toast, setToast] = useState("");
  const [fire, setFire] = useState(false);
  const [failed, setFailed] = useState(false);
  const scanTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const focusPiece = useRef<Piece | null>(null);
  focusPiece.current = target ?? scan;
  const playing = locked || (touchMode && started);

  const say = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }, []);

  // Moteur Three.js, chargé à la demande (aucun coût sur les pages 2D)
  useEffect(() => {
    let alive = true;
    let instance: Engine | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const initial = document.documentElement.dataset.era;
    import("@/lib/fps3d/engine")
      .then(({ createEngine }) => {
        if (!alive || !canvas.current) return;
        instance = createEngine(canvas.current, list, isEra(initial) ? initial : "2026", reduced, {
          onLock: (l) => setLocked(l),
          onTarget: (p) => setTarget(p),
          onEnergy: (e) => setEnergy(e),
          onFire: () => {
            setFire(true);
            setTimeout(() => setFire(false), 90);
          },
          onScan: (p, u, v) => {
            restore();
            strike(p.id, u, v, true);
            setScan(p);
            clearTimeout(scanTimer.current);
            scanTimer.current = setTimeout(() => setScan(null), 4500);
          },
        });
        engine.current = instance;
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      instance?.dispose();
      engine.current = null;
      clearTimeout(scanTimer.current);
      clearTimeout(toastTimer.current);
    };
  }, [list, restore]);

  // Époque : synchronisée en temps réel avec la 3D
  useEffect(() => {
    engine.current?.applyFpsEra(era);
  }, [era]);

  // Raccourcis : 1–4 époque, E cartel, C carnet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if ((e.target as HTMLElement).closest("input, textarea, dialog")) return;
      const map: Record<string, Era> = { "1": "2006", "2": "2015", "3": "2026", "4": "2046" };
      const next = map[e.key];
      if (next) {
        setEra(next);
        say(`Ère ${next} · ${ERA_NAMES[next]}`);
        return;
      }
      const p = focusPiece.current;
      if (!p || !(locked || touchMode)) return;
      if (e.key.toLowerCase() === "e") {
        engine.current?.unlock();
        location.hash = `#piece-${p.id}`;
      }
      if (e.key.toLowerCase() === "c") {
        toggleSave(p.id);
        say(saved.includes(p.id) ? "Retiré du carnet" : "Ajouté au carnet");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setEra, say, toggleSave, saved, locked, touchMode]);

  function start() {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    setStarted(true);
    if (coarse) {
      setTouchMode(true);
      engine.current?.setTouch(true);
    } else {
      engine.current?.lock();
    }
    canvas.current?.focus();
  }

  function pause() {
    setStarted(false);
    engine.current?.setTouch(false);
    engine.current?.unlock();
  }

  // Tactile : glisser pour regarder, boutons pour marcher et tirer
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const held = useRef(new Map<number, string>());
  function updateTouch() {
    const v = [...held.current.values()];
    engine.current?.setTouchMove(Number(v.includes("right")) - Number(v.includes("left")), Number(v.includes("forward")) - Number(v.includes("back")));
    engine.current?.setTrigger(v.includes("fire"));
  }

  const sceneCard = scan ?? target;

  return (
    <main className="fps3d" id="contenu">
      <canvas
        ref={canvas}
        className="fps3d-view"
        tabIndex={0}
        aria-label={`Galerie 3D · ${label}. ZQSD pour se déplacer, souris pour regarder, clic pour tirer au laser, 1 à 4 pour changer d’époque, Échap pour quitter.`}
        onPointerDown={(e) => {
          if (!touchMode || e.pointerType !== "touch") return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          engine.current?.lookBy(e.clientX - d.x, e.clientY - d.y);
          d.x = e.clientX;
          d.y = e.clientY;
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <noscript>
        <div className="fps3d-noscript">
          <p>
            La galerie 3D demande JavaScript et WebGL. <a href="/">Revenir au musée</a>.
          </p>
        </div>
      </noscript>

      {/* HUD : il hérite du thème html[data-era] */}
      <div className="hud" aria-hidden={!playing}>
        <div className="hud-tl">
          <span className="hud-chip hud-era">
            Ère {era} · {ERA_NAMES[era]}
          </span>
          <span className="hud-chip hud-room">Galerie 3D · {label}</span>
        </div>
        <div className="hud-tr">
          <span className="hud-chip">Mémoire 2046 : {memory}%</span>
        </div>
        {playing && (
          <>
            <div className={`reticle ${target ? "is-target" : ""} ${fire ? "is-fire" : ""}`}>
              <svg viewBox="-32 -32 64 64" fill="none" stroke="currentColor" strokeWidth="1.6">
                <line x1="-26" y1="0" x2="-9" y2="0" />
                <line x1="9" y1="0" x2="26" y2="0" />
                <line x1="0" y1="-26" x2="0" y2="-9" />
                <line x1="0" y1="9" x2="0" y2="26" />
                <circle r="1.6" fill="currentColor" stroke="none" />
                {target && <circle r="15" strokeDasharray="4 5" />}
              </svg>
            </div>
            {sceneCard && (
              <div className="hud-scan">
                <div className="hud-chip">
                  <small>
                    {scan ? "Scan terminé" : "Vitrine"} · {sceneCard.year} · {sceneCard.fiction ? "Fiction" : "Archive réelle"}
                  </small>
                  <strong>{sceneCard.title}</strong>
                  <span>
                    E · cartel | C · {saved.includes(sceneCard.id) ? "retirer du carnet" : "garder au carnet"}
                  </span>
                </div>
              </div>
            )}
            {toast && (
              <div className="hud-toast">
                <span className="hud-chip" role="status">
                  {toast}
                </span>
              </div>
            )}
            <p className="hud-bl">
              ZQSD <b>· déplacer</b> | clic <b>· laser</b> | 1-4 <b>· époque</b> | Esc <b>· quitter</b>
            </p>
          </>
        )}
        <div className="hud-br">
          Énergie {energy}%
          <div className={`hud-energy ${energy < 25 ? "is-low" : ""}`}>
            <span style={{ transform: `scaleX(${energy / 100})` }} />
          </div>
          <svg className="hud-wave" viewBox="0 0 160 24" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 12 C10 2 20 2 30 12 S50 22 60 12 S80 2 90 12 S110 22 120 12 S140 2 160 12" style={{ strokeDasharray: 200, strokeDashoffset: 200 - energy * 2 }} />
          </svg>
        </div>
      </div>

      <div className={`fps3d-touch ${touchMode && started ? "is-on" : ""}`}>
        <div
          onPointerDown={(e) => {
            const b = (e.target as HTMLElement).closest<HTMLElement>("[data-move]");
            if (!b) return;
            b.setPointerCapture(e.pointerId);
            held.current.set(e.pointerId, b.dataset.move!);
            updateTouch();
          }}
          onPointerUp={(e) => {
            held.current.delete(e.pointerId);
            updateTouch();
          }}
          onPointerCancel={(e) => {
            held.current.delete(e.pointerId);
            updateTouch();
          }}
        >
          {[
            ["forward", "↑", "Avancer"],
            ["left", "←", "Gauche"],
            ["back", "↓", "Reculer"],
            ["right", "→", "Droite"],
          ].map(([k, l, n]) => (
            <button key={k} type="button" data-move={k} aria-label={n}>
              {l}
            </button>
          ))}
        </div>
        <button
          type="button"
          data-move="fire"
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            held.current.set(e.pointerId, "fire");
            updateTouch();
          }}
          onPointerUp={(e) => {
            held.current.delete(e.pointerId);
            updateTouch();
          }}
        >
          Laser
        </button>
      </div>

      {!playing && (
        <section className="fps3d-panel" aria-labelledby="fps3d-titre">
          <p className="kicker">Mode FPS 3D · {label}</p>
          <h1 id="fps3d-titre">{started ? "Pause" : "La galerie en trois dimensions"}</h1>
          {failed ? (
            <p>Ce navigateur ne peut pas afficher la galerie 3D (WebGL indisponible). La version classique reste accessible.</p>
          ) : (
            <p>
              Huit vitrines, le nœud de mémoire au fond de l’allée. Tirez au laser sur une vitrine pour la scanner : votre
              mémoire 2046 remonte et la trace apparaît aussi sur le site.
            </p>
          )}
          <dl className="fps3d-keys">
            <dt>ZQSD</dt>
            <dd>se déplacer (WASD et flèches aussi)</dd>
            <dt>Souris</dt>
            <dd>regarder · clic pour tirer</dd>
            <dt>1 · 2 · 3 · 4</dt>
            <dd>époques 2006 · 2015 · 2026 · 2046</dd>
            <dt>E · C</dt>
            <dd>ouvrir le cartel · garder au carnet</dd>
            <dt>Échap</dt>
            <dd>libérer la souris</dd>
          </dl>
          <EraSwitch />
          <div className="actions">
            {!failed && (
              <button type="button" className="button primary" onClick={start}>
                {started ? "Reprendre" : "Entrer dans la galerie"}
              </button>
            )}
            <Link className="button" href={room === "hall" || room === "reserve" ? "/" : `/salle/${room}`}>
              Retour au musée 2D
            </Link>
          </div>
          <p className="atelier-note">
            <Link href={`/fps/classique${room !== "hall" ? `?salle=${room}` : ""}`}>Version classique (casse-site en raycasting)</Link>
          </p>
        </section>
      )}
      {touchMode && started && (
        <button type="button" className="button fps3d-pause" onClick={pause} style={{ position: "absolute", top: "4.2rem", right: "1rem" }}>
          Pause
        </button>
      )}
    </main>
  );
}
