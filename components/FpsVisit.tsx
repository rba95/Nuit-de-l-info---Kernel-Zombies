"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { areaAt, spawn, walk, type Surface } from "@/lib/gallery";
import { galleryRenderer } from "@/lib/gallery-render";
import { strike } from "@/lib/impact";

export default function FpsVisit({room}:{room:string}){
  const view=useRef<HTMLCanvasElement>(null),controls=useRef<HTMLDivElement>(null);
  const laser=useRef(false),active=useRef(false);
  const [playing,setPlaying]=useState(false),[weapon,setWeapon]=useState(false);
  const [location,setLocation]=useState("Hall des archives"),[score,setScore]=useState(0);
  const [last,setLast]=useState<Surface|null>(null);
  const [sound,setSound]=useState(true),audible=useRef(true);
  const input=useRef({keys:new Set<string>(),fire:false,once:false,touchX:0,touchZ:0});
  const audio=useRef<AudioContext|null>(null);
  function start(){
    try {audio.current??=new AudioContext();void audio.current.resume().catch(()=>{});}catch{}
    active.current=true;setPlaying(true);view.current?.focus();
    if(matchMedia("(pointer:fine)").matches && view.current?.requestPointerLock){
      try{view.current.requestPointerLock()?.catch(()=>{});}catch{}
    }
  }
  const mode=()=>{laser.current=!laser.current;setWeapon(laser.current);};
  useEffect(()=>{
    const canvas=view.current!, ctl=controls.current!,cmd=input.current;
    const p=spawn(room),render=galleryRenderer(canvas);
    let raf=0,previous=0,fired=-1000,points=0,live=true,wasLocked=false;
    try{points=Number(sessionStorage.getItem("fps.points"))||0;}catch{}
    setScore(points);
    function resize(){
      const box=canvas.getBoundingClientRect();
      const scale=Math.min(1,920/Math.max(1,box.width));
      canvas.width=Math.max(2,Math.round(box.width*scale));canvas.height=Math.max(2,Math.round(box.height*scale));
      render.draw(p,laser.current,0);
    }
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
    function pause(){
      active.current=false;cmd.keys.clear();cmd.fire=cmd.once=false;cmd.touchX=cmd.touchZ=0;
      if(live)setPlaying(false);
      if(document.pointerLockElement===canvas)document.exitPointerLock();
    }
    function tone(){
      const ac=audio.current;if(!ac||ac.state!=="running"||!audible.current)return;
      const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
      o.type=laser.current?"triangle":"sawtooth";o.frequency.setValueAtTime(laser.current?540:220,t);
      o.frequency.exponentialRampToValueAtTime(laser.current?230:50,t+.11);g.gain.setValueAtTime(.035,t);
      g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+.13);
      o.onended=()=>{o.disconnect();g.disconnect();};
    }
    function shoot(now:number){
      fired=now;tone();
      const hit=render.hit(p);if(!hit)return;
      const gained=strike(hit.surface.id,hit.u,hit.v,laser.current);
      setLast(hit.surface);
      if(gained){points+=gained*2;setScore(points);render.refresh(hit.surface.id);
        try{sessionStorage.setItem("fps.points",String(points));}catch{}}
    }
    function frame(now:number){
      const dt=Math.min(.045,(now-previous)/1000);previous=now;
      if(active.current){
        const k=cmd.keys;
        const f=Number(k.has("w")||k.has("z"))-Number(k.has("s"))+cmd.touchZ;
        const s=Number(k.has("d"))-Number(k.has("a")||k.has("q"))+cmd.touchX;
        const step=dt*3.4/Math.max(1,Math.hypot(f,s));
        p.yaw+=dt*1.65*(Number(k.has("arrowright"))-Number(k.has("arrowleft")));
        p.pitch=Math.max(-.38,Math.min(.38,p.pitch+dt*.65*(Number(k.has("arrowup"))-Number(k.has("arrowdown")))));
        walk(p,(f*Math.cos(p.yaw)-s*Math.sin(p.yaw))*step,(f*Math.sin(p.yaw)+s*Math.cos(p.yaw))*step);
        if((cmd.once||cmd.fire) && now-fired>(laser.current?100:270)){shoot(now);cmd.once=false;}
        setLocation(areaAt(p.x,p.z)?.name||"Hall des archives");
        render.draw(p,laser.current,Math.max(0,1-(now-fired)/115));
      }
      raf=requestAnimationFrame(frame);
    }
    function key(e:KeyboardEvent){
      if(e.type==="keyup"){cmd.keys.delete(e.key.toLowerCase());if(e.code==="Space")cmd.fire=false;return;}
      if(!active.current || e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.key==="Escape"||e.key==="Tab"){pause();return;}
      if(e.key.toLowerCase()==="l"&&!e.repeat)mode();
      if(e.code==="Space"){e.preventDefault();cmd.fire=true;if(!e.repeat)cmd.once=true;}
      if(["w","z","a","q","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(e.key.toLowerCase())){
        e.preventDefault();cmd.keys.add(e.key.toLowerCase());
      }
    }
    let drag:number|null=null,previousX=0,previousY=0;
    function look(e:PointerEvent|MouseEvent){
      if(!active.current)return;
      let dx=e.movementX,dy=e.movementY;
      if(document.pointerLockElement!==canvas){
        if (!("pointerId" in e) || e.pointerId!==drag)return;
        dx=e.clientX-previousX;dy=e.clientY-previousY;previousX=e.clientX;previousY=e.clientY;
      }else if("pointerId" in e)return;
      p.yaw+=dx*.0035;p.pitch=Math.max(-.38,Math.min(.38,p.pitch-dy*.0019));
    }
    function down(e:PointerEvent){
      if(!active.current || e.button!==0)return;
      drag=e.pointerId;previousX=e.clientX;previousY=e.clientY;
      if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId);
      if(e.pointerType!=="touch"){cmd.fire=true;cmd.once=true;}
    }
    function up(e:PointerEvent){if(e.pointerId===drag){cmd.fire=false;drag=null;}}
    function locked(){const locked=document.pointerLockElement===canvas;if(wasLocked&&!locked)pause();wasLocked=locked;}
    const held=new Map<number,string>();
    function touchState(){
      const values=[...held.values()];
      cmd.touchX=Number(values.includes("right"))-Number(values.includes("left"));
      cmd.touchZ=Number(values.includes("forward"))-Number(values.includes("back"));
      cmd.fire=values.includes("fire");
    }
    function touchDown(e:PointerEvent){
      const button=(e.target as HTMLElement).closest<HTMLElement>("[data-move]");
      if(!button||!active.current)return;
      button.setPointerCapture(e.pointerId);held.set(e.pointerId,button.dataset.move!);
      if(button.dataset.move==="fire")cmd.once=true;touchState();
    }
    function touchUp(e:PointerEvent){held.delete(e.pointerId);touchState();}
    const hide=()=>{if(document.hidden)pause();};
    window.addEventListener("keydown",key);window.addEventListener("keyup",key);window.addEventListener("blur",pause);
    canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",look);
    document.addEventListener("mousemove",look);document.addEventListener("pointerlockchange",locked);
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pointerup",up);window.addEventListener("pointercancel",up);
    ctl.addEventListener("pointerdown",touchDown);ctl.addEventListener("pointerup",touchUp);ctl.addEventListener("pointercancel",touchUp);
    setLocation(areaAt(p.x,p.z)!.name);
    raf=requestAnimationFrame(frame);
    return ()=>{live=false;pause();cancelAnimationFrame(raf);observer.disconnect();render.dispose();
      void audio.current?.close().catch(()=>{});audio.current=null;
      window.removeEventListener("keydown",key);window.removeEventListener("keyup",key);window.removeEventListener("blur",pause);
      canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointermove",look);
      document.removeEventListener("mousemove",look);document.removeEventListener("pointerlockchange",locked);
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);
      ctl.removeEventListener("pointerdown",touchDown);ctl.removeEventListener("pointerup",touchUp);ctl.removeEventListener("pointercancel",touchUp);
    };
  },[room]);
  return <main className="fps" id="contenu">
    <canvas className="fps-view" ref={view} tabIndex={0} aria-label="Galerie à la première personne"/>
    <header className="fps-bar"><strong>{location}</strong><span>{score.toLocaleString("fr-FR")} pts</span>
      <button onClick={mode} aria-pressed={weapon}>{weapon?"Laser de feu":"Canon à pixels"} · L</button>
      <button onClick={()=>{audible.current=!audible.current;setSound(audible.current);}} aria-pressed={sound}>Son {sound?"activé":"coupé"}</button>
      {playing && <button onClick={()=>{active.current=false;input.current.keys.clear();input.current.fire=input.current.once=false;setPlaying(false);if(document.pointerLockElement)document.exitPointerLock();}}>Pause</button>}
      <Link href={last?.url || (room==="hall"?"/#plan":"/salle/"+room)}>{last?"Voir l’impact sur le site":"Retour au musée"}</Link>
    </header>
    {!playing && <div className="fps-intro"><p className="mono">Casse-site · Visite libre</p><h1>Le musée en FPS</h1>
      <p>Traversez les cinq salles et tirez sur les œuvres. Retrouvez ensuite la même trace sur leur page.</p>
      <p className="fps-help">ZQSD ou WASD pour marcher, souris ou flèches pour regarder. Clic ou Espace pour tirer. Échap pour libérer la souris. Sur écran tactile, glissez pour regarder.</p>
      <button className="button primary" onClick={start}>{last?"Reprendre":"Entrer dans le musée"}</button>
      {last && <Link href={last.url}>Voir l’impact · {last.title}</Link>}
      <a href="/arcade/index.html#casse-site-jouer">Jouer au canon 2D classique</a>
    </div>}
    <div className="fps-touch" ref={controls} hidden={!playing}><div>{[["left","←","Gauche"],["forward","↑","Avancer"],["back","↓","Reculer"],["right","→","Droite"]].map(([key,label,name])=><button key={key} data-move={key} aria-label={name}>{label}</button>)}</div><button data-move="fire">Tirer</button></div>
  </main>;
}
