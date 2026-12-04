"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { pieceById, pieces, type Piece } from "@/lib/museum";
import { paintScene } from "@/lib/scenes";
import { useMuseum } from "./MuseumState";
import type { RemoteEvent } from '@/lib/remote-events';

type CasseBrick = {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  color: string;
  hp: number;
  maxHp: number;
  kind: string;
  volatile?: boolean;
};

type CasseGameInstance = {
  width: number;
  height: number;
  mode: "arcade" | "detente";
  score: number;
  lives: number;
  level: number;
  combo: number;
  maxCombo: number;
  charge: number;
  destroyed: number;
  remaining: number;
  total: number;
  progress: number;
  state: "ready" | "running" | "paused" | "between" | "won" | "lost";
  paddle: { x: number; y: number; width: number; height: number };
  balls: { x: number; y: number; vx: number; vy: number; radius: number; trail: { x: number; y: number }[] }[];
  drops: { x: number; y: number; type: "wide" | "multi" | "slow" }[];
  bricks: CasseBrick[];
  effects: { wide: number; slow: number };
  drain: () => { type: string; [k: string]: unknown }[];
  launch: () => boolean;
  aim: (x: number) => void;
  pause: () => boolean;
  resume: () => boolean;
  nextLevel: () => boolean;
  pulse: () => boolean;
  step: (dt: number, direction?: number) => void;
};

declare global {
  interface Window {
    CasseSiteEngine?: {
      Game: new (
        source: {
          brand: string;
          title: string;
          navigation: string[];
          footer: string;
          exhibits: { annee: number; objet: string; nature: string; salle: string; couleur: string }[];
          code: string[];
        },
        options?: { mode?: "arcade" | "detente"; height?: number },
      ) => CasseGameInstance;
    };
  }
}

const ARCHIVE_IDS = ["webb", "stardust", "paris", "trou-noir", "solar-impulse", "refuges", "pluie", "passeport"];
const POOL_PARTICLES = 80;
const POOL_RINGS = 10;

type Particle = { active: boolean; x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string };
type Ring = { active: boolean; x: number; y: number; r: number; maxR: number; life: number; color: string };

