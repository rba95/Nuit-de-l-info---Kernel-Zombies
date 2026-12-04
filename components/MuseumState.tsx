"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { pieceById } from "@/lib/museum";
import { DEFAULT_ERA, ERA_EVENT, ERA_KEY, isEra, type Era } from "@/lib/era";

const KEY = "kernel-zombies.carnet.v2";

type State = {
  memory: number;
  restore: () => void;
  saved: string[];
  toggleSave: (id: string) => void;
  storageOk: boolean;
  era: Era;
  setEra: (era: Era) => void;
};

const Ctx = createContext<State | null>(null);

export const useMuseum = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMuseum hors de MuseumState");
  return v;
};

/**
 * Mémoire 2046 (reprise du site de Rayane) : commence à 84 %, baisse doucement quand le visiteur est inactif,
 * revient à 100 % quand il ouvre une vitrine, garde un souvenir ou ravive une création.
 */
export default function MuseumState({ children }: { children: React.ReactNode }) {
  const [memory, setMemory] = useState(84);
  const [saved, setSaved] = useState<string[]>([]);
  const [storageOk, setStorageOk] = useState(true);
  const nextFade = useRef(0);
  const [era, setEraState] = useState<Era>(DEFAULT_ERA);

  // Époque : lue depuis data-era (posé avant le rendu par ERA_BOOT), puis tenue à jour partout.
  useEffect(() => {
    const current = document.documentElement.dataset.era;
    if (isEra(current)) setEraState(current);
  }, []);

  const setEra = useCallback((next: Era) => {
    setEraState(next);
    document.documentElement.dataset.era = next;
    try {
      localStorage.setItem(ERA_KEY, next);
    } catch {}
    window.dispatchEvent(new CustomEvent(ERA_EVENT, { detail: next }));
  }, []);

  const delay = useCallback(() => {
    nextFade.current = performance.now() + 18000;
  }, []);

  const restore = useCallback(() => {
    setMemory(100);
    delay();
  }, [delay]);

  useEffect(() => {
    delay();
    try {
      const prev = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(prev)) setSaved(prev.filter((id) => typeof id === "string" && pieceById(id)));
    } catch {
      setStorageOk(false);
    }
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => document.addEventListener(e, delay, { passive: true }));
    document.addEventListener("visibilitychange", delay);
    const t = setInterval(() => {
      if (document.hidden || performance.now() < nextFade.current) return;
      setMemory((m) => Math.max(0, m - 1));
      nextFade.current = performance.now() + 22000; // très lentement : 1 % toutes les 22 s au repos
    }, 1000);
    return () => {
      events.forEach((e) => document.removeEventListener(e, delay));
      document.removeEventListener("visibilitychange", delay);
      clearInterval(t);
    };
  }, [delay]);

  const toggleSave = useCallback(
    (id: string) => {
      setSaved((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        if (!prev.includes(id)) restore();
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          setStorageOk(false);
        }
        return next;
      });
    },
    [restore],
  );

  return <Ctx.Provider value={{ memory, restore, saved, toggleSave, storageOk, era, setEra }}>{children}</Ctx.Provider>;
}

/** Sélecteur chronologique strict : 2006 | 2015 | 2026 | 2046. */
export function EraSwitch({ className = "" }: { className?: string }) {
  const { era, setEra } = useMuseum();
  return (
    <div className={`era-switch ${className}`} role="group" aria-label="Époque du musée">
      {(["2006", "2015", "2026", "2046"] as Era[]).map((e) => (
        <button key={e} type="button" aria-pressed={era === e} onClick={() => setEra(e)}>
          {e}
        </button>
      ))}
    </div>
  );
}

export function MemoryMeter() {
  const { memory } = useMuseum();
  return (
    <span
      className="memory"
      role="meter"
      aria-label="Mémoire 2046"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={memory}
      data-restored={memory === 100}
      style={{ ["--memory" as string]: `${memory}%` }}
    >
      MÉMOIRE 2046 : <b>{memory}%</b>
    </span>
  );
}
