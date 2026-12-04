(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const start = byId("canon-start");
  const layer = byId("canon-layer");
  const weapon = byId("canon-weapon");
  const megaBtn = byId("canon-mega");
  const sound = byId("canon-sound");
  const stop = byId("canon-stop");
  const feedback = byId("canon-feedback");
  const comboEl = byId("canon-combo");
  const canvas = byId("canon-view");
  const ctx = canvas?.getContext("2d");
  if (!ctx || !start || !layer || !weapon || !sound || !stop || !feedback) return;

  const Coords = window.CanonCoords;
  const hash = "#casse-site-jouer";
  const museumPage = start.hasAttribute("data-museum-page");
  const key = "kernel-zombies.canon.surface.v2";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let game, frame = 0, record = 0;
  try { record = Math.max(0, Number(localStorage.getItem(key)) || 0); } catch { /* Session privée. */ }

  // Nouvelle palette Bleu · Rouge · Violet fusion
  const PALETTE = {
    H: "#1e3a8a",
    h: "#38bdf8",
    L: "#e0f2fe",
    V: "#3b0764",
    B: "#0f172a",
    b: "#334155",
    A: "#f43f5e",
    a: "#9f1239",
    T: "#f8fafc",
    gunDark: "#020617",
    gunBody: "#1e40af",
    gunTop: "#38bdf8",
    gunStripe: "#f43f5e",
    gunMuzzle: "#a855f7",
    boltBlue: "#38bdf8",
    boltRed: "#f43f5e",
    boltMega: "#c084fc",
    beamGlow: "#a855f755",
    beamMid: "#38bdf8",
    beamCore: "#f8fafc",
    sparkA: "#38bdf8",
    sparkB: "#f43f5e",
    sparkV: "#c084fc",
    reticle: "#38bdf8",
  };

  // Sprite dessiné de dos : casque, col, épaulières et batterie dorsale.
  const rows = [
    "          XXXXXXXX         ", "        XXhhhhhhhhXX       ",
    "       XhhLLLLLLLhhhX      ", "      XhhhhhLLLLhhhhHX     ",
    "      XhHHhhhhhhhhHHHX     ", "     XHHHHHHHHHHHHHHHHX    ",
    "     XHaaaAAAAAAAAAaaHX    ", "      XHHHHHVVVVVVHHHX     ",
    "       XHHHHHHHHHHHHX      ", "        XXVVVVVVVVXX       ",
    "      XXXBBBBBBBBBBXXX     ", "    XXhhhXXXBBBBXXXhhhXX   ",
    "   XhhLLhhHHXXXXHHhhLLhhX  ", "  XhHHHHHXXXXXXXXXXHHHHHhX ",
    " XHHHhXXXbbbbbbbbbbXXXhHHHX", " XHHhHXXbbLLLLLLLLbbXXHhHHX",
    " XHHHXXbbbBBBBBBBBbbbXXHHHX", " XBHHXXbbBAAAAAAAABbbXXHBBX",
    " XBBHXXbbBaTTaaaTaBbbXXHBBX", "  XBBXXbbBAAAAAAAABbbXXBBX ",
    "  XbBXXbbbBBBBBBBBbbbXXBbX ", "  XBBXXbbbbbLLbbLbbbbXXBBX ",
    "   XXX XbbBBBBBBBBbbX XXX  ", "       XbbBBbBBbBBbbX      ",
    "       XBBBBBBBBBBBBX      ", "       XbbHHXXXXHHbbX      ",
    "       XbbBBX  XBBbbX      ", "       XBBBBX  XBBBBX      "
  ];
  const sprite = document.createElement("canvas");
  sprite.width = 28;
  sprite.height = rows.length;
  const ink = sprite.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (PALETTE[pixel]) {
      ink.fillStyle = PALETTE[pixel];
      ink.fillRect(x, y, 1, 1);
    }
  }));

  function character() {
    const scale = Math.min(innerWidth * 0.19, innerHeight * 0.27, 194) / 28;
    return { x: Math.min(innerWidth * 0.14, 125), y: innerHeight + scale * 2, scale };
  }
  function cannon(aim, pose = character()) {
    const { x, y, scale } = pose;
    const base = { x: x + scale * 8, y: y - scale * 12 };
    const angle = Math.atan2(aim.y - base.y, aim.x - base.x);
    const length = Math.min(scale * 17, Math.hypot(aim.x - base.x, aim.y - base.y) * 0.75);
    return { base, scale, angle, length, x: base.x + Math.cos(angle) * length, y: base.y + Math.sin(angle) * length };
  }
  function drawPlayer(brush, pose, aim, recoil) {
    const { x, y, scale } = pose;
    const gun = cannon(aim, pose);
    brush.save();
    brush.translate(gun.base.x, gun.base.y);
    brush.rotate(gun.angle);
    brush.translate(-recoil, 0);
    brush.fillStyle = PALETTE.gunDark;
    brush.fillRect(-scale * 2, -scale * 3, gun.length + scale * 2, scale * 6);
    brush.fillStyle = PALETTE.gunBody;
    brush.fillRect(0, -scale * 2.4, gun.length, scale * 4.8);
    brush.fillStyle = PALETTE.gunTop;
    brush.fillRect(0, -scale * 2.1, gun.length, scale);
    brush.fillStyle = PALETTE.gunStripe;
    brush.fillRect(gun.length * 0.63, -scale * 2.7, scale, scale * 5.4);
    brush.fillStyle = PALETTE.V;
    brush.fillRect(gun.length - scale * 2, -scale * 3.2, scale * 2, scale * 6.4);
    brush.fillStyle = PALETTE.gunMuzzle;
    brush.fillRect(gun.length, -scale * 2, scale * 0.6, scale * 4);
    brush.restore();
    brush.imageSmoothingEnabled = false;
    brush.drawImage(sprite, x - scale * 14, y - scale * rows.length + recoil, scale * 28, scale * rows.length);
  }

  const bandHeight = 512;
  const hBandWidth = 512;
  const cell = 12;
  const MAX_BURSTS = 28;
  const MAX_POPUPS = 16;
  const MAX_RINGS = 12;
  const surfaceWidth = () => Math.max(document.documentElement.scrollWidth, innerWidth);
  const surfaceHeight = () => Math.max(document.documentElement.scrollHeight, innerHeight);
  const quiet = () => reduced.matches;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const range = byId("canon-scroll");
  let audio, beamVoice, debrisSample, muted = false, finishTimer;

  function queryBoxes() {
    const hEl = document.querySelector("[data-hscroll]");
    const fEl = document.querySelector(".frise-pin");
    const rEl = document.querySelector(".rift-pin");
    const box = (el) => {
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
    };
    return { hscroll: box(hEl), frisePin: box(fEl), riftPin: box(rEl) };
  }

  function wakeAudio() {
    if (muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch {}
  }
  function tone(startHz, endHz, duration, type, volume) {
    if (muted || !audio) return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const t = audio.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startHz, t);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(t + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function debrisSound(mega = false) {
    if (muted || !audio) return;
    if (!debrisSample) {
      debrisSample = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.24), audio.sampleRate);
      const data = debrisSample.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const decay = (1 - i / data.length) ** 2.6;
        data[i] = (Math.random() * 2 - 1) * decay * 0.16;
      }
    }
    const debris = audio.createBufferSource();
    debris.buffer = debrisSample;
    debris.playbackRate.value = mega ? 0.55 : 0.85 + Math.random() * 0.4;
    debris.connect(audio.destination);
    debris.onended = () => debris.disconnect();
    debris.start();
  }
  function stopFiring() {
    if (game) {
      game.trigger = null;
      game.previousAnchor = null;
    }
    if (beamVoice) {
      beamVoice.stop();
      beamVoice = null;
    }
  }
  function hum() {
    if (muted || audio?.state !== "running" || beamVoice) return;
    const voice = audio.createOscillator(), gain = audio.createGain();
    voice.type = "triangle";
    voice.frequency.value = 128;
    gain.gain.value = 0.06;
    voice.connect(gain);
    gain.connect(audio.destination);
    voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    voice.start();
    beamVoice = voice;
  }

  function addPopup(x, y, text, color) {
    if (!game) return;
    if (game.popups.length >= MAX_POPUPS) game.popups.shift();
    game.popups.push({ x, y, text, color, at: performance.now() });
  }

  function addRing(x, y, maxR, color) {
    if (!game) return;
    if (game.rings.length >= MAX_RINGS) game.rings.shift();
    game.rings.push({ x, y, maxR, color, at: performance.now() });
  }

  /** Vérifie si un tir ou rayon touche une boule d'aura modulable (Bleu, Rouge ou Violet) et la fait exploser ! */
  function hitAuraOrbs(screenPt, now) {
    const api = window.__AURA_ORBS__;
    if (!api) return false;
    const orbs = api.getOrbs();
    let hitAny = false;
    for (const orb of orbs) {
      const dist = Math.hypot(screenPt.x - orb.x, screenPt.y - orb.y);
      if (dist <= orb.radius + 36) {
        if (api.explodeOrb(orb.kind)) {
          hitAny = true;
          const pts = orb.kind === "violet" ? 1500 : 500;
          game.score += pts * game.combo;
          game.combo = Math.min(5, game.combo + 1);
          game.shake = 14;
          const ringCol = orb.kind === "blue" ? "#38bdf8" : orb.kind === "red" ? "#f43f5e" : "#c084fc";
          addRing(orb.x, orb.y, orb.kind === "violet" ? 260 : 180, ringCol);
          addPopup(orb.x, orb.y - 18, orb.kind === "violet" ? `FUSION EXPLOSIVE +${pts} !` : `AURA PULVÉRISÉE +${pts} !`, ringCol);
          tone(130, 38, 0.36, "sawtooth", 0.14);
          debrisSound(true);
          if (game.bursts.length >= MAX_BURSTS) game.bursts.shift();
          game.bursts.push({
            anchor: { space: "page", lx: orb.x + scrollX, ly: orb.y + scrollY },
            laser: false,
            mega: true,
            points: 0,
            radius: 130,
            color: ringCol,
            at: now,
          });
        }
      }
    }
    return hitAny;
  }

  /** Cibles bonus flottantes pour rendre le mode Canon arcade & fun */
  function spawnTargetOrb() {
    if (!game || game.targets.length >= 3) return;
    const isBlue = Math.random() < 0.5;
    game.targets.push({
      x: 160 + Math.random() * Math.max(200, innerWidth - 320),
      y: 110 + Math.random() * Math.max(180, innerHeight - 280),
      vx: (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 65),
      vy: (Math.random() - 0.5) * 45,
      r: 22,
      color: isBlue ? "#38bdf8" : "#f43f5e",
      born: performance.now(),
    });
  }

  function hitBonusTargets(screenPt) {
    if (!game) return false;
    let hit = false;
    game.targets = game.targets.filter((t) => {
      if (Math.hypot(screenPt.x - t.x, screenPt.y - t.y) <= t.r + 22) {
        hit = true;
        const pts = 250 * game.combo;
        game.score += pts;
        game.combo = Math.min(5, game.combo + 1);
        game.shake = Math.max(game.shake, 7);
        addRing(t.x, t.y, 120, t.color);
        addPopup(t.x, t.y - 12, `CIBLE +${pts} (×${game.combo})`, t.color);
        tone(520, 960, 0.16, "sine", 0.08);
        return false;
      }
      return true;
    });
    return hit;
  }

  function band(index) {
    if (game.bands.has(index)) return game.bands.get(index);
    const tile = document.createElement("canvas");
    const density = Math.min(1, 1200 / game.width);
    tile.width = Math.ceil(game.width * density);
    tile.height = Math.ceil(bandHeight * density);
    const brush = tile.getContext("2d");
    brush.scale(tile.width / game.width, tile.height / bandHeight);
    brush.translate(0, -index * bandHeight);
    const floor = document.createElement("canvas");
    floor.width = tile.width;
    floor.height = tile.height;
    const backing = floor.getContext("2d");
    backing.setTransform(brush.getTransform());
    const item = { tile, brush, floor, backing };
    game.bands.set(index, item);
    return item;
  }

  function hBand(index, boxHeight) {
    if (game.hBands.has(index)) return game.hBands.get(index);
    const height = Math.max(120, Math.ceil(boxHeight));
    const scale = Math.min(1, 640 / height);
    const tile = document.createElement("canvas");
    tile.width = Math.ceil(hBandWidth * scale);
    tile.height = Math.ceil(height * scale);
    const brush = tile.getContext("2d");
    brush.scale(tile.width / hBandWidth, tile.height / height);
    brush.translate(-index * hBandWidth, 0);
    const floor = document.createElement("canvas");
    floor.width = tile.width;
    floor.height = tile.height;
    const backing = floor.getContext("2d");
    backing.setTransform(brush.getTransform());
    const item = { tile, brush, floor, backing, height };
    game.hBands.set(index, item);
    return item;
  }

  function pinSurface(space, box) {
    if (game.pinSurfaces.has(space)) return game.pinSurfaces.get(space);
    const w = Math.max(200, Math.ceil(box.width));
    const h = Math.max(160, Math.ceil(box.height));
    const scale = Math.min(1, 1000 / w);
    const tile = document.createElement("canvas");
    tile.width = Math.ceil(w * scale);
    tile.height = Math.ceil(h * scale);
    const brush = tile.getContext("2d");
    brush.scale(tile.width / w, tile.height / h);
    const floor = document.createElement("canvas");
    floor.width = tile.width;
    floor.height = tile.height;
    const backing = floor.getContext("2d");
    backing.setTransform(brush.getTransform());
    const item = { tile, brush, floor, backing, width: w, height: h };
    game.pinSurfaces.set(space, item);
    return item;
  }

  function polygon(vertices) {
    const path = new Path2D();
    path.moveTo(vertices[0].x, vertices[0].y);
    for (const point of vertices.slice(1)) path.lineTo(point.x, point.y);
    path.closePath();
    return path;
  }

  function paintFracture(brush, tip, dx, dy, length) {
    const joint = { x: tip.x + length * (0.44 * dx - 0.14 * dy), y: tip.y + length * (0.44 * dy + 0.14 * dx) };
    const end = { x: tip.x + length * dx, y: tip.y + length * dy };
    brush.fillStyle = "#090f1ed9";
    brush.fill(polygon([tip, joint, end, { x: joint.x + 2 * dy, y: joint.y - 2 * dx }, { x: tip.x + 4 * dy, y: tip.y - 4 * dx }]));
    const seam = new Path2D();
    seam.moveTo(tip.x, tip.y);
    seam.lineTo(joint.x, joint.y);
    seam.lineTo(end.x, end.y);
    seam.moveTo(joint.x, joint.y);
    seam.lineTo(joint.x + (dx - dy) * length * 0.3, joint.y + (dy + dx) * length * 0.3);
    brush.strokeStyle = "rgba(56, 189, 248, 0.6)";
    brush.lineWidth = 1.25;
    brush.stroke(seam);
  }

  function buildCraterShapes(p, radius, laser) {
    const count = laser ? 36 : 31;
    const phase = p.x * 0.089 + p.y * 0.053;
    const lip = [], ledge = [], foot = [], shadow = [];
    let extent = 0;
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count;
      const dx = Math.cos(a), dy = Math.sin(a);
      const grain = Math.sin(j * 73.37 + phase) * 1564.31;
      const noise = grain - Math.floor(grain);
      const r = laser
        ? radius * (0.96 + 0.015 * Math.sin(a * 5 + phase))
        : radius * (0.87 + 0.07 * Math.sin(a * 3 + phase) + 0.06 * Math.cos(a * 5 - phase) + 0.13 * (noise - 0.5));
      const depth = laser ? 4 : radius * (0.07 + 0.075 * noise + 0.05 * Math.max(0, -dy));
      extent = Math.max(extent, r);
      const shade = laser ? 1.5 : radius * (0.035 + 0.16 * Math.max(0, -dy * 0.85 - dx * 0.4));
      foot.push({ x: p.x + (r - shade) * dx, y: p.y + (r - shade) * dy });
      shadow.push({ x: p.x + r * dx, y: p.y + r * dy });
      ledge.push({ x: p.x + (r + depth * 0.7) * dx, y: p.y + (r + depth * 0.7) * dy });
      lip.push({ x: p.x + (r + depth) * dx, y: p.y + (r + depth) * dy });
    }
    return { count, phase, lip, ledge, foot, shadow, extent, opening: polygon(foot), rim: polygon(lip) };
  }

  function drawCraterOnSurface(brush, backing, shapes, radius, laser) {
    const { count, phase, lip, ledge, foot, shadow, opening, rim } = shapes;
    brush.save();
    brush.lineJoin = "round";
    if (laser) {
      brush.strokeStyle = "rgba(168, 85, 247, 0.5)";
      brush.lineWidth = 10;
      brush.stroke(rim);
      brush.fillStyle = "#1e1b4b";
      brush.fill(rim);
      brush.strokeStyle = "#38bdf8";
      brush.lineWidth = 2.6;
      brush.stroke(opening);
    } else {
      brush.fillStyle = "#334155";
      brush.fill(rim);
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count, a = (j * 2 * Math.PI) / count;
        const light = Math.round(35 + 22 * Math.cos(a - 0.9) + 8 * Math.sin(j * 13 + phase));
        brush.fillStyle = "hsl(220 26% " + light + "%)";
        brush.fill(polygon([lip[j], lip[k], ledge[k], ledge[j]]));
        brush.fillStyle = "hsl(216 24% " + (light + 22) + "%)";
        brush.fill(polygon([ledge[j], ledge[k], shadow[k], shadow[j]]));
        const cast = brush.createLinearGradient(shadow[j].x, shadow[j].y, foot[j].x, foot[j].y);
        cast.addColorStop(0, "#94a3b8");
        cast.addColorStop(0.5, "#e2e8f0");
        cast.addColorStop(1, "white");
        brush.fillStyle = cast;
        brush.fill(polygon([shadow[j], shadow[k], foot[k], foot[j]]));
        if (j % 6 === 1) paintFracture(brush, lip[j], Math.cos(a), Math.sin(a), radius * (0.18 + 0.15 * Math.abs(Math.sin(j + phase))));
      }
    }
    brush.restore();
    backing.fillStyle = "#fff";
    backing.fill(opening);
  }

  function damage(anchor, radius, laser, boxes) {
    const p = { x: anchor.lx, y: anchor.ly };
    const shapes = buildCraterShapes(p, radius, laser);
    const pad = radius * 1.65 + 12;

    if (anchor.space === "hscroll" && boxes.hscroll) {
      const minCol = Math.max(0, Math.floor((p.x - pad) / hBandWidth));
      const maxCol = Math.floor(Math.min(boxes.hscroll.width - 1, p.x + pad) / hBandWidth);
      for (let i = minCol; i <= maxCol; i++) {
        const { brush, backing } = hBand(i, boxes.hscroll.height);
        drawCraterOnSurface(brush, backing, shapes, radius, laser);
      }
      const pts = Math.round(shapes.extent * 1.2) * game.combo;
      game.score += pts;
      return pts;
    }

    if ((anchor.space === "pin-frise" && boxes.frisePin) || (anchor.space === "pin-rift" && boxes.riftPin)) {
      const box = anchor.space === "pin-frise" ? boxes.frisePin : boxes.riftPin;
      const { brush, backing } = pinSurface(anchor.space, box);
      drawCraterOnSurface(brush, backing, shapes, radius, laser);
      const pts = Math.round(shapes.extent * 1.2) * game.combo;
      game.score += pts;
      return pts;
    }

    const height = surfaceHeight();
    for (let i = Math.max(0, Math.floor((p.y - pad) / bandHeight)); i <= Math.floor(Math.min(height - 1, p.y + pad) / bandHeight); i++) {
      const { brush, backing } = band(i);
      drawCraterOnSurface(brush, backing, shapes, radius, laser);
    }
    const columns = Math.ceil(game.width / cell);
    let fresh = 0;
    for (let row = Math.max(0, Math.floor((p.y - shapes.extent) / cell)); row <= Math.floor(Math.min(height - 1, p.y + shapes.extent) / cell); row++) {
      for (let col = Math.max(0, Math.floor((p.x - shapes.extent) / cell)); col <= Math.floor(Math.min(game.width - 1, p.x + shapes.extent) / cell); col++) {
        const id = row * columns + col;
        if (!game.erased.has(id) && ink.isPointInPath(shapes.opening, (col + 0.5) * cell, (row + 0.5) * cell)) {
          game.erased.add(id);
          fresh++;
        }
      }
    }
    const points = fresh * 2 * game.combo;
    game.score += points;
    return points;
  }

  function hud() {
    byId("canon-score").textContent = game.score.toLocaleString("fr-FR");
    byId("canon-best").textContent = "Record " + Math.max(record, game.score).toLocaleString("fr-FR");
    if (comboEl) comboEl.textContent = "Combo ×" + game.combo;
    const total = Math.ceil(game.width / cell) * Math.ceil(surfaceHeight() / cell);
    const fraction = game.erased.size / total;
    byId("canon-count").textContent = Math.floor(100 * fraction) + " % effacé";
    if (fraction < 0.94 || game.won) return;
    game.won = true;
    stopFiring();
    saveRecord();
    game.shots.length = 0;
    document.documentElement.classList.add("canon-cleared");
    byId("canon-count").textContent = "100 % effacé";
    feedback.textContent = "Page blanche ! Échap ou un toucher pour restaurer.";
    tone(340, 800, 0.4, "sine", 0.09);
    finishTimer = setTimeout(() => {
      if (game?.won) document.documentElement.classList.add("canon-blank");
    }, 1400);
  }

  function saveRecord() {
    if (!game || game.score <= record) return;
    record = game.score;
    try { localStorage.setItem(key, String(record)); } catch {}
  }

  function punch(anchor, r, laser, now, boxes, mega = false) {
    const screenPt = Coords.projectAnchor(anchor, boxes, { x: scrollX, y: scrollY });
    const orbBoom = hitAuraOrbs(screenPt, now);
    const targetHit = hitBonusTargets(screenPt);
    const points = damage(anchor, r, laser, boxes);
    if (points > 0 && !orbBoom && !targetHit && Math.random() < 0.25) {
      game.combo = Math.min(5, game.combo + 1);
    }
    if (points && (!laser || now - game.lastEmbers > 80)) {
      if (game.bursts.length >= MAX_BURSTS) game.bursts.shift();
      game.bursts.push({ anchor, laser, mega, points, radius: r, color: mega ? PALETTE.boltMega : PALETTE.sparkA, at: now });
      game.lastEmbers = now;
    }
    if (mega) {
      game.shake = Math.max(game.shake, 11);
      addRing(screenPt.x, screenPt.y, 175, PALETTE.boltMega);
    }
    if (!laser) {
      tone(mega ? 120 : 185, mega ? 34 : 42, mega ? 0.26 : 0.16, "triangle", mega ? 0.13 : 0.1);
      if (points) debrisSound(mega);
    }
  }

  function setMode(nextMode) {
    if (!game) return;
    stopFiring();
    game.mode = nextMode;
    game.laser = nextMode === "laser";
    weapon.setAttribute("aria-pressed", String(nextMode === "laser"));
    weapon.textContent = nextMode === "laser" ? "Arme : Laser" : "Arme : Plasma";
    if (megaBtn) megaBtn.setAttribute("aria-pressed", String(nextMode === "mega"));
    layer.classList.toggle("fire-mode", nextMode === "laser");
    layer.classList.toggle("mega-mode", nextMode === "mega");
    feedback.textContent =
      nextMode === "laser"
        ? "Rayon continu actif : balayez la page et les boules d’aura !"
        : nextMode === "mega"
          ? "Méga-Onde prête : gros cratère + onde de choc violette !"
          : "Plasma rapide : tirez sur les boules Bleue & Rouge pour les faire exploser !";
    schedule();
  }

  function begin(trigger) {
    if (!game || game.won || game.trigger !== null) return;
    wakeAudio();
    game.trigger = trigger;
    const boxes = queryBoxes();
    const scroll = { x: scrollX, y: scrollY };
    if (game.mode === "laser") {
      game.previousAnchor = null;
      game.lastBurn = -Infinity;
      laserStroke(performance.now(), boxes, scroll);
    } else {
      const gun = cannon(game.aim);
      const anchor = Coords.resolveAnchor(game.aim, boxes, scroll);
      const mega = game.mode === "mega";
      const boltColor = mega ? PALETTE.boltMega : game.shotIdx++ % 2 ? PALETTE.boltRed : PALETTE.boltBlue;
      game.shots.push({ origin: { x: gun.x, y: gun.y }, anchor, mega, color: boltColor, at: performance.now() });
      game.lastShot = performance.now();
      tone(mega ? 280 : 580, mega ? 55 : 85, mega ? 0.24 : 0.14, "sawtooth", 0.065);
    }
    schedule();
  }

  function laserStroke(now, boxes = queryBoxes(), scroll) {
    const sc = scroll || { x: scrollX, y: scrollY };
    hum();
    if (now - game.lastBurn < 55) return;
    game.lastBurn = now;
    const anchor = Coords.resolveAnchor(game.aim, boxes, sc);
    const curScreen = Coords.projectAnchor(anchor, boxes, sc);
    const prevScreen = game.previousAnchor ? Coords.projectAnchor(game.previousAnchor, boxes, sc) : curScreen;
    if (game.previousAnchor && Math.hypot(curScreen.x - prevScreen.x, curScreen.y - prevScreen.y) < 1) return;
    const radius = Math.max(29, Math.min(game.width * 0.055, 72));
    const steps = Math.max(1, Math.ceil(Math.hypot(curScreen.x - prevScreen.x, curScreen.y - prevScreen.y) / (radius * 0.65)));
    for (let i = 1; i <= steps; i++) {
      const pt = {
        x: prevScreen.x + ((curScreen.x - prevScreen.x) * i) / steps,
        y: prevScreen.y + ((curScreen.y - prevScreen.y) * i) / steps,
      };
      punch(Coords.resolveAnchor(pt, boxes, sc), radius, true, now, boxes);
    }
    game.previousAnchor = anchor;
    hud();
  }

  function line(a, b, color, width) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawPinnedSurface(space, box) {
    const surface = game.pinSurfaces.get(space);
    if (!surface || !box) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.left, box.top, box.width, box.height);
    ctx.clip();
    ctx.drawImage(surface.tile, box.left, box.top, surface.width, surface.height);
    ctx.drawImage(surface.floor, box.left, box.top, surface.width, surface.height);
    ctx.restore();
  }

  function render(now) {
    frame = 0;
    if (!game) return;
    const dt = Math.min(0.05, (now - (game.lastFrame || now)) / 1000);
    game.lastFrame = now;

    if (now - game.lastSpawn > 3400) {
      game.lastSpawn = now;
      spawnTargetOrb();
    }
    for (const t of game.targets) {
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x < 100 || t.x > innerWidth - 100) t.vx *= -1;
      if (t.y < 80 || t.y > innerHeight - 160) t.vy *= -1;
    }
    game.shake = Math.max(0, (game.shake || 0) - dt * 36);

    ctx.save();
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (game.shake > 0.3 && !quiet()) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }

    if (game.won) {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, innerWidth, innerHeight);
      ctx.restore();
      return;
    }

    const boxes = queryBoxes();
    const scroll = { x: scrollX, y: scrollY };
    const burning = game.mode === "laser" && game.trigger !== null;
    if (burning) laserStroke(now, boxes, scroll);

    game.shots = game.shots.filter((shot) => {
      if (!quiet() && now - shot.at < 120) return true;
      const r = shot.mega ? Math.min(205, Math.max(125, game.width * 0.16)) : Math.min(146, Math.max(76, game.width * 0.115));
      punch(shot.anchor, r, false, now, boxes, shot.mega);
      hud();
      return false;
    });
    if (game.won) {
      ctx.restore();
      schedule();
      return;
    }

    for (let i = Math.floor(scrollY / bandHeight); i <= Math.floor((scrollY + innerHeight) / bandHeight); i++) {
      const strip = game.bands.get(i);
      if (strip) {
        const y = i * bandHeight - scrollY, width = surfaceWidth();
        ctx.drawImage(strip.tile, -scrollX, y, width, bandHeight);
        ctx.drawImage(strip.floor, -scrollX, y, width, bandHeight);
      }
    }

    drawPinnedSurface("pin-frise", boxes.frisePin);
    drawPinnedSurface("pin-rift", boxes.riftPin);

    if (boxes.hscroll && game.hBands.size) {
      const h = boxes.hscroll;
      if (h.bottom >= 0 && h.top <= innerHeight) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.max(0, h.left), Math.max(0, h.top), Math.min(innerWidth, h.right) - Math.max(0, h.left), Math.min(innerHeight, h.bottom) - Math.max(0, h.top));
        ctx.clip();
        const firstCol = Math.max(0, Math.floor((0 - h.left) / hBandWidth));
        const lastCol = Math.max(0, Math.floor((innerWidth - h.left) / hBandWidth));
        for (let col = firstCol; col <= lastCol; col++) {
          const strip = game.hBands.get(col);
          if (strip) {
            const x = h.left + col * hBandWidth;
            ctx.drawImage(strip.tile, x, h.top, hBandWidth, strip.height);
            ctx.drawImage(strip.floor, x, h.top, hBandWidth, strip.height);
          }
        }
        ctx.restore();
      }
    }

    // Cibles bonus flottantes
    for (const t of game.targets) {
      ctx.save();
      const grad = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, t.r * 1.4);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, t.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const pose = character(), gun = cannon(game.aim, pose);
    drawPlayer(ctx, pose, game.aim, quiet() ? 0 : Math.max(0, 1 - (now - game.lastShot) / 165) * pose.scale);

    for (const shot of game.shots) {
      const t = clamp((now - shot.at) / 120, 0, 1);
      const point = Coords.interpolateShot(shot.origin, shot.anchor, t, boxes, scroll);
      line(
        { x: point.x - (point.target.x - shot.origin.x) * 0.06, y: point.y - (point.target.y - shot.origin.y) * 0.06 },
        point,
        shot.color,
        shot.mega ? 12 : 7,
      );
    }

    if (burning) {
      line(gun, game.aim, PALETTE.beamGlow, 22);
      line(gun, game.aim, PALETTE.beamMid, 9);
      line(gun, game.aim, PALETTE.beamCore, 3);
    }

    game.rings = game.rings.filter((r) => {
      const t = (now - r.at) / 480;
      if (t >= 1) return false;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 16 + t * r.maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    game.bursts = game.bursts.filter((b) => {
      const t = (now - b.at) / 460;
      if (t >= 1) return false;
      const p = Coords.projectAnchor(b.anchor, boxes, scroll);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      const count = b.mega ? 26 : b.laser ? 8 : 16;
      if (!quiet()) {
        for (let i = 0; i < count; i++) {
          const a = i * 2.4 + b.anchor.lx * 0.013;
          const distance = b.radius * (b.laser ? 0.8 : 0.89) + t * ((b.mega ? 80 : 24) + i * 3.5);
          const size = b.mega ? 4 + (i % 5) : b.laser ? 2.5 : 3 + (i % 5);
          ctx.save();
          ctx.translate(p.x + Math.cos(a) * distance, p.y + Math.sin(a) * distance + 72 * t * t);
          ctx.rotate(a + (i % 2 ? 1 : -1) * t * 3);
          ctx.fillStyle = i % 3 === 0 ? PALETTE.sparkA : i % 3 === 1 ? PALETTE.sparkB : PALETTE.sparkV;
          ctx.beginPath();
          ctx.moveTo(-size, 0);
          ctx.lineTo(size * 0.5, -size * 0.6);
          ctx.lineTo(size * 0.9, size * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      if (!b.laser && b.points) {
        ctx.font = "bold 18px monospace";
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("+" + b.points, p.x + 10, p.y - 12);
      }
      ctx.restore();
      return true;
    });

    game.popups = game.popups.filter((pop) => {
      const t = (now - pop.at) / 950;
      if (t >= 1) return false;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.font = "bold 16px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#020617";
      ctx.fillText(pop.text, pop.x + 1, pop.y - t * 38 + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y - t * 38);
      ctx.restore();
      return true;
    });

    // Réticule réactif (vibre violet si on vise une aura explosable)
    const orbs = window.__AURA_ORBS__?.getOrbs?.() || [];
    const onOrb = orbs.some((o) => Math.hypot(game.aim.x - o.x, game.aim.y - o.y) <= o.radius + 32);
    ctx.beginPath();
    ctx.arc(game.aim.x, game.aim.y, onOrb ? 14 : 8, 0, 2 * Math.PI);
    ctx.strokeStyle = PALETTE.gunDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = onOrb ? "#c084fc" : game.mode === "mega" ? "#f43f5e" : game.mode === "laser" ? "#a855f7" : PALETTE.reticle;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
    if (burning || game.shots.length || game.bursts.length || game.rings.length || game.popups.length || game.targets.length) schedule();
  }

  function schedule() {
    if (game && !frame) frame = requestAnimationFrame(render);
  }
  function resize() {
    if (!game) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateScroll();
    schedule();
  }
  function updateScroll() {
    if (!game) return;
    range.value = String((1000 * scrollY) / Math.max(1, surfaceHeight() - innerHeight));
    schedule();
  }
  function enter() {
    if (game) return;
    game = {
      width: surfaceWidth(),
      scroll: scrollY,
      bands: new Map(),
      hBands: new Map(),
      pinSurfaces: new Map(),
      erased: new Set(),
      score: 0,
      combo: 1,
      shotIdx: 0,
      mode: "plasma",
      laser: false,
      shots: [],
      bursts: [],
      rings: [],
      popups: [],
      targets: [],
      shake: 0,
      lastFrame: performance.now(),
      lastSpawn: performance.now() - 2500,
      trigger: null,
      lastEmbers: -Infinity,
      lastShot: -Infinity,
      aim: { x: innerWidth / 2, y: innerHeight / 3 },
    };
    document.documentElement.classList.add("canon-active");
    layer.hidden = false;
    setMode("plasma");
    feedback.textContent = "Tirez sur les boules Bleue/Rouge pour les faire exploser ! (1/2/3 ou L pour armes)";
    if (!museumPage) {
      history.replaceState(history.state, "", hash);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    canvas.focus({ preventScroll: true });
    resize();
    hud();
    spawnTargetOrb();
  }
  function leave() {
    if (!game) return;
    const y = game.scroll;
    saveRecord();
    stopFiring();
    clearTimeout(finishTimer);
    cancelAnimationFrame(frame);
    frame = 0;
    game.bands.clear();
    game.hBands.clear();
    game.pinSurfaces.clear();
    game.shots.length = 0;
    game.bursts.length = 0;
    game.rings.length = 0;
    game.popups.length = 0;
    game.targets.length = 0;
    game.erased.clear();
    game = null;
    document.documentElement.classList.remove("canon-active", "canon-cleared", "canon-blank");
    layer.hidden = true;
    if (!museumPage && location.hash === hash) history.replaceState(history.state, "", "#casse-site");
    window.scrollTo({ top: y, behavior: "instant" });
    start.focus({ preventScroll: true });
  }

  window.addEventListener('kernel:snapshot', event => {
    event.detail.canon = game ? {active:true, score:game.score, weapon:game.mode, aim:game.aim, viewport:{width:innerWidth,height:innerHeight}, targets:game.targets, won:!!game.won} : {active:false};
  });
  window.addEventListener('kernel:command', event => {
    const {command:c} = event.detail;
    if (c.game !== 'canon') return;
    event.detail.handled = true;
    try {
      if (c.action === 'start') { enter(); return; }
      if (c.action === 'stop') { leave(); return; }
      if (!game) throw new Error('Démarrer le canon avant de le commander.');
      if (c.action === 'aim') { game.aim = {x:c.x*(innerWidth-1), y:c.y*(innerHeight-1)}; schedule(); }
      else if (c.action === 'weapon') setMode(c.weapon);
      else if (c.action === 'fire') { begin('remote'); stopFiring(); }
      else if (c.action === 'scroll') window.scrollTo({top:c.y*Math.max(0,surfaceHeight()-innerHeight),behavior:'instant'});
      else throw new Error('Commande canon inconnue.');
    } catch (error) { event.detail.error = error.message; }
  });
  window.addEventListener('kernel:disconnect', stopFiring);

  canvas.addEventListener("pointerdown", (e) => {
    if (!game || !e.isPrimary || e.button !== 0) return;
    if (game.won) {
      if (document.documentElement.classList.contains("canon-blank")) leave();
      return;
    }
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    game.aim = { x: e.clientX, y: e.clientY };
    begin(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!game || !e.isPrimary) return;
    game.aim = { x: e.clientX, y: e.clientY };
    schedule();
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(name, (e) => {
      if (game?.trigger === e.pointerId) stopFiring();
    });
  }
  document.addEventListener(
    "keydown",
    (e) => {
      if (!game || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        leave();
        return;
      }
      if (game.won) {
        if (e.key === "Enter" || e.code === "Space") {
          e.preventDefault();
          if (!e.repeat && document.documentElement.classList.contains("canon-blank")) leave();
        }
        return;
      }
      if (e.key === "Tab") {
        const items = [canvas, weapon, megaBtn, sound, range, stop].filter(Boolean);
        const idx = items.indexOf(document.activeElement);
        items[(idx + items.length + (e.shiftKey ? -1 : 1)) % items.length].focus({ preventScroll: true });
        e.preventDefault();
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "1") { setMode("plasma"); return; }
      if (k === "2" || k === "l") { if (!e.repeat) setMode(game.mode === "laser" ? "plasma" : "laser"); return; }
      if (k === "3" || k === "b") { if (!e.repeat) setMode(game.mode === "mega" ? "plasma" : "mega"); return; }
      if (e.target !== canvas) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) begin("keyboard");
        return;
      }
      const delta = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
      if (delta) {
        e.preventDefault();
        game.aim.x = clamp(game.aim.x + delta[0], 0, innerWidth - 1);
        game.aim.y = clamp(game.aim.y + delta[1], 0, innerHeight - 1);
        schedule();
      }
    },
    true,
  );
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" && game?.trigger === "keyboard") stopFiring();
  });
  weapon.addEventListener("click", () => {
    setMode(game?.mode === "laser" ? "plasma" : "laser");
    canvas.focus({ preventScroll: true });
  });
  if (megaBtn) {
    megaBtn.addEventListener("click", () => {
      setMode(game?.mode === "mega" ? "plasma" : "mega");
      canvas.focus({ preventScroll: true });
    });
  }
  sound.addEventListener("click", () => {
    muted = !muted;
    stopFiring();
    sound.setAttribute("aria-pressed", String(!muted));
    sound.textContent = muted ? "Son coupé" : "Son activé";
    if (!muted) {
      wakeAudio();
      tone(360, 480, 0.12, "sine", 0.06);
    }
  });
  range.addEventListener("input", () => {
    game.previousAnchor = null;
    window.scrollTo({ top: (range.valueAsNumber / 1000) * (surfaceHeight() - innerHeight), behavior: "instant" });
  });
  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("blur", stopFiring);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopFiring();
      saveRecord();
    }
  });
  window.addEventListener("pagehide", saveRecord);
  window.addEventListener("hashchange", () => {
    if (!museumPage && location.hash === hash) enter();
    else leave();
  });
  if (museumPage) window.addEventListener("popstate", leave);
  start.hidden = false;
  start.addEventListener("click", enter);
  stop.addEventListener("click", leave);
  if (!museumPage && location.hash === hash) enter();
})();