export default function CasseSite() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<CasseGameInstance | null>(null);
  const rafRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const particlesRef = useRef<Particle[]>(
    Array.from({ length: POOL_PARTICLES }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.4, size: 3, color: "#deff89" })),
  );
  const ringsRef = useRef<Ring[]>(
    Array.from({ length: POOL_RINGS }, () => ({ active: false, x: 0, y: 0, r: 10, maxR: 120, life: 0, color: "#e2b45a" })),
  );
  const keysRef = useRef({ left: false, right: false });
  const shakeRef = useRef(0);

  const [engineReady, setEngineReady] = useState(false);
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState<"arcade" | "detente">("arcade");
  const [muted, setMuted] = useState(false);
  const [archiveIdx, setArchiveIdx] = useState(0);
  const [hud, setHud] = useState({
    score: 0,
    lives: 3,
    level: 1,
    combo: 0,
    charge: 0,
    progress: 0,
    state: "ready" as CasseGameInstance["state"],
    message: "Faites rebondir la balle pour démolir la mise en page et révéler l’archive cachée dessous.",
  });

  const { saved, toggleSave, restore } = useMuseum();
  const hiddenPiece: Piece = pieceById(ARCHIVE_IDS[archiveIdx % ARCHIVE_IDS.length]) ?? pieces[0];
  const isSaved = saved.includes(hiddenPiece.id);

  useEffect(() => {
    if (typeof window !== "undefined" && window.CasseSiteEngine) setEngineReady(true);
  }, []);

  const paintHiddenBackground = useCallback((piece: Piece) => {
    if (!bgCanvasRef.current) {
      bgCanvasRef.current = document.createElement("canvas");
      bgCanvasRef.current.width = 480;
      bgCanvasRef.current.height = 360;
    }
    const bg = bgCanvasRef.current;
    const g = bg.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, bg.width, bg.height);
    if (piece.vitrine) {
      paintScene(bg, piece.vitrine.scene, 1, true);
    } else {
      g.fillStyle = "#171622";
      g.fillRect(0, 0, bg.width, bg.height);
    }
  }, []);

  const playTone = useCallback(
    (startHz: number, endHz: number, duration: number, type: OscillatorType, volume: number) => {
      if (muted) return;
      try {
        const ctx = (audioRef.current ||= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)());
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime;
        osc.type = type;
        osc.frequency.setValueAtTime(startHz, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), t + duration);
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(t + duration);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      } catch {}
    },
    [muted],
  );

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number) => {
    const pool = particlesRef.current;
    let spawned = 0;
    for (let i = 0; i < pool.length && spawned < count; i++) {
      const p = pool[i];
      if (p.active) continue;
      const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.6;
      const spd = 80 + Math.random() * 200;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 40;
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.22;
      p.size = 2.5 + Math.random() * 3.5;
      p.color = color;
      spawned++;
    }
  }, []);

  const spawnRing = useCallback((x: number, y: number, color: string, maxR = 140) => {
    const ring = ringsRef.current.find((r) => !r.active);
    if (!ring) return;
    ring.active = true;
    ring.x = x;
    ring.y = y;
    ring.r = 12;
    ring.maxR = maxR;
    ring.life = 1;
    ring.color = color;
  }, []);

  const buildSource = useCallback(() => {
    const exhibits = pieces
      .filter((p) => p.vitrine)
      .slice(0, 8)
      .map((p) => ({
        annee: p.year,
        objet: p.vitrine!.objet,
        nature: p.fiction ? "Futur 2046" : "Archive réelle",
        salle: p.fiction ? "avenir" : p.room,
        couleur: p.fiction ? "#72ffd2" : "#c5a8ff",
      }));
    return {
      brand: "Kernel Zombies",
      title: "Les Archives de demain.",
      navigation: ["Archives", "Plan", "Vingt ans", "Carnet"],
      footer: "Kernel Zombies · Nuit de l’Info 2026",
      exhibits,
      code: [
        "<main id=\"contenu\">",
        "<section id=\"archives\">",
        "<article class=\"dossier\">",
        "<canvas class=\"loupe\">",
        "<section id=\"plan\">",
        "<section id=\"frise\">",
        "<ol data-hscroll>",
        "<section id=\"faille\">",
        "<section id=\"casse-site\">",
        "<canvas id=\"casse-view\">",
        "<dialog id=\"vitrine\">",
        "<section id=\"carnet\">",
        "<button id=\"canon-start\">",
        "<footer class=\"outro\">",
        "<div class=\"grain\">",
        "<aside class=\"rail\">",
      ],
    };
  }, []);

  const startNewGame = useCallback(
    (selectedMode: "arcade" | "detente", nextIdx?: number) => {
      if (!window.CasseSiteEngine) return;
      const idx = nextIdx ?? archiveIdx;
      const targetPiece = pieceById(ARCHIVE_IDS[idx % ARCHIVE_IDS.length]) ?? pieces[0];
      paintHiddenBackground(targetPiece);
      for (const p of particlesRef.current) p.active = false;
      for (const r of ringsRef.current) r.active = false;
      shakeRef.current = 0;

      const game = new window.CasseSiteEngine.Game(buildSource(), { mode: selectedMode, height: 640 });
      gameRef.current = game;
      setMode(selectedMode);
      setActive(true);
      restore();
      setHud({
        score: 0,
        lives: game.lives,
        level: 1,
        combo: 0,
        charge: 0,
        progress: 0,
        state: game.state,
        message: "Cliquez ou appuyez sur Espace pour lancer la balle ! Visez les briques dorées ⚡.",
      });
    },
    [archiveIdx, buildSource, paintHiddenBackground, restore],
  );

  const stopGame = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    gameRef.current = null;
    for (const p of particlesRef.current) p.active = false;
    for (const r of ringsRef.current) r.active = false;
    setActive(false);
  }, []);

  const restartGame = useCallback(() => {
    const next = (archiveIdx + 1) % ARCHIVE_IDS.length;
    setArchiveIdx(next);
    startNewGame(mode, next);
  }, [archiveIdx, mode, startNewGame]);

  useEffect(() => {
    const onCommand = (event:Event) => {
      const detail = (event as CustomEvent<RemoteEvent>).detail;
      const c = detail.command;
      if (c.game !== 'casse') return;
      detail.handled = true;
      try {
        if (c.action === 'start') {
          if (!window.CasseSiteEngine) throw new Error('Moteur en cours de chargement.');
          startNewGame(c.mode ?? mode);
          document.getElementById('casse-site')?.scrollIntoView();
          return;
        }
        if (c.action === 'stop') { stopGame(); return; }
        const game = gameRef.current;
        if (!game) throw new Error('Démarrer le casse-briques avant de le commander.');
        if (c.action === 'aim') game.aim(c.x! * game.width);
        else {
          const actions = {launch:game.launch, pause:game.pause, resume:game.resume, pulse:game.pulse, next:game.nextLevel};
          const action = actions[c.action as keyof typeof actions];
          if (!action || !action.call(game)) throw new Error('Action impossible dans cet état du jeu.');
        }
      } catch (error) { detail.error = (error as Error).message; }
    };
    const snapshot = (event:Event) => {
      const g = gameRef.current;
      (event as CustomEvent).detail.casse = g ? {active:true, state:g.state, width:g.width, height:g.height, score:g.score, lives:g.lives, level:g.level, charge:g.charge, paddle:g.paddle, balls:g.balls.map(({x,y,vx,vy,radius})=>({x,y,vx,vy,radius})), bricks:g.bricks.filter(b=>b.hp>0)} : {active:false};
    };
    const disconnect = () => { keysRef.current = {left:false,right:false}; gameRef.current?.pause(); };
    window.addEventListener('kernel:command', onCommand);
    window.addEventListener('kernel:snapshot', snapshot);
    window.addEventListener('kernel:disconnect', disconnect);
    return () => {
      window.removeEventListener('kernel:command', onCommand);
      window.removeEventListener('kernel:snapshot', snapshot);
      window.removeEventListener('kernel:disconnect', disconnect);
    };
  }, [mode, startNewGame, stopGame]);

  // Boucle de jeu et rendu canvas (uniquement quand actif)
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let last = performance.now();
    let syncCounter = 0;

    const tick = (now: number) => {
      const game = gameRef.current;
      if (!game) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const dir = Number(keysRef.current.right) - Number(keysRef.current.left);
      game.step(dt, dir);

      // Traitement des événements audio / VFX
      for (const ev of game.drain()) {
        if (ev.type === "paddle") {
          playTone(ev.control === "center" ? 260 : 340, ev.control === "center" ? 310 : 480, 0.08, "triangle", 0.07);
        } else if (ev.type === "hit") {
          const b = ev.brick as CasseBrick;
          if (b.hp > 0) playTone(210, 170, 0.06, "square", 0.045);
        } else if (ev.type === "break") {
          const b = ev.brick as CasseBrick;
          const combo = Number(ev.combo || 1);
          const pitch = 320 + Math.min(12, combo) * 35;
          playTone(pitch, pitch * 1.35, 0.11, "sine", 0.07);
          spawnBurst(b.x + b.width / 2, b.y + b.height / 2, b.color, 10);
        } else if (ev.type === "chain") {
          shakeRef.current = 7;
          playTone(180, 620, 0.22, "sawtooth", 0.08);
          spawnRing(Number(ev.x), Number(ev.y), "#f43f5e", 190);
          spawnBurst(Number(ev.x), Number(ev.y), "#f43f5e", 18);
        } else if (ev.type === "pulse") {
          shakeRef.current = 8;
          playTone(140, 740, 0.25, "triangle", 0.09);
          spawnRing(Number(ev.x), Number(ev.y), "#a855f7", 240);
        } else if (ev.type === "bonus") {
          playTone(440, 880, 0.16, "sine", 0.07);
        } else if (ev.type === "between") {
          playTone(392, 784, 0.3, "sine", 0.09);
        } else if (ev.type === "won") {
          restore();
          playTone(440, 1046, 0.45, "sine", 0.1);
        } else if (ev.type === "lost") {
          playTone(220, 90, 0.35, "sawtooth", 0.08);
        }
      }

      // Mise à jour particules (pool fixe)
      for (const p of particlesRef.current) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += 360 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (const r of ringsRef.current) {
        if (!r.active) continue;
        r.life -= dt * 2.4;
        r.r += (r.maxR - r.r) * Math.min(1, dt * 8);
        if (r.life <= 0) r.active = false;
      }
      shakeRef.current = Math.max(0, shakeRef.current - dt * 28);

      // Rendu 2D
      ctx.save();
      ctx.clearRect(0, 0, game.width, game.height);
      if (shakeRef.current > 0.2) {
        ctx.translate((Math.random() - 0.5) * shakeRef.current, (Math.random() - 0.5) * shakeRef.current);
      }

      // Arrière-plan : archive révélée progressivement
      ctx.fillStyle = "#070b14";
      ctx.fillRect(0, 0, game.width, game.height);
      if (bgCanvasRef.current) {
        ctx.save();
        ctx.globalAlpha = 0.22 + game.progress * 0.72;
        ctx.drawImage(bgCanvasRef.current, 160, 75, 640, 420);
        ctx.restore();
      }
      ctx.fillStyle = `rgba(7, 11, 20, ${Math.max(0.08, 0.72 - game.progress * 0.65)})`;
      ctx.fillRect(0, 0, game.width, game.height);

      // Cadre d'archive en filigrane sous les briques
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, game.width - 28, game.height - 28);
      ctx.fillStyle = "rgba(248, 250, 252, 0.7)";
      ctx.font = "600 13px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`ARCHIVE CACHÉE · ${hiddenPiece.year} · ${hiddenPiece.title.toUpperCase()} (${Math.round(game.progress * 100)}%)`, 28, game.height - 22);

      // Briques de l'interface
      for (const b of game.bricks) {
        if (b.hp <= 0) continue;
        ctx.save();
        ctx.fillStyle = b.color;
        ctx.globalAlpha = b.hp < b.maxHp ? 0.65 : 0.94;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = b.volatile ? "#ffe4e6" : "#070b14";
        ctx.lineWidth = b.volatile ? 2 : 1.5;
        ctx.strokeRect(b.x, b.y, b.width, b.height);
        if (b.hp > 1) {
          ctx.fillStyle = "rgba(7,11,20,0.55)";
          ctx.fillRect(b.x + b.width - 22, b.y + 4, 18, 14);
          ctx.fillStyle = "#f8fafc";
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(String(b.hp), b.x + b.width - 13, b.y + 14);
        }
        ctx.fillStyle = "#070b14";
        ctx.font = "700 11px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const label = (b.volatile ? "⚡ " : "") + b.label;
        ctx.fillText(label.slice(0, Math.floor(b.width / 7.5)), b.x + b.width / 2, b.y + b.height / 2);
        ctx.restore();
      }

      // Bonus qui tombent
      for (const d of game.drops) {
        ctx.save();
        ctx.fillStyle = d.type === "wide" ? "#38bdf8" : d.type === "multi" ? "#a855f7" : "#f43f5e";
        ctx.beginPath();
        ctx.roundRect(d.x - 16, d.y - 10, 32, 20, 10);
        ctx.fill();
        ctx.fillStyle = "#070b14";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.type === "wide" ? "LARGE" : d.type === "multi" ? "x3" : "LENT", d.x, d.y + 1);
        ctx.restore();
      }

      // Raquette bi-zone (centre bleu = contrôle, bords rouge = visée)
      const p = game.paddle;
      const half = p.width / 2;
      const centerW = p.width * 0.24;
      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.roundRect(p.x - half, p.y, p.width, p.height, 7);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(p.x - centerW / 2, p.y + 1, centerW, p.height - 2);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(p.x - half + 2, p.y + 2, 14, p.height - 4);
      ctx.fillRect(p.x + half - 16, p.y + 2, 14, p.height - 4);

      // Balles très lisibles + traînée
      for (const ball of game.balls) {
        for (let i = 0; i < ball.trail.length; i++) {
          const pt = ball.trail[i];
          ctx.fillStyle = `rgba(56, 189, 248, ${(i + 1) / (ball.trail.length * 2.8)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.radius * (0.45 + (i / ball.trail.length) * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(168, 85, 247, 0.35)";
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius * 1.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ondes et particules
      for (const r of ringsRef.current) {
        if (!r.active) continue;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.life);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const pt of particlesRef.current) {
        if (!pt.active) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }

      ctx.restore();

      syncCounter++;
      if (syncCounter % 4 === 0 || game.state !== "running") {
        let msg = "Cassez la façade pour dévoiler l’archive !";
        if (game.state === "ready") msg = "Cliquez ou appuyez sur Espace pour lancer la balle.";
        else if (game.state === "paused") msg = "Pause — P ou Espace pour reprendre.";
        else if (game.state === "between") msg = `Couche ${game.level + 1} démolie ! Cliquez pour passer à la suivante.`;
        else if (game.state === "won") msg = `Archive « ${hiddenPiece.title} » entièrement libérée !`;
        else if (game.state === "lost") msg = "Partie terminée — appuyez sur R pour relancer aussitôt.";
        else if (game.charge >= 100) msg = "Onde prête ! Appuyez sur Espace pour déclencher une déflagration.";
        setHud({
          score: game.score,
          lives: game.lives,
          level: game.level + 1,
          combo: game.combo,
          charge: Math.round(game.charge),
          progress: Math.round(game.progress * 100),
          state: game.state,
          message: msg,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, hiddenPiece.title, hiddenPiece.year, playTone, restore, spawnBurst, spawnRing]);

  // Raccourcis clavier dédiés quand le jeu est actif
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "q" || k === "a") {
        keysRef.current.left = true;
      } else if (e.key === "ArrowRight" || k === "d") {
        keysRef.current.right = true;
      } else if (e.code === "Space") {
        e.preventDefault();
        const g = gameRef.current;
        if (!g) return;
        if (g.state === "ready") g.launch();
        else if (g.state === "between") g.nextLevel();
        else if (g.state === "paused") g.resume();
        else if (g.state === "running") g.pulse();
      } else if (k === "p") {
        const g = gameRef.current;
        if (!g) return;
        if (g.state === "paused") g.resume();
        else g.pause();
      } else if (k === "r") {
        restartGame();
      } else if (e.key === "Escape") {
        stopGame();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === "ArrowLeft" || k === "q" || k === "a") keysRef.current.left = false;
      if (e.key === "ArrowRight" || k === "d") keysRef.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [active, restartGame, stopGame]);

  const handlePointer = (clientX: number) => {
    const c = canvasRef.current;
    const g = gameRef.current;
    if (!c || !g) return;
    const r = c.getBoundingClientRect();
    const x = ((clientX - r.left) / Math.max(1, r.width)) * g.width;
    g.aim(x);
  };

  const handleCanvasAction = () => {
    const g = gameRef.current;
    if (!g) return;
    if (g.state === "ready") g.launch();
    else if (g.state === "between") g.nextLevel();
    else if (g.state === "running" && g.charge >= 100) g.pulse();
  };

  return (
    <section className="casse-section corners" id="casse-site" aria-labelledby="titre-casse-site">
      <Script src="/arcade/casse-engine.js" strategy="afterInteractive" onLoad={() => setEngineReady(true)} />

      <div className="casse-head">
        <div>
          <p className="kicker">Défi Casse-site · Révéler l’archive cachée</p>
          <h2 id="titre-casse-site">
            Démolir la page pour <em>libérer une pièce</em>
          </h2>
          <p className="casse-sub">
            Sous l’interface du musée se cache une archive. Visez avec les bords de la raquette, reprenez le contrôle au
            centre et déclenchez les briques dorées ⚡ en réaction en chaîne.
          </p>
        </div>

        <div className="casse-controls-intro">
          <div className="casse-mode-pills" role="group" aria-label="Mode de difficulté">
            <button type="button" className={mode === "arcade" ? "is-on" : ""} onClick={() => setMode("arcade")}>
              Arcade · 3 vies
            </button>
            <button type="button" className={mode === "detente" ? "is-on" : ""} onClick={() => setMode("detente")}>
              Détente · 5 vies
            </button>
          </div>
          {!active ? (
            <button
              type="button"
              className="button primary"
              disabled={!engineReady}
              onClick={() => startNewGame(mode)}
            >
              {engineReady ? "Lancer Casse-site" : "Chargement du moteur…"}
            </button>
          ) : (
            <div className="casse-top-actions">
              <button type="button" className="button primary" onClick={restartGame}>
                Rejouer (R)
              </button>
              <button type="button" className="button" onClick={stopGame}>
                Retour à la visite
              </button>
            </div>
          )}
        </div>
      </div>

      {!active ? (
        <div className="casse-teaser corners">
          <div className="casse-teaser-grid">
            <div>
              <span className="mono">Prochaine archive à révéler</span>
              <h3>
                {hiddenPiece.year} · {hiddenPiece.title}
              </h3>
              <p>{hiddenPiece.text}</p>
              <ul className="casse-tips mono">
                <li>Centre bleu : stabilise la balle · Bords rouges : tir en angle</li>
                <li>Briques ⚡ : réaction en chaîne sur 3 cibles voisines</li>
                <li>Clavier (← → / Q D / Espace), souris ou glisser tactile</li>
              </ul>
            </div>
            <div className="casse-teaser-cta">
              <button type="button" className="button primary" disabled={!engineReady} onClick={() => startNewGame(mode)}>
                Démarrer la partie
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="casse-arena-wrap">
          <div className="casse-hud mono" aria-live="polite">
            <span>
              SCORE <strong>{hud.score.toLocaleString("fr-FR")}</strong>
            </span>
            <span>
              VIES <strong>{"●".repeat(Math.max(0, hud.lives)) || "0"}</strong>
            </span>
            <span>
              MANCHE <strong>{hud.level}/3</strong>
            </span>
            <span>
              COMBO <strong>x{Math.min(5, 1 + Math.floor(hud.combo / 4))}</strong>
            </span>
            <span>
              ONDE <strong>{hud.charge}%</strong>
            </span>
            <span>
              ARCHIVE <strong>{hud.progress}%</strong>
            </span>
          </div>

          <div className="casse-stage">
            <canvas
              ref={canvasRef}
              width={960}
              height={640}
              className="casse-canvas"
              aria-label="Zone de jeu Casse-site"
              onPointerMove={(e) => handlePointer(e.clientX)}
              onPointerDown={(e) => {
                handlePointer(e.clientX);
                handleCanvasAction();
              }}
            />

            {(hud.state === "between" || hud.state === "won" || hud.state === "lost" || hud.state === "paused") && (
              <div className="casse-overlay">
                <p className="mono">
                  {hud.state === "won"
                    ? `Archive libérée · ${hiddenPiece.year}`
                    : hud.state === "between"
                      ? `Manche ${hud.level} terminée`
                      : hud.state === "paused"
                        ? "Partie en pause"
                        : "Fin de partie"}
                </p>
                <h3>{hud.state === "won" ? hiddenPiece.title : hud.message}</h3>
                {hud.state === "won" && <p>{hiddenPiece.text}</p>}
                <div className="actions">
                  {hud.state === "between" && (
                    <button type="button" className="button primary" onClick={() => gameRef.current?.nextLevel()}>
                      Manche suivante
                    </button>
                  )}
                  {hud.state === "paused" && (
                    <button type="button" className="button primary" onClick={() => gameRef.current?.resume()}>
                      Reprendre
                    </button>
                  )}
                  {hud.state === "won" && (
                    <button
                      type="button"
                      className={`button ${isSaved ? "is-saved" : ""}`}
                      onClick={() => toggleSave(hiddenPiece.id)}
                    >
                      {isSaved ? "Gardée dans le carnet ✓" : "Garder au carnet"}
                    </button>
                  )}
                  <button type="button" className="button primary" onClick={restartGame}>
                    Rejouer avec une autre archive
                  </button>
                  <button type="button" className="button" onClick={stopGame}>
                    Retour à la visite
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="casse-bar">
            <p className="casse-status" role="status">
              {hud.message}
            </p>
            <div className="casse-bar-actions">
              <button
                type="button"
                className="pill"
                onClick={() => {
                  const g = gameRef.current;
                  if (!g) return;
                  if (g.state === "ready") g.launch();
                  else if (g.state === "running" && g.charge >= 100) g.pulse();
                  else if (g.state === "paused") g.resume();
                  else if (g.state === "running") g.pause();
                }}
              >
                {hud.state === "ready" ? "Lancer" : hud.charge >= 100 ? "Onde ⚡" : hud.state === "paused" ? "Reprendre" : "Pause (P)"}
              </button>
              <button type="button" className="pill" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}>
                {muted ? "Son coupé" : "Son actif"}
              </button>
              <button type="button" className="pill" onClick={restartGame}>
                Relancer (R)
              </button>
              <button type="button" className="pill" onClick={stopGame}>
                Quitter (Échap)
              </button>
            </div>
          </div>

          <div className="casse-touch" aria-label="Commandes tactiles Casse-site">
            <button
              type="button"
              onPointerDown={() => (keysRef.current.left = true)}
              onPointerUp={() => (keysRef.current.left = false)}
              onPointerCancel={() => (keysRef.current.left = false)}
            >
              ◀ Gauche
            </button>
            <button type="button" className="primary" onClick={handleCanvasAction}>
              {hud.state === "ready" ? "Lancer" : hud.charge >= 100 ? "Onde ⚡" : "Action"}
            </button>
            <button
              type="button"
              onPointerDown={() => (keysRef.current.right = true)}
              onPointerUp={() => (keysRef.current.right = false)}
              onPointerCancel={() => (keysRef.current.right = false)}
            >
              Droite ▶
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
