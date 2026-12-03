"use client";

import Link from "next/link";
import { useState } from "react";
import { rooms, itemsOf, creations, type RoomId } from "@/lib/museum";
import ExhibitImage from "./ExhibitImage";

type Zone = { id: RoomId; x: number; y: number; w: number; h: number };

const zones: Zone[] = [
  { id: "cosmos", x: 30, y: 30, w: 280, h: 330 },
  { id: "matiere", x: 330, y: 210, w: 340, h: 150 },
  { id: "numerique", x: 690, y: 30, w: 280, h: 330 },
  { id: "vivant", x: 30, y: 380, w: 280, h: 290 },
  { id: "planete", x: 690, y: 380, w: 280, h: 290 },
];

// Portes : petits passages entre les salles
const doors = [
  { x: 310, y: 300, w: 20, h: 36, v: true }, // D ↔ A
  { x: 670, y: 300, w: 20, h: 36, v: true }, // D ↔ C
  { x: 482, y: 360, w: 36, h: 20, v: false }, // Hall ↔ D
  { x: 310, y: 505, w: 20, h: 36, v: true }, // Hall ↔ B
  { x: 670, y: 505, w: 20, h: 36, v: true }, // Hall ↔ E
  { x: 482, y: 150, w: 36, h: 60, v: false }, // Faille
];

export default function MuseumMap({ current, compact = false }: { current?: RoomId; compact?: boolean }) {
  const [hover, setHover] = useState<RoomId | "reserve" | null>(null);
  const shown = hover ?? current ?? null;
  const room = rooms.find((r) => r.id === shown);
  const firstWithImg = room ? itemsOf(room.id).find((i) => i.img) ?? itemsOf(room.id)[0] : null;

  const svg = (
    <svg className="map-svg" viewBox="0 0 1000 700" role="group" aria-label="Plan du musée">
      <defs>
        <pattern id="bp" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity="0.07" />
        </pattern>
      </defs>
      <rect width="1000" height="700" fill="url(#bp)" />

      {/* Réserve 2046 */}
      <Link
        href="/#aile-2"
        className={`map-zone map-reserve ${shown === "reserve" ? "is-on" : ""}`}
        onMouseEnter={() => setHover("reserve")}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover("reserve")}
        onBlur={() => setHover(null)}
        aria-label={`Réserve 2046 : ${creations.length} créations imaginées`}
      >
        <rect x={330} y={30} width={340} height={120} />
        <text x={350} y={68} className="map-k">
          ∞ · LA FAILLE
        </text>
        <text x={350} y={118} className="map-name">
          Réserve 2046
        </text>
      </Link>

      {zones.map((z) => {
        const r = rooms.find((x) => x.id === z.id)!;
        const n = itemsOf(z.id).length;
        const on = shown === z.id;
        return (
          <Link
            key={z.id}
            href={`/salle/${z.id}`}
            className={`map-zone ${on ? "is-on" : ""} ${current === z.id ? "is-current" : ""}`}
            style={{ ["--room" as string]: r.color }}
            onMouseEnter={() => setHover(z.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(z.id)}
            onBlur={() => setHover(null)}
            aria-label={`Porte ${r.door}, ${r.name} : ${n} pièces`}
            aria-current={current === z.id ? "page" : undefined}
          >
            <rect x={z.x} y={z.y} width={z.w} height={z.h} />
            <text x={z.x + 20} y={z.y + 40} className="map-k">
              PORTE {r.door} · {n} PIÈCES
            </text>
            <text x={z.x + 20} y={z.y + z.h - 24} className="map-name">
              {r.name}
            </text>
            <text x={z.x + z.w - 20} y={z.y + z.h - 20} className="map-letter" textAnchor="end">
              {r.door}
            </text>
          </Link>
        );
      })}

      {/* Hall d’entrée */}
      <g className="map-hall">
        <rect x={330} y={380} width={340} height={290} />
        <text x={350} y={420} className="map-k">
          HALL D’ENTRÉE
        </text>
        {!current && (
          <g>
            <circle cx={500} cy={560} r={9} className="map-here" />
            <circle cx={500} cy={560} r={9} className="map-here-pulse" />
            <text x={500} y={600} textAnchor="middle" className="map-k">
              VOUS ÊTES ICI
            </text>
          </g>
        )}
        <path d="M480 700 L500 676 L520 700" className="map-entry" />
      </g>

      {doors.map((d, i) => (
        <rect key={i} x={d.x} y={d.y} width={d.w} height={d.h} className={i === 5 ? "map-rift" : "map-door"} />
      ))}

      {/* Repères d’architecte */}
      <g className="map-ticks" aria-hidden="true">
        <path d="M30 690 H330 M30 685 V695 M330 685 V695" />
        <text x={180} y={688} textAnchor="middle" className="map-k">
          20 M
        </text>
      </g>
    </svg>
  );

  if (compact) return <div className="map map-compact">{svg}</div>;

  return (
    <div className="map">
      <div className="map-plan">{svg}</div>
      <aside className="map-panel" aria-live="polite">
        {room && firstWithImg ? (
          <>
            <ExhibitImage item={firstWithImg} credit={false} className="map-panel-img" key={room.id} />
            <p className="mono" style={{ color: room.color }}>
              Porte {room.door} — {room.tagline}
            </p>
            <h3>{room.name}</h3>
            <p>{room.intro}</p>
            <p className="mono map-meta">
              {itemsOf(room.id).length} pièces · {itemsOf(room.id)[0].year}–{itemsOf(room.id).at(-1)!.year} · +{" "}
              {creations.filter((c) => c.room === room.id).length} créations 2046
            </p>
          </>
        ) : shown === "reserve" ? (
          <>
            <p className="mono map-acid">Au-delà de la faille</p>
            <h3>Réserve 2046</h3>
            <p>
              {creations.length} créations rapportées du futur. Elles s’effacent de votre mémoire : allez les voir avant
              qu’il ne soit trop tard.
            </p>
          </>
        ) : (
          <>
            <p className="mono map-acid">Plan du musée</p>
            <h3>5 portes, 1 faille</h3>
            <p>
              Survolez une salle pour la découvrir, cliquez pour y entrer. Chaque porte couvre vingt ans d’innovations
              réelles, de 2006 à 2026, et ce qu’elles pourraient devenir en 2046.
            </p>
            <ul className="map-legend mono">
              {rooms.map((r) => (
                <li key={r.id}>
                  <span style={{ background: r.color }} /> {r.door} · {r.name}
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}
