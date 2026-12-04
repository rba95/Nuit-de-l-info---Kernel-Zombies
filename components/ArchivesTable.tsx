"use client";

import { useEffect, useRef, useState } from "react";
import { ARCHIVE_QUESTION, ARCHIVE_SOURCE_NOTE, getArchiveDossiers, type ResolvedArchive } from "@/lib/archives";
import { paintScene } from "@/lib/scenes";
import { useMuseum } from "./MuseumState";
import PieceArt from "./PieceArt";

type ToolMode = "loupe" | "diptyque" | "annotations";

function MagnifierStage({
  item,
  zoomPos,
  zoomLevel,
}: {
  item: ResolvedArchive;
  zoomPos: { x: number; y: number };
  zoomLevel: number;
}) {
  const baseCanvas = useRef<HTMLCanvasElement>(null);
  const lensCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const scene = item.piece.vitrine?.scene;
    if (!scene) return;
    if (baseCanvas.current) paintScene(baseCanvas.current, scene, 1, false);
    if (lensCanvas.current) paintScene(lensCanvas.current, scene, 1, false);
  }, [item]);

  const innerStyle = {
    transform: `scale(${zoomLevel})`,
    transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
  };

  return (
    <div className="archive-loupe-stage">
      {item.piece.vitrine ? (
        <canvas ref={baseCanvas} className="archive-loupe-canvas" aria-hidden="true" />
      ) : (
        item.piece.img && <img src={item.piece.img.src} alt={item.piece.title} className="archive-loupe-img-base" />
      )}

      {/* Vraie lentille optique circulaire : copie agrandie centrée sur (zoomPos.x, zoomPos.y) */}
      <div
        className="archive-loupe-lens"
        style={{ left: `${zoomPos.x}%`, top: `${zoomPos.y}%` }}
        aria-hidden="true"
      >
        <div className="archive-loupe-lens-inner" style={innerStyle}>
          {item.piece.vitrine ? (
            <canvas ref={lensCanvas} className="archive-loupe-canvas" />
          ) : (
            item.piece.img && <img src={item.piece.img.src} alt="" className="archive-loupe-img-base" />
          )}
        </div>
        <span className="archive-loupe-tag">×{zoomLevel.toFixed(1)}</span>
      </div>
    </div>
  );
}

