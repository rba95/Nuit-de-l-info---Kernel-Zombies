"use client";

import { useEffect, useRef } from "react";
import { paintScene } from "@/lib/scenes";
import { items, roomById, type Piece } from "@/lib/museum";
import ExhibitImage from "./ExhibitImage";
import GenArt from "./GenArt";

/** Vignette d’une pièce : scène Canvas de Rayane si elle existe, sinon photo d’archive, sinon visuel génératif. */
export default function PieceArt({ piece, className = "", credit = false }: { piece: Piece; className?: string; credit?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = piece.vitrine?.scene;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !scene) return;
    const paint = () => paintScene(canvas, scene, 1, true);
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [scene]);

  const color = roomById(piece.room).color;

  if (scene)
    return (
      <div className={`art art-scene ${className}`} style={{ ["--room" as string]: color }}>
        <canvas ref={ref} role="presentation" />
      </div>
    );

  const item = items.find((i) => i.id === piece.id);
  if (item) return <ExhibitImage item={item} credit={credit} className={`art ${className}`} />;

  return (
    <div className={`art art-gen ${className}`}>
      <GenArt seed={piece.id} color={color} label={`${piece.fiction ? "FICTION" : "ARCHIVE"} · ${piece.year}`} />
    </div>
  );
}
