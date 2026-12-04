"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { pieces, roomById, type Piece } from "@/lib/museum";

const MIN_YEAR = 2006;
const MAX_YEAR = 2046;
const SPAN = MAX_YEAR - MIN_YEAR;

type SpherePoint = {
  x: number;
  y: number;
  z: number;
  land: boolean;
  lat: number;
  lon: number;
};

/** Masque continental stylisé (latitude/longitude en radians) pour dessiner les masses terrestres en nuage de points. */
function isContinent(lat: number, lon: number): boolean {
  const degLat = (lat * 180) / Math.PI;
  const degLon = (lon * 180) / Math.PI;
  // Amérique du Nord
  if (degLon > -135 && degLon < -55 && degLat > 15 && degLat < 68) {
    return Math.sin(degLon * 0.09) + Math.cos(degLat * 0.08) > 0.15;
  }
  // Amérique du Sud
  if (degLon > -80 && degLon < -35 && degLat > -52 && degLat < 12) {
    return Math.hypot((degLon + 58) / 18, (degLat + 18) / 28) < 1.05;
  }
  // Europe & Afrique
  if (degLon > -16 && degLon < 52 && degLat > -34 && degLat < 66) {
    const inEurope = degLat > 36 && degLon > -10 && degLon < 42;
    const inAfrica = degLat <= 35 && degLat > -34 && Math.hypot((degLon - 18) / 26, (degLat - 3) / 34) < 1;
    return inEurope || inAfrica;
  }
  // Asie
  if (degLon >= 45 && degLon < 145 && degLat > 6 && degLat < 72) {
    return Math.hypot((degLon - 95) / 48, (degLat - 38) / 30) < 1.08;
  }
  // Australie / Océanie
  if (degLon > 112 && degLon < 154 && degLat > -42 && degLat < -12) {
    return Math.hypot((degLon - 134) / 20, (degLat + 25) / 13) < 1;
  }
  // Pôle Sud
  if (degLat < -72) return true;
  return false;
}

function buildGlobePoints(count: number): SpherePoint[] {
  const pts: SpherePoint[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const lat = Math.asin(y);
    const lon = Math.atan2(z, x);
    pts.push({ x, y, z, land: isContinent(lat, lon), lat, lon });
  }
  return pts;
}

function closestPiecesForYear(year: number): Piece[] {
  return [...pieces]
    .sort((a, b) => {
      const da = Math.abs(a.year - year);
      const db = Math.abs(b.year - year);
      if (da !== db) return da - db;
      return (b.vitrine ? 1 : 0) - (a.vitrine ? 1 : 0);
    })
    .slice(0, 3);
}

/**
 * Globe terrestre chronologique en nuage de points (2006 ↔ 2046).
 * Glisser vers la droite avance vers 2046, glisser vers la gauche revient vers 2006,
 * et met en focus les innovations et découvertes de l'époque active.
 */
