"use client";

import { useEffect, useRef } from "react";
import { drawKnot, mix } from "@/lib/scenes";
import { useMuseum } from "./MuseumState";

/** Le nœud de mémoire du hall (sculpture Canvas de Rayane). Son éclat suit la mémoire 2046. */
export default function Knot() {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLElement>(null);
  const { memory } = useMuseum();
  const intensity = useRef(memory / 100);
  intensity.current = memory / 100;

  useEffect(() => {
    const canvas = ref.current;
    const fig = wrap.current;
    if (!canvas || !fig) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let turn = 0.2;
    let yaw = 0;
    let pitch = 0;
    let ty = 0;
    let tp = 0;
    let frame = 0;
    let last = 0;
    let visible = true;
    const paint = () => drawKnot(canvas, turn, yaw, pitch, intensity.current);
    const loop = (now: number) => {
      frame = 0;
      const open = document.querySelector<HTMLDialogElement>("#vitrine")?.open;
      if (!visible || reduced || document.hidden || open) return;
      if (now - last >= 31) {
        last = now;
        turn += 0.0045;
        yaw = mix(yaw, ty, 0.09);
        pitch = mix(pitch, tp, 0.09);
        paint();
      }
      frame = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!frame && visible && !reduced && !document.hidden) frame = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    const move = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      ty = ((e.clientX - b.left) / b.width - 0.5) * 0.46;
      tp = ((e.clientY - b.top) / b.height - 0.5) * 0.35;
      wake();
    };
    const leave = () => (ty = tp = 0);
    fig.addEventListener("pointermove", move);
    fig.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", wake);
    const wakeTimer = setInterval(wake, 1000); // reprend après la fermeture d’une vitrine
    paint();
    wake();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      clearInterval(wakeTimer);
      fig.removeEventListener("pointermove", move);
      fig.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  return (
    <figure className="sculpture" ref={wrap}>
      <div className="sculpture-viewport">
        <canvas ref={ref} aria-hidden="true" />
        <span className="scanner-label" aria-hidden="true" />
      </div>
      <figcaption className="mono">Hall · Le nœud de mémoire</figcaption>
    </figure>
  );
}
