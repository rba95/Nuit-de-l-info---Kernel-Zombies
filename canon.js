(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const start = byId("canon-start");
  const layer = byId("canon-layer");
  const consoleBox = byId("canon-console");
  const next = byId("canon-next");
  const fire = byId("canon-fire");
  const stop = byId("canon-stop");
  const feedback = byId("canon-feedback");
  const canvas = byId("canon-view");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const selector = ".masthead .brand, .masthead nav a, #titre, #hall .kicker, #hall .invitation, #hall .actions a, #sculpture, #titre-casse-site, .demolition-poster, #titre-plan, #vitrines .card, #titre-visite, .guide li a, #titre-carnet, #titre-defi, .footer-inner span";
  const hash = "#casse-site-jouer";
  const key = "kernel-zombies.canon.record.v1";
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

  function targetAt(x, y) {
    const el = document.elementFromPoint(x, y)?.closest(".canon-target");
    return el && game.health.get(el) > 0 ? el : null;
  }
  function select(el) {
    game.selected?.classList.remove("canon-aimed");
    game.selected = el;
    el?.classList.add("canon-aimed");
  }
  function centre(el) {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  function cycle(direction = 1) {
    const live = [...game.health.keys()].filter(el => game.health.get(el) > 0);
    if (!live.length) return;
    const index = live.indexOf(game.selected);
    const el = live[index < 0 ? (direction < 0 ? live.length - 1 : 0) : (index + direction + live.length) % live.length];
    el.scrollIntoView({ block: "center", behavior: "instant" });
    select(el); game.aim = centre(el);
    feedback.textContent = "Cible · " + (el.querySelector("h3")?.textContent || el.textContent.trim()).slice(0, 60);
    schedule();
  }
  function hud() {
    byId("canon-score").textContent = game.score.toLocaleString("fr-FR");
    byId("canon-count").textContent = game.broken + " / " + game.health.size;
    byId("canon-best").textContent = "Record " + record.toLocaleString("fr-FR");
  }
  function impact(shot, now) {
    const el = targetAt(shot.x, shot.y);
    const remaining = el ? game.health.get(el) - 1 : 0;
    if (!el) {
      game.streak = 0;
      feedback.textContent = "Tir manqué. Visez un élément encadré.";
      return;
    }
    game.health.set(el, remaining);
    game.streak++;
    const combo = Math.min(5, 1 + Math.floor((game.streak - 1) / 3));
    const points = (remaining ? 25 : 100) * combo;
    game.score += points;
    if (remaining) el.classList.add("canon-cracked");
    else {
      el.classList.remove("canon-target", "canon-aimed");
      el.classList.add("canon-broken");
      game.broken++;
    }
    game.bursts.push({ x: shot.x, y: shot.y, at: now, points, broken: !remaining });
    feedback.textContent = (remaining ? "Fissuré" : "Pulvérisé") + " · +" + points + " pts · série ×" + combo;
    if (game.score > record) {
      record = game.score;
      try { localStorage.setItem(key, String(record)); } catch { /* Record en mémoire. */ }
    }
    hud();
    if (game.broken === game.health.size) {
      feedback.textContent = "Musée démoli ! " + game.score + " points.";
      next.hidden = fire.hidden = true;
      stop.textContent = "Reconstruire le musée";
      stop.focus({ preventScroll: true });
    }
  }
  function shoot(point) {
    if (!game || game.broken === game.health.size) return;
    const now = performance.now();
    if (now - game.lastShot < 160) return;
    game.lastShot = now; game.aim = point;
    const muzzle = cannon(point);
    game.shots.push({ ...point, fromX: muzzle.x, fromY: muzzle.y, at: now });
    schedule();
  }
  function render(now) {
    frame = 0;
    if (!game) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const pose = character();
    const recoil = reduced.matches ? 0 : Math.max(0, 1 - (now - game.lastShot) / 160) * pose.scale;
    drawPlayer(ctx, pose, game.aim, recoil);
    game.shots = game.shots.filter(shot => {
      const t = reduced.matches ? 1 : Math.min(1, (now - shot.at) / 140);
      if (t >= 1) { impact(shot, now); return false; }
      const x = shot.fromX + (shot.x - shot.fromX) * t;
      const y = shot.fromY + (shot.y - shot.fromY) * t;
      ctx.strokeStyle = "#ceff90aa"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - (shot.x - shot.fromX) * .045, y - (shot.y - shot.fromY) * .045); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = "#edffb7"; ctx.fillRect(x - 4, y - 4, 8, 8); return true;
    });
    game.bursts = game.bursts.filter(burst => {
      const t = (now - burst.at) / 520;
      if (t >= 1) return false;
      ctx.save(); ctx.globalAlpha = 1 - t;
      if (!reduced.matches) {
        for (let i = 0; i < (burst.broken ? 16 : 7); i++) {
          const a = i * 2.4, distance = (20 + i * 4) * t;
          ctx.fillStyle = i % 2 ? "#cca9ff" : "#dcff96";
          ctx.fillRect(burst.x + Math.cos(a) * distance, burst.y + Math.sin(a) * distance + t*t*26, 6, 6);
        }
      }
      ctx.fillStyle = "#deff89"; ctx.strokeStyle = "#21192a"; ctx.lineWidth = 3; ctx.font = "bold 20px monospace";
      const label = "+" + burst.points, y = burst.y - 12 - (reduced.matches ? 0 : 20 * t);
      ctx.strokeText(label, burst.x, y); ctx.fillText(label, burst.x, y); ctx.restore(); return true;
    });
    const {x,y} = game.aim;
    ctx.strokeStyle = "#24212a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#deff89"; ctx.lineWidth = 1.5; ctx.stroke();
    if (game.shots.length || game.bursts.length || now - game.lastShot < 165) schedule();
  }
  function schedule() { if (game && !frame) frame = requestAnimationFrame(render); }
  function resize() {
    if (!game) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); schedule();
  }
  function aim(event) {
    if (!game || consoleBox.contains(event.target)) return;
    game.aim = { x: event.clientX, y: event.clientY };
    select(targetAt(event.clientX, event.clientY)); schedule();
  }
  function fireSelected() {
    if (!game.selected || !game.health.get(game.selected)) cycle();
    if (!game.selected) return;
    game.selected.scrollIntoView({block: "center", behavior: "instant"});
    shoot(centre(game.selected));
  }
  function leave() {
    if (!game) return;
    const { health, scroll } = game;
    for (const el of health.keys()) el.classList.remove("canon-target", "canon-broken", "canon-aimed", "canon-cracked");
    game = null; cancelAnimationFrame(frame); frame = 0;
    layer.hidden = true;
    document.documentElement.classList.remove("canon-active");
    if (location.hash === hash) history.replaceState(history.state, "", "#casse-site");
    window.scrollTo({top: scroll, behavior: "instant"}); start.focus({preventScroll:true});
  }
  function enter() {
    if (game || start.hidden) return;
    const health = new Map();
    for (const el of document.querySelectorAll(selector)) {
      if (!el.getClientRects().length) continue;
      health.set(el, el.matches("#sculpture, .card, .demolition-poster") ? 2 : 1);
      el.classList.add("canon-target");
    }
    game = { health, score: 0, broken: 0, streak: 0, scroll: scrollY, shots: [], bursts: [], lastShot: -Infinity,
      selected: null, aim: { x: innerWidth / 2, y: innerHeight / 3 } };
    document.documentElement.classList.add("canon-active"); layer.hidden = false;
    next.hidden = fire.hidden = false; stop.textContent = "Quitter";
    feedback.textContent = "Touchez ou cliquez sur les contours pour tirer. Faites défiler le musée.";
    history.replaceState(history.state, "", hash);
    window.scrollTo({top: 0, behavior: "instant"}); next.focus({preventScroll:true});
    resize(); hud();
  }
  document.addEventListener("pointermove", aim, { passive: true });
  document.addEventListener("click", event => {
    if (!game || consoleBox.contains(event.target)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    shoot({x: event.clientX, y: event.clientY});
  }, true);
  document.addEventListener("keydown", event => {
    if (!game || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape") { event.preventDefault(); leave(); }
    if (event.key === "Tab") {
      event.preventDefault();
      const buttons = [next, fire, stop].filter(b => !b.hidden);
      const i = buttons.indexOf(document.activeElement);
      buttons[(i + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus({preventScroll:true});
    }
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); cycle(event.key === "ArrowRight" ? 1 : -1); }
    if (event.code === "Space" && document.activeElement !== stop) {
      event.preventDefault(); if (!event.repeat) fireSelected();
    }
  }, true);
  window.addEventListener("resize", resize);
  window.addEventListener("hashchange", () => { if (location.hash === hash) enter(); else leave(); });
  start.addEventListener("click", enter); next.addEventListener("click", () => cycle());
  fire.addEventListener("click", fireSelected); stop.addEventListener("click", leave);
  function ready() { start.hidden = false; if (location.hash === hash) enter(); }
  const poster = byId("canon-poster");
  new ResizeObserver(() => {
    const w = poster.clientWidth, h = poster.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    poster.width = Math.round(w * dpr); poster.height = Math.round(h * dpr);
    const brush = poster.getContext("2d");
    brush.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawPlayer(brush, { x: w * .23, y: h + 5, scale: Math.min(h * .013, 5) }, {x: w * .60, y: h * .72}, 0);
  }).observe(poster);
  if (document.querySelector("#vitrines .card")) ready();
  else document.addEventListener("museum-ready", ready, {once:true});
})();