export default function ArchivesTable() {
  const dossiers = useRef<ResolvedArchive[]>(getArchiveDossiers()).current;
  const [selectedId, setSelectedId] = useState(dossiers[0]?.pieceId ?? "stardust");
  const [opened, setOpened] = useState(false);
  const [tool, setTool] = useState<ToolMode>("loupe");
  const [activeAnno, setActiveAnno] = useState<string | null>(null);
  const [discoveredAnnos, setDiscoveredAnnos] = useState<Record<string, string[]>>({});
  const [zoomPos, setZoomPos] = useState({ x: 52, y: 48 });
  const [zoomLevel, setZoomLevel] = useState(2.2);
  const [splitPct, setSplitPct] = useState(50);
  const { saved, toggleSave, restore } = useMuseum();

  const current = dossiers.find((d) => d.pieceId === selectedId) ?? dossiers[0];
  if (!current) return null;

  const isSaved = saved.includes(current.piece.id);
  const currentAnno = current.annotations.find((a) => a.id === activeAnno) ?? current.annotations[0];
  const foundHere = discoveredAnnos[current.pieceId] ?? [];
  const allFound = foundHere.length >= current.annotations.length;

  function markAnnotation(pieceId: string, annoId: string) {
    setActiveAnno(annoId);
    setDiscoveredAnnos((prev) => {
      const list = prev[pieceId] ?? [];
      if (list.includes(annoId)) return prev;
      const nextList = [...list, annoId];
      if (nextList.length >= 3) restore();
      return { ...prev, [pieceId]: nextList };
    });
  }

  function openDesk(id: string) {
    const next = dossiers.find((d) => d.pieceId === id);
    setSelectedId(id);
    setOpened(true);
    setTool("loupe");
    if (next) {
      setZoomPos({ x: next.magnifier.focusX, y: next.magnifier.focusY });
      if (next.annotations[0]) markAnnotation(id, next.annotations[0].id);
    }
    restore();
  }

  return (
    <section className="archives-section corners" id="archives" aria-labelledby="titre-archives">
      <div className="archives-header">
        <div>
          <p className="kicker">Archives de l’humanité · Table de consultation</p>
          <h2 id="titre-archives">
            Observer, réparer, <em>transmettre</em>
          </h2>
          <p className="archives-question">{ARCHIVE_QUESTION}</p>
          <p className="archives-source-note mono">{ARCHIVE_SOURCE_NOTE}</p>
        </div>

        <div className="archives-index" role="tablist" aria-label="Dossiers de la table d’archives">
          {dossiers.map((d, idx) => {
            const count = (discoveredAnnos[d.pieceId] ?? []).length;
            return (
              <button
                key={d.pieceId}
                type="button"
                role="tab"
                aria-selected={d.pieceId === current.pieceId}
                className={`archive-tab ${d.pieceId === current.pieceId ? "is-active" : ""}`}
                onClick={() => {
                  setSelectedId(d.pieceId);
                  setZoomPos({ x: d.magnifier.focusX, y: d.magnifier.focusY });
                  setActiveAnno(d.annotations[0]?.id ?? null);
                  restore();
                }}
              >
                <span className="mono">
                  0{idx + 1} · {d.piece.year} {count >= d.annotations.length ? "· ✓" : ""}
                </span>
                <strong>{d.piece.title}</strong>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table de consultation : une pièce occupe le premier plan */}
      <article className="archive-desk corners" aria-label={`Dossier ${current.piece.title}`}>
        <div className="archive-desk-plate">
          <div className="archive-plate-meta mono">
            <span>{current.cote}</span>
            <span>{current.exactDate}</span>
          </div>
          <button
            type="button"
            className="archive-plate-media archive-plate-trigger"
            onClick={() => openDesk(current.pieceId)}
            aria-label={`Examiner ${current.piece.title} à la loupe`}
          >
            <PieceArt piece={current.piece} className="archive-plate-art" />
            <span className="archive-plate-pill mono">Cliquer pour examiner à la loupe →</span>
          </button>
          <p className="archive-plate-credit mono">{current.attribution}</p>
        </div>

        <div className="archive-desk-cartel">
          <p className="kicker">Pièce au premier plan · {current.piece.year}</p>
          <h3>{current.piece.title}</h3>
          <p className="archive-cartel-lead">{current.piece.text}</p>
          <div className="archive-detail-box">
            <span className="mono">À examiner</span>
            <p>{current.detailPrompt}</p>
            <p className="archive-explain">{current.explain}</p>
          </div>

          <div className="archive-desk-actions">
            <button type="button" className="button primary" onClick={() => openDesk(current.pieceId)}>
              {opened ? "Table d’examen ouverte" : "Ouvrir sur la table d’examen"}
            </button>
            <button
              type="button"
              className={`button ${isSaved ? "is-saved" : ""}`}
              aria-pressed={isSaved}
              onClick={() => toggleSave(current.piece.id)}
            >
              {isSaved ? "Gardé dans mon carnet ✓" : "Garder au carnet"}
            </button>
            <a className="button" href={`#piece-${current.pieceId}`}>
              Vitrine animée
            </a>
          </div>
        </div>
      </article>

      {/* Vue d'examen approfondi : Loupe optique / Comparateur 2046 / Annotations */}
      {opened && (
        <div className="archive-drawer" role="region" aria-label={`Examen de ${current.piece.title}`}>
          <div className="archive-drawer-bar">
            <div className="archive-tools" role="tablist" aria-label="Outils d’examen">
              <button
                type="button"
                role="tab"
                aria-selected={tool === "loupe"}
                className={tool === "loupe" ? "is-on" : ""}
                onClick={() => setTool("loupe")}
              >
                1 · Loupe optique (×{zoomLevel.toFixed(1)})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tool === "diptyque"}
                className={tool === "diptyque" ? "is-on" : ""}
                onClick={() => setTool("diptyque")}
              >
                2 · Comparateur 2046
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tool === "annotations"}
                className={tool === "annotations" ? "is-on" : ""}
                onClick={() => setTool("annotations")}
              >
                3 · Annotations ({foundHere.length}/{current.annotations.length})
              </button>
            </div>
            <button type="button" className="archive-close" onClick={() => setOpened(false)}>
              ← Retour à la visite
            </button>
          </div>

          {tool === "loupe" && (
            <div className="archive-tool-grid">
              <div
                className="archive-loupe-box"
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(10, Math.min(90, ((e.clientX - r.left) / r.width) * 100));
                  const y = Math.max(10, Math.min(90, ((e.clientY - r.top) / r.height) * 100));
                  setZoomPos({ x, y });
                }}
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(10, Math.min(90, ((e.clientX - r.left) / r.width) * 100));
                  const y = Math.max(10, Math.min(90, ((e.clientY - r.top) / r.height) * 100));
                  setZoomPos({ x, y });
                }}
              >
                <MagnifierStage item={current} zoomPos={zoomPos} zoomLevel={zoomLevel} />
              </div>
              <div className="archive-tool-info">
                <p className="mono">Loupe optique · {current.cote}</p>
                <h4>{current.magnifier.title}</h4>
                <p>{current.magnifier.caption}</p>
                <label className="archive-zoom-control mono">
                  Grossissement ×{zoomLevel.toFixed(1)}
                  <input
                    type="range"
                    min="1.5"
                    max="3.2"
                    step="0.1"
                    value={zoomLevel}
                    onChange={(e) => setZoomLevel(Number(e.target.value))}
                  />
                </label>
                <div className="archive-focus-presets">
                  <button
                    type="button"
                    className="pill"
                    onClick={() => setZoomPos({ x: current.magnifier.focusX, y: current.magnifier.focusY })}
                  >
                    Recentrer sur le détail clé
                  </button>
                  <button type="button" className="pill" onClick={() => setZoomPos({ x: 28, y: 36 })}>
                    Bord gauche
                  </button>
                  <button type="button" className="pill" onClick={() => setZoomPos({ x: 74, y: 64 })}>
                    Bord droit
                  </button>
                </div>
                {current.piece.source && (
                  <p className="archive-primary-link mono">
                    Source vérifiable :{" "}
                    <a href={current.piece.source.href} target="_blank" rel="noreferrer">
                      {current.piece.source.label} ↗
                    </a>
                  </p>
                )}
              </div>
            </div>
          )}

          {tool === "diptyque" && (
            <div className="archive-diptyque-wrap">
              <div className="archive-compare-stage">
                <div className="archive-compare-layer">
                  <PieceArt piece={current.futurePiece} className="archive-compare-art" />
                  <span className="archive-compare-badge is-future mono">
                    {current.futurePiece.year} · {current.futurePiece.title}
                  </span>
                </div>
                <div className="archive-compare-layer is-top" style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}>
                  <PieceArt piece={current.piece} className="archive-compare-art" />
                  <span className="archive-compare-badge mono">
                    {current.exactDate} · {current.piece.title}
                  </span>
                </div>
                <div className="archive-compare-divider" style={{ left: `${splitPct}%` }} aria-hidden="true">
                  <span>↔</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="95"
                  value={splitPct}
                  aria-label="Balayer entre l’archive réelle et son écho 2046"
                  className="archive-compare-range"
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                />
              </div>

              <div className="archive-diptyque">
                <div className="archive-diptyque-card">
                  <span className="mono">Archive réelle · {current.exactDate}</span>
                  <h4>{current.piece.title}</h4>
                  <p>{current.piece.text}</p>
                </div>
                <div className="archive-diptyque-bridge">
                  <span className="mono">2026 → 2046</span>
                  <p>{current.futureNote}</p>
                </div>
                <div className="archive-diptyque-card is-future">
                  <span className="mono">Écho imaginé · {current.futurePiece.year}</span>
                  <h4>{current.futurePiece.title}</h4>
                  <p>{current.futurePiece.text}</p>
                </div>
              </div>
            </div>
          )}

          {tool === "annotations" && (
            <div className="archive-tool-grid">
              <div className="archive-anno-stage">
                <PieceArt piece={current.piece} className="archive-anno-art" />
                {current.annotations.map((a, idx) => {
                  const isFound = foundHere.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      className={`archive-pin ${currentAnno?.id === a.id ? "is-on" : ""} ${isFound ? "is-found" : ""}`}
                      style={{ left: `${a.x}%`, top: `${a.y}%` }}
                      onClick={() => markAnnotation(current.pieceId, a.id)}
                      aria-label={`Annotation ${idx + 1} : ${a.title}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="archive-tool-info">
                <p className="mono">
                  Annotations d’archiviste · {foundHere.length}/{current.annotations.length}{" "}
                  {allFound ? "· Dossier expertisé ✓" : ""}
                </p>
                {currentAnno && (
                  <>
                    <h4>{currentAnno.title}</h4>
                    <p>{currentAnno.detail}</p>
                  </>
                )}
                <ol className="archive-anno-list">
                  {current.annotations.map((a, idx) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        className={currentAnno?.id === a.id ? "is-on" : ""}
                        onClick={() => markAnnotation(current.pieceId, a.id)}
                      >
                        <span className="mono">0{idx + 1}</span>
                        <span>{a.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          <div className="archive-mobile-back">
            <button type="button" className="button primary" onClick={() => setOpened(false)}>
              ← Retour à la visite
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
