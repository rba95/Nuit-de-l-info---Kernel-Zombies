(function () {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const dialog = $("#demolition-game");
  const canvas = $("#breaker-canvas");
  const context = canvas.getContext("2d");
  const launchers = [...document.querySelectorAll("[data-open-breaker]")];
  if (!context || !window.CasseSiteEngine) return;
  const { Game } = window.CasseSiteEngine;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const catalogue = JSON.parse($("#catalogue").textContent);
  const source = {
    brand: $(".brand").textContent.trim(),
    title: [...$("#titre").children].map((node) => node.textContent.trim()).join(" "),
    navigation: [...document.querySelectorAll(".masthead nav a")].map((node) => node.textContent.trim()),
    footer: $("footer .footer-inner span").textContent.trim(),
    exhibits: [...catalogue.vitrines].sort((a, b) => a.annee - b.annee),
    code: [...document.querySelectorAll("html, head, head > title, body, .masthead, .masthead nav, body > main, #hall, #titre, #noeud, #plan, #plan noscript article, #visite, #carnet, body > footer")].slice(0, 20).map((node) =>
      "<" + node.tagName.toLowerCase() + (node.id ? ' id="' + node.id + '"' : "") + ">")
  };
  const arena = $("#breaker-arena");
  const overlay = $("#breaker-overlay");
  const action = $("#breaker-action");
  const modes = $("#breaker-modes");
  const closeButton = $("#breaker-close");
  const pauseButton = $("#breaker-pause");
  const pulseButton = $("#breaker-pulse");
  const soundButton = $("#breaker-sound");
  const stateHeading = $("#breaker-heading");
  const stateDescription = $("#breaker-description");
  const stateEyebrow = $("#breaker-eyebrow");
  const stateNote = $("#breaker-note");
  const returnButton = $("#breaker-return");
  const notice = $("#breaker-announcement");
  const particles = [], popups = [], rings = [];
  const keys = new Set();
  const records = { arcade: 0, detente: 0 };
  const missions = [
    ["On attaque la façade.", "Le titre, la navigation et les murs du musée sont devenus des briques. La première impression va prendre un coup."],
    ["Les vitrines volent en éclats.", "Huit vitrines, huit souvenirs. Brisez leurs trois couches pour libérer les archives réelles et les futurs possibles."],
    ["Le bug est dans le code.", "Dernière couche : les balises de cette page. Le bug de 2046 résiste à cinq impacts. Faites-le disparaître pour reconstruire le musée."]
  ];
  const bonusLabels = { wide: "Grand angle · raquette élargie", multi: "Écho · multiballe !", slow: "Temps suspendu · 8 secondes" };
  const bonusColors = { wide: "#d7ff83", multi: "#c6acff", slow: "#91d5f5" };
  const formatScore = (score) => {
    const digits = String(Math.max(0, Math.floor(score))).padStart(6, "0");
    let out = "";
    for (let i = 0; i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 === 0) out += " ";
      out += digits[i];
    }
    return out;
  };
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  let game = null;
  let preview = null;
  let frameId = 0;
  let previousTime = 0;
  let uiState = "";
  let restoreFocus = null;
  let view = { width: 0, height: 0, scale: 1, x: 0, y: 0, ratio: 1, worldHeight: 720 };
  let storageAvailable = true;
  let sound = false;
  let audio = null;
  let toastEnd = 0;
  let shake = 0;
  let rebuildAt = 0;
  let lastSound = 0;
  for (const mode of ["arcade", "detente"]) {
    try { records[mode] = Math.max(0, Number(localStorage.getItem("kernel-zombies.casse-site." + mode + ".v1")) || 0); }
    catch { storageAvailable = false; }
  }

  function selectedMode() { return $("input[name='breaker-mode']:checked").value; }
  function announce(message) { notice.textContent = message; }
  function toast(message) {
    $("#breaker-toast").textContent = message;
    $("#breaker-toast").dataset.visible = "true";
    toastEnd = performance.now() + 2100;
    announce(message);
  }

  function playSound(kind) {
    if (!sound || !audio || audio.state !== "running") return;
    const now = audio.currentTime;
    if (kind === "hit" && now - lastSound < .035) return;
    lastSound = now;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const frequencies = { hit: 360, break: 590, paddle: 185, bonus: 860, pulse: 95, won: 1040, life: 130, launch: 300 };
    const start = frequencies[kind] || 240;
    oscillator.type = kind === "pulse" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(start * (kind === "life" ? .4 : 1.65), now + .12);
    gain.gain.setValueAtTime(.055, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + .18);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(now); oscillator.stop(now + .2);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  async function toggleSound() {
    sound = !sound;
    if (sound) {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        audio ||= new Audio();
        await audio.resume();
      } catch {
        sound = false;
        toast("Le son n’est pas disponible dans ce navigateur.");
      }
    }
    soundButton.setAttribute("aria-pressed", String(sound));
    soundButton.setAttribute("aria-label", sound ? "Couper le son" : "Activer le son");
    soundButton.textContent = sound ? "Son : oui" : "Son : non";
    if (sound) playSound("bonus");
  }

  function recordScore() {
    if (game.score <= records[game.mode]) return;
    records[game.mode] = game.score;
    try { localStorage.setItem("kernel-zombies.casse-site." + game.mode + ".v1", String(game.score)); }
    catch { storageAvailable = false; }
  }

  function sync() {
    const state = game?.state || "intro";
    const currentMode = ["intro", "won", "lost"].includes(state) ? selectedMode() : game.mode;
    setText($("#breaker-best"), formatScore(records[currentMode]));
    setText($("#breaker-storage"), storageAvailable ? "Record " + (currentMode === "detente" ? "Balade" : "Arcade") + " · conservé dans ce navigateur." : "Stockage indisponible : record conservé pour cette visite.");
    if (game) {
      setText($("#breaker-score"), formatScore(game.score));
      setText($("#breaker-level"), "0" + (game.level + 1) + " / 03");
      setText($("#breaker-lives"), "● ".repeat(game.lives).trim() || "—");
      $("#breaker-lives").setAttribute("aria-label", game.lives + " vie" + (game.lives > 1 ? "s" : ""));
      setText($("#breaker-combo"), "×" + game.multiplier);
      const progress = Math.round((game.total - game.remaining) / game.total * 100);
      $("#breaker-progress-fill").style.width = progress + "%";
      setText($("#breaker-progress-text"), (game.total - game.remaining) + " / " + game.total + " éléments démolis · " + (game.mode === "detente" ? "Balade" : "Arcade"));
      $("#breaker-charge-fill").style.transform = "scaleX(" + game.charge / 100 + ")";
      setText($("#breaker-charge-label"), game.charge >= 100 ? "Onde prête · Espace" : "Onde de choc · " + game.charge + " %");
      pulseButton.disabled = state !== "running" || game.charge < 100;
      pulseButton.dataset.ready = String(game.charge >= 100);
      const activeEffects = [game.effects.wide ? "Raquette large · " + Math.ceil(game.effects.wide) + " s" : "", game.effects.slow ? "Ralenti · " + Math.ceil(game.effects.slow) + " s" : ""].filter(Boolean);
      $("#breaker-effect").hidden = !activeEffects.length;
      setText($("#breaker-effect"), activeEffects.join(" / "));
      setText($("#breaker-mission-title"), missions[game.level][0]);
      setText($("#breaker-mission-text"), missions[game.level][1]);
    }
    pauseButton.disabled = !["running", "ready", "paused"].includes(state);
    setText(pauseButton, state === "paused" ? "Reprendre" : "Pause");
    if (uiState === state) return;
    uiState = state;
    overlay.hidden = state === "running";
    modes.hidden = !["intro", "won", "lost"].includes(state);
    returnButton.hidden = !["won", "lost"].includes(state);
    returnButton.textContent = state === "won" ? "Retour au musée reconstruit" : "Retour au musée";
    if (state === "running") {
      canvas.focus({ preventScroll: true });
      return;
    }
    $("#breaker-toast").dataset.visible = "false";
    if (state === "intro") return;
    const cleared = source.exhibits.length;
    const views = {
      ready: ["La balle est à vous.", "Encore un peu de casse ?", "Il reste " + game?.remaining + " éléments à démolir. Placez la raquette, puis lancez une nouvelle balle.", "Lancer la balle", "Souris, doigt ou flèches pour viser. Espace pour lancer."],
      paused: ["Le chantier peut attendre.", "On souffle un peu.", "Votre partie est en pause. Le score, les bonus et les vies vous attendent ici.", "Reprendre la partie", "La partie se met aussi en pause quand vous changez d’onglet."],
      between: ["Manche " + (game?.level + 1) + " démontée.", game?.level === 0 ? "La façade est tombée." : "Les souvenirs sont libérés.", game?.level === 0 ? "Prochaine cible : les huit vitrines du musée. Leur date, leur objet et leur cartel deviennent les briques suivantes." : "Il reste une dernière couche à casser : le code de cette page et le bug de 2046.", "Manche suivante", "+" + game?.lives * 250 + " points de fin de manche. Votre charge d’onde est conservée."],
      won: ["Démolition terminée. Mémoire sauvegardée.", "Tout cassé.<br><em>Tout reconstruit.</em>", formatScore(game?.score || 0) + " points · " + cleared + " archives retrouvées. Le bug est effacé. Les Archives de demain peuvent rouvrir leurs portes.", "Rejouer", "Meilleur enchaînement : " + game?.maxCombo + " briques. Merci pour les travaux."],
      lost: ["Fin de chantier, pour cette fois.", "Le site a tenu bon.", formatScore(game?.score || 0) + " points et " + game?.destroyed + " éléments démolis. Reprenez votre revanche, ou essayez Balade pour une raquette plus grande et cinq vies.", "Retenter la démolition", "Astuce : attrapez les bonus avec la raquette. L’onde efface quatre briques, même les plus résistantes."]
    };
    const [eyebrow, title, description, label, note] = views[state];
    stateEyebrow.textContent = eyebrow;
    stateHeading.innerHTML = title;
    stateDescription.textContent = description;
    action.textContent = label;
    stateNote.textContent = note;
    announce(eyebrow + " " + description);
    if (dialog.open) action.focus({ preventScroll: true });
  }

  function act() {
    if (!game || ["won", "lost"].includes(game.state)) {
      game = new Game(source, { mode: selectedMode(), height: view.worldHeight });
      particles.length = popups.length = rings.length = 0;
      rebuildAt = 0;
      game.launch();
    } else if (game.state === "paused") {
      game.resume();
      if (game.state === "ready") game.launch();
    } else if (game.state === "between") {
      game.nextLevel();
      game.launch();
    } else if (game.state === "ready") game.launch();
    sync();
  }

  function togglePause() {
    if (!game) return;
    if (game.state === "paused") game.resume();
    else game.pause();
    keys.clear();
    sync();
  }

  function resize() {
    if (!dialog.open) return;
    const box = arena.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const height = clamp(Math.round(960 * box.height / box.width), 680, 1450);
    const scale = Math.min(box.width / 960, box.height / height);
    if (game && view.width && Math.abs(view.width - box.width) > 40 && game.state === "running") game.pause();
    view = { width: box.width, height: box.height, scale, x: (box.width - 960 * scale) / 2, y: (box.height - height * scale) / 2, worldHeight: height, ratio: Math.min(devicePixelRatio || 1, 2) };
    canvas.width = Math.round(box.width * view.ratio);
    canvas.height = Math.round(box.height * view.ratio);
    if (game) game.resize(height);
    if (!preview) preview = new Game(source, { height });
    else preview.resize(height);
    sync();
  }

  function openGame(event) {
    if (dialog.open) return;
    restoreFocus = event?.currentTarget || launchers[0];
    dialog.showModal();
    try { history.replaceState(history.state, "", "#casse-briques-jouer"); } catch { /* file:// peut bloquer History. */ }
    resize();
    uiState = "";
    sync();
    previousTime = 0;
    frameId = requestAnimationFrame(frame);
    action.focus({ preventScroll: true });
  }

  function closeGame() { dialog.close(); }
  dialog.addEventListener("close", () => {
    if (game) { game.pause(); recordScore(); }
    cancelAnimationFrame(frameId);
    frameId = 0;
    keys.clear();
    try { history.replaceState(history.state, "", "#casse-site"); } catch { /* La visite reste utilisable hors ligne. */ }
    restoreFocus?.focus({ preventScroll: true });
  });
  launchers.forEach((button) => { button.hidden = false; button.addEventListener("click", openGame); });
  action.addEventListener("click", act);
  closeButton.addEventListener("click", closeGame);
  returnButton.addEventListener("click", (event) => { event.preventDefault(); closeGame(); });
  pauseButton.addEventListener("click", togglePause);
  pulseButton.addEventListener("click", () => { game?.pulse(); canvas.focus({ preventScroll: true }); });
  soundButton.addEventListener("click", toggleSound);
  modes.addEventListener("change", sync);
  window.addEventListener("hashchange", () => { if (location.hash === "#casse-briques-jouer") openGame(); else if (dialog.open) closeGame(); });
  new ResizeObserver(resize).observe(arena);

  const movePaddle = (event) => {
    if (!game || !["running", "ready"].includes(game.state)) return;
    const box = canvas.getBoundingClientRect();
    game.aim((event.clientX - box.left - view.x) / view.scale);
  };
  canvas.addEventListener("pointermove", movePaddle);
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    movePaddle(event);
    if (game?.state === "ready") act();
  });
  window.addEventListener("keydown", (event) => {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement) return;
    if (["ArrowLeft", "ArrowRight", "a", "d", "q", "A", "D", "Q"].includes(event.key)) {
      if (game && ["running", "ready"].includes(game.state)) { event.preventDefault(); keys.add(event.key.toLowerCase()); }
    } else if (event.code === "Space" && event.target.tagName !== "BUTTON" && event.target.tagName !== "A") {
      event.preventDefault();
      if (event.repeat) return;
      if (game?.state === "running") game.pulse(); else act();
    } else if (event.key.toLowerCase() === "p" && !event.repeat) {
      event.preventDefault(); togglePause();
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  function autoPause() {
    keys.clear();
    if (dialog.open && game?.state === "running") { game.pause(); sync(); }
  }
  window.addEventListener("blur", autoPause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); });

  function scatter(brick) {
    if (reduced.matches) return;
    for (let i = 0; i < 13 && particles.length < 320; i++) {
      particles.push({ x: brick.x + Math.random() * brick.width, y: brick.y + Math.random() * brick.height, vx: (Math.random() - .5) * 270, vy: -70 - Math.random() * 200, rotation: Math.random() * 6, spin: (Math.random() - .5) * 10, size: 3 + Math.random() * 9, age: 0, life: .5 + Math.random() * .55, color: brick.color });
    }
  }

  function consumeEvents(now) {
    if (!game) return;
    for (const event of game.drain()) {
      if (["hit", "break", "paddle", "bonus", "pulse", "won", "life", "launch"].includes(event.type)) playSound(event.type);
      if (event.type === "break") {
        scatter(event.brick);
        shake = reduced.matches ? 0 : .15;
        if (popups.length < 12 && !reduced.matches) popups.push({ x: event.brick.x + event.brick.width / 2, y: event.brick.y, text: "+" + 100 * Math.min(5, 1 + Math.floor(event.combo / 4)), color: event.brick.color, age: 0 });
        if (event.combo % 8 === 0) toast("Combo de " + event.combo + " · ×" + Math.min(5, 1 + Math.floor(event.combo / 4)) + " !");
      }
      if (event.type === "bonus") toast(bonusLabels[event.bonus]);
      if (event.type === "pulse") { rings.push({ x: event.x, y: event.y, age: 0 }); toast("Onde de choc · quatre briques effacées"); }
      if (event.type === "life") announce("Balle perdue. " + game.lives + " vies restantes.");
      if (event.type === "level") toast("Manche " + (event.level + 1) + " · " + ["La façade", "Les vitrines", "Le code source"][event.level]);
      if (["won", "lost", "between"].includes(event.type)) recordScore();
      if (event.type === "won") { rebuildAt = now; shake = 0; }
    }
  }

  function rect(x, y, width, height, radius = 4) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  }

  function label(text, x, y, maxWidth) {
    let value = text;
    if (context.measureText(value).width > maxWidth) {
      while (value.length > 1 && context.measureText(value + "…").width > maxWidth) value = value.slice(0, -1);
      value += "…";
    }
    context.fillText(value, x, y);
  }

  function paintBrick(brick, alpha = 1) {
    if (!brick.hp) return;
    context.save();
    context.globalAlpha = alpha;
    const { x, y, width, height, color } = brick;
    context.fillStyle = "#00000036";
    rect(x, y + 4, width, height); context.fill();
    context.fillStyle = color;
    rect(x, y, width, height); context.fill();
    context.fillStyle = "#ffffff40";
    context.fillRect(x + 5, y + 2, width - 10, 2);
    context.fillStyle = "#1c1c25";
    const title = brick.kind === "title";
    context.font = title ? "italic 42px Georgia, serif" : (brick.kind === "code" ? "17px" : height > 50 ? "19px" : "14px") + " 'Courier New', monospace";
    context.textAlign = "center"; context.textBaseline = "middle";
    label(brick.label, x + width / 2, y + height / 2 - (brick.maxHp > 1 ? 3 : 0), width - 18);
    if (brick.maxHp > 1) {
      for (let i = 0; i < brick.maxHp; i++) {
        context.fillStyle = i < brick.hp ? "#1c1c2588" : "#1c1c2522";
        context.fillRect(x + width / 2 - brick.maxHp * 6 + i * 12, y + height - 10, 7, 3);
      }
    }
    if (brick.hp < brick.maxHp) {
      context.strokeStyle = "#1b192a66"; context.lineWidth = 2;
      context.beginPath(); context.moveTo(x + width * .7, y); context.lineTo(x + width * .65, y + height * .38); context.lineTo(x + width * .73, y + height * .55); context.lineTo(x + width * .66, y + height); context.stroke();
    }
    context.restore();
  }

  function paintReconstruction(now) {
    const progress = reduced.matches ? 1 : clamp((now - rebuildAt) / 1500, 0, 1);
    source.exhibits.forEach((exhibit, i) => {
      const x = 42 + (i % 4) * 222;
      const y = 80 + Math.floor(i / 4) * 146 + (1 - progress) * (i % 2 ? -50 : 50);
      paintBrick({ x, y, width: 210, height: 120, color: exhibit.couleur, label: String(exhibit.annee) + " · " + exhibit.objet, hp: 1, maxHp: 1, kind: "exhibit" }, progress);
    });
  }

  function paint(now) {
    const world = game || preview;
    if (!world) return;
    context.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
    context.fillStyle = "#1b1c23";
    context.fillRect(0, 0, view.width, view.height);
    context.translate(view.x, view.y);
    context.scale(view.scale, view.scale);
    if (shake && !reduced.matches) context.translate((Math.random() - .5) * shake * 22, (Math.random() - .5) * shake * 22);
    context.strokeStyle = "#c6acff09"; context.lineWidth = 1;
    context.beginPath();
    for (let x = 0; x <= 960; x += 48) { context.moveTo(x, 0); context.lineTo(x, world.height); }
    for (let y = 0; y <= world.height; y += 48) { context.moveTo(0, y); context.lineTo(960, y); }
    context.stroke();
    context.strokeStyle = "#c6acff33";
    context.beginPath(); context.moveTo(14, 14); context.lineTo(14, world.height - 18); context.moveTo(946, 14); context.lineTo(946, world.height - 18); context.moveTo(14, 14); context.lineTo(946, 14); context.stroke();
    context.strokeStyle = "#ffab9233"; context.setLineDash([6, 12]);
    context.beginPath(); context.moveTo(24, world.height - 20); context.lineTo(936, world.height - 20); context.stroke(); context.setLineDash([]);
    if (world.state === "won") paintReconstruction(now);
    else world.bricks.forEach((brick) => paintBrick(brick));
    for (const drop of world.drops) {
      const color = bonusColors[drop.type];
      context.fillStyle = color; rect(drop.x - 19, drop.y - 17, 38, 34, 6); context.fill();
      context.fillStyle = "#191d21"; context.font = "bold 24px sans-serif"; context.textAlign = "center"; context.textBaseline = "middle";
      context.fillText({ wide: "↔", multi: "●", slow: "≈" }[drop.type], drop.x, drop.y);
    }
    const paddle = world.paddle;
    context.shadowColor = "#d7ff8344"; context.shadowBlur = reduced.matches ? 0 : 20;
    context.fillStyle = world.effects.wide ? "#ebffbb" : "#d7ff83";
    rect(paddle.x - paddle.width / 2, paddle.y, paddle.width, paddle.height, 7); context.fill();
    context.shadowBlur = 0;
    context.fillStyle = "#ffffff99"; rect(paddle.x - 18, paddle.y + 3, 36, 3, 1); context.fill();
    for (const ball of world.balls) {
      if (!reduced.matches) ball.trail.forEach((point, i) => {
        context.fillStyle = "rgba(215,255,131," + i / ball.trail.length * .22 + ")";
        context.beginPath(); context.arc(point.x, point.y, 3 + i / ball.trail.length * 5, 0, Math.PI * 2); context.fill();
      });
      context.shadowColor = "#fff6dc88"; context.shadowBlur = reduced.matches ? 0 : 16;
      context.fillStyle = "#fff7dd"; context.beginPath(); context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); context.fill(); context.shadowBlur = 0;
    }
    for (const particle of particles) {
      context.save(); context.globalAlpha = 1 - particle.age / particle.life; context.translate(particle.x, particle.y); context.rotate(particle.rotation); context.fillStyle = particle.color; context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * .6); context.restore();
    }
    for (const popup of popups) {
      context.globalAlpha = 1 - popup.age; context.fillStyle = popup.color; context.font = "bold 24px 'Courier New', monospace"; context.textAlign = "center"; context.fillText(popup.text, popup.x, popup.y - popup.age * 40);
    }
    context.globalAlpha = 1;
    if (!reduced.matches) for (const ring of rings) {
      context.strokeStyle = "rgba(215,255,131," + (1 - ring.age) * .8 + ")"; context.lineWidth = 3; context.beginPath(); context.arc(ring.x, ring.y, ring.age * 900, 0, Math.PI * 2); context.stroke();
    }
    if (world.state === "running" && world.remaining <= 4) {
      context.fillStyle = "#c6acff88"; context.font = "15px 'Courier New', monospace"; context.textAlign = "center";
      context.fillText(world.remaining + " ÉLÉMENT" + (world.remaining > 1 ? "S" : "") + " AVANT LA SUITE", 480, world.height - 95);
    }
  }

  function frame(now) {
    if (!dialog.open) return;
    const dt = previousTime ? Math.min((now - previousTime) / 1000, .05) : 0;
    previousTime = now;
    const left = keys.has("arrowleft") || keys.has("a") || keys.has("q");
    const right = keys.has("arrowright") || keys.has("d");
    game?.step(dt, Number(right) - Number(left));
    consumeEvents(now);
    const animate = !game || !["paused", "ready"].includes(game.state);
    if (animate) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i]; particle.age += dt; particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 500 * dt; particle.rotation += particle.spin * dt;
        if (particle.age >= particle.life) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) { popups[i].age += dt; if (popups[i].age >= 1) popups.splice(i, 1); }
      for (let i = rings.length - 1; i >= 0; i--) { rings[i].age += dt; if (rings[i].age >= 1) rings.splice(i, 1); }
      shake = Math.max(0, shake - dt);
    }
    if (now > toastEnd) $("#breaker-toast").dataset.visible = "false";
    sync();
    paint(now);
    frameId = requestAnimationFrame(frame);
  }
  if (location.hash === "#casse-briques-jouer") openGame();
})();
