"use client";
import { useEffect, useRef } from "react";
import { EVENT, GRID, paintMarks } from "@/lib/impact";

export default function DamageLayer({surface}:{surface:string}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const draw=()=>{ const ctx=ref.current?.getContext("2d"); if(ctx)paintMarks(ctx,surface); };
    const changed=(e:Event)=>{if((e as CustomEvent).detail===surface)draw();};
    draw();window.addEventListener(EVENT,changed);window.addEventListener("pageshow",draw);
    return ()=>{window.removeEventListener(EVENT,changed);window.removeEventListener("pageshow",draw);};
  },[surface]);
  return <canvas role="presentation" className="fps-damage" data-surface={surface} ref={ref} width={GRID} height={GRID}/>;
}
