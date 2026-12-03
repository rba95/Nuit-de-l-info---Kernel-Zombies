(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const start = byId("canon-start");
  const layer = byId("canon-layer");
  const weapon = byId("canon-weapon");
  const sound = byId("canon-sound");
  const stop = byId("canon-stop");
  const feedback = byId("canon-feedback");
  const canvas = byId("canon-view");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const hash = "#casse-site-jouer";
  const key = "kernel-zombies.canon.surface.v1";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let game, frame = 0, record = 0;
  try { record = Math.max(0, Number(localStorage.getItem(key)) || 0); } catch { /* Session privée. */ }

  // Sprite dessiné de dos : casque, col, épaulières et batterie dorsale.
  const colors = { X: "#191422", H: "#654b87", h: "#a282c3", L: "#d7c6ec",
    V: "#453456", B: "#302c41", b: "#55516c", A: "#c5e575", a: "#82994e", T: "#f8f2cd" };
  const rows = [
    "          XXXXXXXX         ", "        XXhhhhhhhhXX       ",
    "       XhhLLLLLLLhhhX      ", "      XhhhhhLLLLhhhhHX     ",
    "      XhHHhhhhhhhhHHHX     ", "     XHHHHHHHHHHHHHHHHX    ",
    "     XHaaaAAAAAAAAAaaHX    ", "      XHHHHHVVVVVVHHHX     ",
    "       XHHHHHHHHHHHHX      ", "        XXVVVVVVVVXX       ",
    "      XXXBBBBBBBBBBXXX     ", "    XXhhhXXXBBBBXXXhhhXX   ",
    "   XhhLLhhHHXXXXHHhhLLhhX  ", "  XhHHHHHXXXXXXXXXXHHHHHhX ",
    " XHHHhXXXbbbbbbbbbbXXXhHHHX", " XHHhHXXbbLLLLLLLLbbXXHhHHX",
    " XHHHXXbbbBBBBBBBBbbbXXHHHX", " XBHHXXbbBAAAAAAAABbbXXHHBX",
    " XBBHXXbbBaTTaaaTaBbbXXHBBX", "  XBBXXbbBAAAAAAAABbbXXBBX ",
    "  XbBXXbbbBBBBBBBBbbbXXBbX ", "  XBBXXbbbbbLLbbLbbbbXXBBX ",
    "   XXX XbbBBBBBBBBbbX XXX  ", "       XbbBBbBBbBBbbX      ",
    "       XBBBBBBBBBBBBX      ", "       XbbHHXXXXHHbbX      ",
    "       XbbBBX  XBBbbX      ", "       XBBBBX  XBBBBX      "
  ];
  const sprite = document.createElement("canvas");
  sprite.width = 28; sprite.height = rows.length;
  const ink = sprite.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (colors[pixel]) { ink.fillStyle = colors[pixel]; ink.fillRect(x, y, 1, 1); }
  }));
  function character() {
    const scale = Math.min(innerWidth * .19, innerHeight * .27, 194) / 28;
    return { x: Math.min(innerWidth * .14, 125), y: innerHeight + scale * 2, scale };
  }
  function cannon(aim, pose = character()) {
    const { x, y, scale } = pose;
    const base = { x: x + scale * 8, y: y - scale * 12 };
    const angle = Math.atan2(aim.y - base.y, aim.x - base.x);
    const length = Math.min(scale * 17, Math.hypot(aim.x - base.x, aim.y - base.y) * .75);
    return { base, scale, angle, length, x: base.x + Math.cos(angle) * length, y: base.y + Math.sin(angle) * length };
  }
  function drawPlayer(ctx, pose, aim, recoil) {
    const { x, y, scale } = pose;
    const gun = cannon(aim, pose);
    ctx.save(); ctx.translate(gun.base.x, gun.base.y); ctx.rotate(gun.angle); ctx.translate(-recoil, 0);
    ctx.fillStyle = "#191422"; ctx.fillRect(-scale * 2, -scale * 3, gun.length + scale * 2, scale * 6);
    ctx.fillStyle = "#755e97"; ctx.fillRect(0, -scale * 2.4, gun.length, scale * 4.8);
    ctx.fillStyle = "#b7a4d5"; ctx.fillRect(0, -scale * 2.1, gun.length, scale);
    ctx.fillStyle = "#d7ff83"; ctx.fillRect(gun.length * .63, -scale * 2.7, scale, scale * 5.4);
    ctx.fillStyle = "#342d46"; ctx.fillRect(gun.length - scale * 2, -scale * 3.2, scale * 2, scale * 6.4);
    ctx.fillStyle = "#dcff9e"; ctx.fillRect(gun.length, -scale * 2, scale * .6, scale * 4);
    ctx.restore(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, x - scale * 14, y - scale * rows.length + recoil, scale * 28, scale * rows.length);
  }

  // Les dégâts sont stockés en coordonnées de page. Chaque bande de bitmap
  // est allouée au premier impact, quelle que soit la longueur du document.
  const bandHeight = 512;
  const cell = 12;
  const surfaceWidth = () => Math.max(document.documentElement.scrollWidth, innerWidth);
  const surfaceHeight = () => Math.max(document.documentElement.scrollHeight, innerHeight);
  const quiet = () => reduced.matches;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const range = byId("canon-scroll");
  let audio, beamVoice, debrisSample, muted = false, finishTimer;

  function wakeAudio() {
    if (muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch { /* Le tir reste disponible sans sortie audio. */ }
  }
  function tone(startHz, endHz, duration, type, volume) {
    if (muted || !audio) return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const t = audio.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startHz, t);
    oscillator.frequency.exponentialRampToValueAtTime(endHz, t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(); oscillator.stop(t + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function debrisSound() {
    if (muted || !audio) return;
    if (!debrisSample) {
      debrisSample = audio.createBuffer(1, Math.ceil(audio.sampleRate * .19), audio.sampleRate);
      const data = debrisSample.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const decay = (1 - i / data.length) ** 3;
        data[i] = (Math.random() * 2 - 1) * decay * .13;
      }
    }
    const debris = audio.createBufferSource();
    debris.buffer = debrisSample;
    debris.playbackRate.value = .8 + Math.random() * .4;
    debris.connect(audio.destination); debris.onended = () => debris.disconnect(); debris.start();
  }
  function stopFiring() {
    if (game) { game.trigger = null; game.previous = null; }
    if (beamVoice) { beamVoice.stop(); beamVoice = null; }
  }
  function hum() {
    if (muted || audio?.state !== "running" || beamVoice) return;
    const voice = audio.createOscillator(), gain = audio.createGain();
    voice.type = "triangle"; voice.frequency.value = 116; gain.gain.value = .065;
    voice.connect(gain); gain.connect(audio.destination);
    voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    voice.start(); beamVoice = voice;
  }
  function band(index) {
    if (game.bands.has(index)) return game.bands.get(index);
    const tile = document.createElement("canvas");
    tile.width = Math.ceil(game.width / 2); tile.height = bandHeight / 2;
    const brush = tile.getContext("2d");
    brush.scale(tile.width / game.width, .5);
    brush.translate(0, -index * bandHeight);
    const item = {tile, brush};
    game.bands.set(index, item);
    return item;
  }
  function worldPoint(point) {
    return { x: (point.x + scrollX) * game.width / surfaceWidth(), y: point.y + scrollY };
  }
  function screenPoint(point) {
    return { x: point.x * surfaceWidth() / game.width - scrollX, y: point.y - scrollY };
  }
  // Même empreinte pour les pixels et le score. Repasser sur le blanc ne rapporte rien.
  function damage(p, radius, laser) {
    const height = surfaceHeight();
    const outline = new Path2D();
    const edges = Array.from({length: 24}, (_, i) =>
      radius * (.94 + .06 * Math.sin(i * 5 + p.x * .007 + p.y * .009)));
    edges.forEach((r, i) => {
      const a = i * Math.PI / 12;
      const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (!i) outline.moveTo(x, y); else outline.lineTo(x, y);
    });
    outline.closePath();
    const pad = radius + 24;
    for (let i = Math.max(0, Math.floor((p.y-pad)/bandHeight)); i <= Math.floor(Math.min(height-1,p.y+pad)/bandHeight); i++) {
      const {brush} = band(i);
      brush.save();
      brush.globalCompositeOperation = "destination-over";
      brush.strokeStyle = laser ? "#3d201a" : "#392c49"; brush.lineWidth = laser ? 16 : 9;
      brush.stroke(outline);
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4 + .25;
        const x = p.x + Math.cos(a) * radius, y = p.y + Math.sin(a) * radius;
        brush.beginPath(); brush.moveTo(x, y); brush.lineTo(x + Math.cos(a+.35)*8, y+Math.sin(a+.35)*8);
        brush.lineTo(x+Math.cos(a)*21, y+Math.sin(a)*21);
        brush.strokeStyle = laser ? "#e76d2d" : "#b5a2c2"; brush.lineWidth = 1.8; brush.stroke();
      }
      brush.globalCompositeOperation = "source-over";
      brush.fillStyle = "#fff"; brush.fill(outline);
      brush.restore();
    }
    const columns = Math.ceil(game.width / cell);
    let fresh = 0;
    for (let row = Math.max(0, Math.floor((p.y-radius)/cell)); row <= Math.floor(Math.min(height-1,p.y+radius)/cell); row++) {
      for (let col = Math.max(0,Math.floor((p.x-radius)/cell)); col <= Math.floor(Math.min(game.width-1,p.x+radius)/cell); col++) {
        const dx = (col+.5)*cell-p.x, dy = (row+.5)*cell-p.y;
        const angle = (Math.atan2(dy,dx) + Math.PI*2) % (Math.PI*2);
        const slot = angle * 12/Math.PI, j = Math.floor(slot);
        const r = edges[j] + (edges[(j+1)%24]-edges[j])*(slot-j);
        const id = row*columns+col;
        if (dx*dx+dy*dy <= r*r && !game.erased.has(id)) { game.erased.add(id); fresh++; }
      }
    }
    const points = fresh * 2;
    game.score += points;
    return points;
  }
  function hud() {
    byId("canon-score").textContent = game.score.toLocaleString("fr-FR");
    byId("canon-best").textContent = "Record " + Math.max(record,game.score).toLocaleString("fr-FR");
    const total = Math.ceil(game.width / cell) * Math.ceil(surfaceHeight() / cell);
    const fraction = game.erased.size / total;
    byId("canon-count").textContent = Math.floor(100 * fraction) + " % effacé";
    if (fraction < .94 || game.won) return;
    game.won = true; stopFiring(); saveRecord();
    game.shots.length = 0;
    document.documentElement.classList.add("canon-cleared");
    byId("canon-count").textContent = "100 % effacé";
    feedback.textContent = "Page blanche ! Échap ou un toucher pour restaurer.";
    tone(340, 800, .4, "sine", .09);
    finishTimer = setTimeout(() => {
      if (game?.won) document.documentElement.classList.add("canon-blank");
    }, 1400);
  }
  function saveRecord() {
    if (!game || game.score <= record) return;
    record = game.score;
    try { localStorage.setItem(key, String(record)); } catch { /* Record de session. */ }
  }
  function punch(p, r, laser, now) {
    const points = damage(p,r,laser);
    if (!laser || now - game.lastEmbers > 85) {
      game.bursts.push({p, laser, points, at:now}); game.lastEmbers = now;
    }
    if (!laser) {
      tone(185, 42, .16, "triangle", .10);
      if (points) debrisSound();
    }
  }
  function begin(trigger) {
    if (!game || game.won || game.trigger !== null) return;
    wakeAudio();
    game.trigger = trigger;
    if (game.laser) {
      game.previous = null; game.lastBurn = -Infinity;
      laserStroke(performance.now());
    }
    else {
      const gun = cannon(game.aim);
      game.shots.push({ origin: {x:gun.x,y:gun.y}, p:worldPoint(game.aim), at:performance.now() });
      game.lastShot = performance.now(); tone(560, 78, .15, "sawtooth", .055);
    }
    schedule();
  }
  function laserStroke(now) {
    hum();
    if (now-game.lastBurn < 55) return;
    game.lastBurn = now;
    const p = worldPoint(game.aim), prev = game.previous || p;
    if (game.previous && Math.hypot(p.x-prev.x,p.y-prev.y) < 1) return;
    const radius = Math.max(29,Math.min(game.width*.055,72));
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)/(radius*.65)));
    for (let i=1;i<=steps;i++) {
      punch({x:prev.x+(p.x-prev.x)*i/steps,y:prev.y+(p.y-prev.y)*i/steps}, radius,true,now);
    }
    game.previous = p; hud();
  }
  function line(a,b,color,width) {
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
  }
  function render(now) {
    frame=0; if (!game) return;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if (game.won) { ctx.fillStyle="white"; ctx.fillRect(0,0,innerWidth,innerHeight); return; }
    const burning=game.laser && game.trigger !== null;
    if (burning) laserStroke(now);
    game.shots = game.shots.filter(shot => {
      if (!quiet() && now-shot.at<120) return true;
      punch(shot.p,Math.min(146,Math.max(76,game.width*.115)),false,now);
      hud(); return false;
    });
    if (game.won) { schedule(); return; }
    for (let i=Math.floor(scrollY/bandHeight);i<=Math.floor((scrollY+innerHeight)/bandHeight);i++) {
      const tile=game.bands.get(i)?.tile;
      if (tile) ctx.drawImage(tile,-scrollX,i*bandHeight-scrollY,surfaceWidth(),bandHeight);
    }
    const pose=character(), gun=cannon(game.aim,pose);
    drawPlayer(ctx,pose,game.aim,quiet()?0:Math.max(0,1-(now-game.lastShot)/165)*pose.scale);
    for (const shot of game.shots) {
      const end=screenPoint(shot.p), t=clamp((now-shot.at)/120,0,1);
      const point={x:shot.origin.x+(end.x-shot.origin.x)*t,y:shot.origin.y+(end.y-shot.origin.y)*t};
      line({x:point.x-(end.x-shot.origin.x)*.04,y:point.y-(end.y-shot.origin.y)*.04},point,"#dcffa4",6);
    }
    if (burning) {
      line(gun,game.aim,"#ff4e194d",19);
      line(gun,game.aim,"#ff7839",8); line(gun,game.aim,"#fff4c0",3);
    }
    game.bursts=game.bursts.filter(b => {
      const t=(now-b.at)/440;
      if(t>=1) return false;
      const p=screenPoint(b.p);
      ctx.save(); ctx.globalAlpha=1-t;
      if (!quiet()) for (let i=0;i<10;i++) {
        const a=i*2.4, d=(25+i*6)*t;
        ctx.fillStyle=b.laser ? (i%2?"#ff722f":"#ffdc90") : (i%2?"#bda2ea":"#d7ff83");
        ctx.fillRect(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d+18*t*t,4,4);
      }
      if (!b.laser && b.points) {
        ctx.font="bold 18px monospace"; ctx.fillStyle="#393043"; ctx.fillText("+"+b.points,p.x+10,p.y-12);
      }
      ctx.restore(); return true;
    });
    ctx.beginPath(); ctx.arc(game.aim.x,game.aim.y,7,0,2*Math.PI);
    ctx.strokeStyle="#33283d"; ctx.lineWidth=3; ctx.stroke();
    ctx.strokeStyle=game.laser?"#ff965b":"#ddffa0"; ctx.lineWidth=1; ctx.stroke();
    if(burning || game.shots.length || game.bursts.length) schedule();
  }
  function schedule() { if (game && !frame) frame=requestAnimationFrame(render); }
  function resize() {
    if (!game) return;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(innerWidth*dpr); canvas.height=Math.round(innerHeight*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0); updateScroll(); schedule();
  }
  function updateScroll() {
    if (!game) return;
    range.value=String(1000*scrollY/Math.max(1,surfaceHeight()-innerHeight));
    schedule();
  }
  function toggleWeapon() {
    stopFiring(); game.laser=!game.laser;
    weapon.setAttribute("aria-pressed",String(game.laser));
    layer.classList.toggle("fire-mode",game.laser);
    feedback.textContent=game.laser?"Maintenez le tir et balayez la page.":"Cliquez pour creuser un cratère.";
    schedule();
  }
  function enter() {
    if (game) return;
    game={width:surfaceWidth(), scroll:scrollY, bands:new Map(), erased:new Set(), score:0,
      shots:[], bursts:[], laser:false, trigger:null, lastEmbers:-Infinity,lastShot:-Infinity,aim:{x:innerWidth/2,y:innerHeight/3}};
    document.documentElement.classList.add("canon-active");
    layer.hidden=false; layer.classList.remove("fire-mode"); weapon.setAttribute("aria-pressed","false");
    feedback.textContent="Cliquez pour tirer. Flèches pour viser, Espace pour tirer, L pour le laser.";
    history.replaceState(history.state,"",hash); window.scrollTo({top:0,behavior:"instant"});
    canvas.focus({preventScroll:true}); resize(); hud();
  }
  function leave() {
    if (!game) return;
    const y=game.scroll;
    saveRecord(); stopFiring(); clearTimeout(finishTimer); cancelAnimationFrame(frame); frame=0; game=null;
    document.documentElement.classList.remove("canon-active","canon-cleared","canon-blank");
    layer.hidden=true;
    if(location.hash===hash) history.replaceState(history.state,"","#casse-site");
    window.scrollTo({top:y,behavior:"instant"}); start.focus({preventScroll:true});
  }
  canvas.addEventListener("pointerdown",e=>{
    if (!game || !e.isPrimary || e.button !== 0) return;
    if(game.won){if(document.documentElement.classList.contains("canon-blank"))leave();return;}
    canvas.focus({preventScroll:true}); canvas.setPointerCapture(e.pointerId);
    game.aim={x:e.clientX,y:e.clientY}; begin(e.pointerId);
  });
  canvas.addEventListener("pointermove",e=>{
    if(!game || !e.isPrimary) return;
    game.aim={x:e.clientX,y:e.clientY}; schedule();
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"]) canvas.addEventListener(name,e=>{
    if(game?.trigger===e.pointerId) stopFiring();
  });
  document.addEventListener("keydown",e=>{
    if(!game || e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.key==="Escape"){e.preventDefault();leave();return;}
    if(game.won){
      if(e.key==="Enter" || e.code==="Space"){
        e.preventDefault();
        if(!e.repeat && document.documentElement.classList.contains("canon-blank"))leave();
      }
      return;
    }
    if(e.key==="Tab"){
      const items=[canvas,weapon,sound,range,stop];
      const idx=items.indexOf(document.activeElement);
      items[(idx+items.length+(e.shiftKey?-1:1))%items.length].focus({preventScroll:true});e.preventDefault();return;
    }
    if(e.key.toLowerCase()==="l"){if(!e.repeat)toggleWeapon();return;}
    if(e.target!==canvas) return;
    if(e.code==="Space"){e.preventDefault();if(!e.repeat)begin("keyboard");return;}
    const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
    if(delta){e.preventDefault();game.aim.x=clamp(game.aim.x+delta[0],0,innerWidth-1);game.aim.y=clamp(game.aim.y+delta[1],0,innerHeight-1);schedule();}
  },true);
  window.addEventListener("keyup",e=>{if(e.code==="Space" && game?.trigger==="keyboard")stopFiring();});
  weapon.addEventListener("click",()=>{toggleWeapon();canvas.focus({preventScroll:true});});
  sound.addEventListener("click",()=>{
    muted=!muted; stopFiring(); sound.setAttribute("aria-pressed",String(!muted));
    sound.textContent=muted?"Son coupé":"Son activé"; if(!muted){wakeAudio();tone(360,480,.12,"sine",.06);}
  });
  range.addEventListener("input",()=>{game.previous=null;window.scrollTo({top:range.valueAsNumber/1000*(surfaceHeight()-innerHeight),behavior:"instant"});});
  window.addEventListener("scroll",updateScroll,{passive:true});
  window.addEventListener("resize",resize);
  window.addEventListener("blur",stopFiring);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopFiring();saveRecord();}});
  window.addEventListener("pagehide",saveRecord);
  window.addEventListener("hashchange",()=>{if(location.hash===hash)enter();else leave();});
  start.hidden=false; start.addEventListener("click",enter); stop.addEventListener("click",leave);
  if(location.hash===hash)enter();
  const poster = byId("canon-poster");
  if (poster) new ResizeObserver(() => {
    const w = poster.clientWidth, h = poster.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    poster.width = Math.round(w * dpr); poster.height = Math.round(h * dpr);
    const brush = poster.getContext("2d");
    brush.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawPlayer(brush, { x: w * .23, y: h + 5, scale: Math.min(h * .013, 5) }, {x: w * .60, y: h * .72}, 0);
  }).observe(poster);
})();