export default function TimeGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [yearFloat, setYearFloat] = useState(2026);
  const activeYear = Math.round(yearFloat);
  const focusList = useMemo(() => closestPiecesForYear(activeYear), [activeYear]);
  const primary = focusList[0] ?? pieces[0];
  const primaryRoom = roomById(primary.room);

  const stateRef = useRef({
    yaw: 0.65,
    pitch: 0.24,
    velYaw: 0.14,
    yearFloat: 2026,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  stateRef.current.yearFloat = yearFloat;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const points = buildGlobePoints(820);
    // Repères de découvertes sur la sphère
    const beacons = [
      { lat: 0.6, lon: -1.6, shift: 0 },
      { lat: 0.85, lon: 0.05, shift: 1.2 },
      { lat: 0.35, lon: 1.9, shift: 2.5 },
      { lat: -0.45, lon: -1.0, shift: 3.7 },
      { lat: -0.3, lon: 2.3, shift: 4.9 },
    ];

    let raf = 0;
    let last = performance.now();
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, canvas.clientWidth);
      const h = Math.max(180, canvas.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      const st = stateRef.current;
      if (!st.dragging) {
        st.yaw += st.velYaw * dt;
        // Laisse une rotation douce de croisière tout en conservant l'inertie du lancer
        st.velYaw += (0.14 - st.velYaw) * Math.min(1, dt * 2.5);
      }

      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 310;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const R = Math.min(w, h) * 0.36;

      // Évolution de couleur entre 2006 (Bleu #38bdf8), 2026 (Indigo #818cf8) et 2046 (Violet #a855f7)
      const tEra = Math.max(0, Math.min(1, (st.yearFloat - MIN_YEAR) / SPAN));
      const hue = Math.round(198 + tEra * 76); // 198 (cyan/blue) -> 274 (violet)
      const accentHue = tEra > 0.65 ? 280 : tEra < 0.35 ? 196 : 245;

      ctx.clearRect(0, 0, w, h);

      // Grille technique discrète façon maquette
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 10);
      ctx.lineTo(cx, h - 10);
      ctx.moveTo(16, cy);
      ctx.lineTo(w - 16, cy);
      ctx.stroke();

      // Halo central doux
      const glow = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 1.45);
      glow.addColorStop(0, `hsla(${hue}, 90%, 62%, 0.2)`);
      glow.addColorStop(0.55, `hsla(${accentHue}, 85%, 58%, 0.08)`);
      glow.addColorStop(1, "rgba(7, 11, 20, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Anneaux orbitaux inclinés (clin d'œil à l'image de référence)
      ctx.save();
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = `hsla(${hue}, 88%, 72%, ${i === 0 ? 0.28 : 0.16})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, R * (1.28 + i * 0.15), R * (0.38 + i * 0.08), -0.18 + i * 0.1, 0, Math.PI * 2);
        ctx.stroke();
        const satAngle = time * (0.55 - i * 0.2) + tEra * 4 + i * 2.2;
        const sx = cx + Math.cos(satAngle) * R * (1.28 + i * 0.15) * Math.cos(-0.18 + i * 0.1) - Math.sin(satAngle) * R * (0.38 + i * 0.08) * Math.sin(-0.18 + i * 0.1);
        const sy = cy + Math.cos(satAngle) * R * (1.28 + i * 0.15) * Math.sin(-0.18 + i * 0.1) + Math.sin(satAngle) * R * (0.38 + i * 0.08) * Math.cos(-0.18 + i * 0.1);
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(sx, sy, i === 0 ? 3 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const cosY = Math.cos(st.yaw);
      const sinY = Math.sin(st.yaw);
      const cosP = Math.cos(st.pitch);
      const sinP = Math.sin(st.pitch);

      // Projection 3D -> 2D des points du globe
      ctx.save();
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        // Rotation Y (yaw)
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        // Rotation X (pitch)
        const y2 = p.y * cosP - z1 * sinP;
        const z2 = p.y * sinP + z1 * cosP;

        const depth = (z2 + 1) * 0.5; // 0 (arrière) -> 1 (avant)
        if (depth < 0.12 && !p.land) continue;

        const scale = 0.85 + depth * 0.24;
        const px = cx + x1 * R * scale;
        const py = cy - y2 * R * scale;

        if (p.land) {
          const alpha = 0.16 + depth * 0.78;
          const lightness = 56 + depth * 28;
          ctx.fillStyle = `hsla(${hue}, 92%, ${lightness}%, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.1 + depth * 1.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `hsla(${hue}, 65%, 70%, ${0.06 + depth * 0.18})`;
          ctx.fillRect(px, py, 1.1, 1.1);
        }
      }

      // Balises lumineuses des découvertes sur le globe
      for (let b = 0; b < beacons.length; b++) {
        const bk = beacons[b];
        const lon = bk.lon + tEra * 1.5;
        const bx0 = Math.cos(bk.lat) * Math.cos(lon);
        const by0 = Math.sin(bk.lat);
        const bz0 = Math.cos(bk.lat) * Math.sin(lon);
        const x1 = bx0 * cosY - bz0 * sinY;
        const z1 = bx0 * sinY + bz0 * cosY;
        const y2 = by0 * cosP - z1 * sinP;
        const z2 = by0 * sinP + z1 * cosP;
        if (z2 < 0.05) continue;
        const px = cx + x1 * R * (0.85 + ((z2 + 1) * 0.5) * 0.24);
        const py = cy - y2 * R * (0.85 + ((z2 + 1) * 0.5) * 0.24);
        const pulse = 3.5 + Math.sin(time * 4 + bk.shift) * 2.5;
        ctx.strokeStyle = b === 0 ? "#f43f5e" : "#f8fafc";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(px, py, pulse + 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = b === 0 ? "#f43f5e" : "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const shiftYear = (delta: number) => {
    setYearFloat((y) => Math.max(MIN_YEAR, Math.min(MAX_YEAR, y + delta)));
  };

  return (
    <figure className="globe-panel" aria-label="Globe terrestre chronologique interactif de 2006 à 2046">
      <div
        className="globe-stage"
        role="slider"
        tabIndex={0}
        aria-valuemin={MIN_YEAR}
        aria-valuemax={MAX_YEAR}
        aria-valuenow={activeYear}
        aria-label={`Globe chronologique réglé sur ${activeYear}. Glissez à gauche vers 2006 ou à droite vers 2046, ou utilisez les flèches gauche et droite.`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            stateRef.current.yaw += 0.28;
            shiftYear(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            stateRef.current.yaw -= 0.28;
            shiftYear(-1);
          }
        }}
        onPointerDown={(e) => {
          stateRef.current.dragging = true;
          stateRef.current.lastX = e.clientX;
          stateRef.current.lastY = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const st = stateRef.current;
          if (!st.dragging) return;
          const dx = e.clientX - st.lastX;
          const dy = e.clientY - st.lastY;
          st.lastX = e.clientX;
          st.lastY = e.clientY;
          // Tourner vers la droite (+) rapproche de 2046, vers la gauche (-) rapproche de 2006
          st.yaw += dx * 0.011;
          st.velYaw = dx * 0.14;
          st.pitch = Math.max(-0.75, Math.min(0.75, st.pitch + dy * 0.008));
          setYearFloat((prev) => Math.max(MIN_YEAR, Math.min(MAX_YEAR, prev + dx * 0.11)));
        }}
        onPointerUp={() => (stateRef.current.dragging = false)}
        onPointerCancel={() => (stateRef.current.dragging = false)}
      >
        <canvas ref={canvasRef} className="globe-canvas" />
        <span className="globe-year-badge mono">{activeYear}</span>
        <span className="globe-hint mono">← 2006 · Glisser le globe · 2046 →</span>
      </div>

      <div className="globe-slider-row">
        <span className="mono">2006</span>
        <input
          type="range"
          min={MIN_YEAR}
          max={MAX_YEAR}
          step={1}
          value={activeYear}
          aria-label="Année du globe chronologique"
          onChange={(e) => {
            const next = Number(e.target.value);
            stateRef.current.yaw += (next - yearFloat) * 0.16;
            setYearFloat(next);
          }}
        />
        <span className="mono">2046</span>
      </div>

      <figcaption className="globe-focus">
        <div className="globe-focus-head">
          <span className="mono" style={{ color: primaryRoom.color }}>
            {primary.year} · {primary.fiction ? "Futur 2046" : `Porte ${primaryRoom.door} · ${primaryRoom.name}`}
          </span>
          <a href={`#piece-${primary.id}`} className="globe-open mono">
            Ouvrir la vitrine →
          </a>
        </div>
        <strong>{primary.title}</strong>
        <p>{primary.text}</p>
        <div className="globe-pills">
          {focusList.map((p) => (
            <a
              key={p.id}
              href={`#piece-${p.id}`}
              className={`globe-pill mono ${p.id === primary.id ? "is-on" : ""}`}
            >
              {p.year} · {p.title}
            </a>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
