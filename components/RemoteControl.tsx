'use client';
import {useEffect, useRef, useState} from 'react';
import {commandGame, snapshotGames, type RemoteCommand} from '@/lib/remote-events';

type Session = {owner:string; session:string; expiresAt:number};
async function request(op:string, key?:string, data:Record<string,unknown>={}) {
  const response = await fetch('/api/remote', {
    method:'POST', headers:{'Content-Type':'application/json', ...(key?{Authorization:`Bearer ${key}`}:{})},
    body:JSON.stringify({op,...data}), signal:AbortSignal.timeout(6000), cache:'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.erreur || 'Connexion indisponible.');
  return result;
}
export default function RemoteControl() {
  const [session,setSession] = useState<Session|null>(null);
  const [message,setMessage] = useState('Autorisez Kernel à piloter le casse-briques et le canon pendant 15 minutes.');
  const [busy,setBusy] = useState(false);
  const current = useRef<Session|null>(null);
  const mounted = useRef(true);
  useEffect(()=>{mounted.current=true; return ()=>{mounted.current=false;};},[]);
  async function enable() {
    setBusy(true);
    try {
      const result = await request('create') as Session;
      if (!mounted.current) {void request('close',result.owner).catch(()=>{}); return;}
      current.current=result; setSession(result); setMessage('Connexion au navigateur…');
    } catch (error) {setMessage((error as Error).message);}
    finally {if (mounted.current) setBusy(false);}
  }
  function disable() {
    const previous=current.current;
    current.current=null; setSession(null);
    window.dispatchEvent(new Event('kernel:disconnect'));
    setMessage('Contrôle distant coupé dans cet onglet.');
    if (previous) void request('close',previous.owner).catch(()=>setMessage('Contrôle coupé localement ; la clé expirera automatiquement.'));
  }
  useEffect(()=>{
    if (!session) return;
    let cancelled=false, timer:ReturnType<typeof setTimeout>, ack=0;
    let results:{id:number; ok:boolean; error?:string}[]=[];
    const disconnect = ()=>window.dispatchEvent(new Event('kernel:disconnect'));
    const visibility = ()=>{if(document.hidden) disconnect();};
    const unload = ()=>{
      disconnect();
      void fetch('/api/remote',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.owner}`},body:JSON.stringify({op:'close'})}).catch(()=>{});
    };
    const tick = async()=>{
      try {
        if (Date.now()>=session.expiresAt) {disable(); return;}
        const response = await request('exchange',session.owner,{ack,state:{...snapshotGames(),visible:!document.hidden,results}});
        if(cancelled || current.current!==session) return;
        for(const entry of (Array.isArray(response.commands)?response.commands:[]) as {id:number;at:number;command:RemoteCommand}[]) {
          if(entry.id<=ack) continue;
          try {
            if(Date.now()-entry.at>=5000) throw new Error('Commande expirée.');
            if(document.hidden) throw new Error('Onglet masqué : rendez le jeu visible.');
            commandGame(entry.command);
            results.push({id:entry.id,ok:true});
          } catch(error) {results.push({id:entry.id,ok:false,error:(error as Error).message});}
          ack=entry.id;
        }
        results=results.slice(-16);
        setMessage('Connecté. Partagez la clé ci-dessous avec Kernel.');
      } catch(error) {
        if(cancelled) return;
        disconnect(); setMessage((error as Error).message);
      }
      if(!cancelled) timer=setTimeout(tick,500);
    };
    void tick();
    window.addEventListener('pagehide',unload);
    document.addEventListener('visibilitychange',visibility);
    return ()=>{cancelled=true; clearTimeout(timer); disconnect(); window.removeEventListener('pagehide',unload); document.removeEventListener('visibilitychange',visibility);};
  },[session]);
  return <aside aria-label="Contrôle distant Kernel" style={{position:'fixed',bottom:12,right:12,zIndex:2147483647,maxWidth:330,padding:12,background:'#191d21',color:'#fff',border:'1px solid #c6acff',borderRadius:8,fontSize:13}}>
    <details><summary><span className="remote-summary"><span>Contrôle distant Kernel {session?'· actif':''}</span><span className="challenge-logo cyberg-challenge-logo" aria-label="Défi Cyberg"><img src="/cyberg-logo.png" alt="Cyberg" /></span></span></summary>
      <p role="status">{message}</p>
      {session?<><label>Clé temporaire <input aria-label="Clé temporaire Kernel" readOnly value={session.session} onFocus={e=>e.target.select()} style={{width:'100%'}} /></label><p>Gardez cet onglet visible. La clé permet de commander les deux jeux.</p><button type="button" onClick={disable}>Couper le contrôle</button></>:<button type="button" disabled={busy} onClick={enable}>{busy?'Connexion…':'Autoriser le contrôle'}</button>}
    </details>
    {session && <button type="button" onClick={disable} style={{marginTop:8}}>Arrêt du contrôle distant</button>}
  </aside>;
}
