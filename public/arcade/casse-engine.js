/* Moteur indépendant du DOM : mêmes règles sur ordinateur et sur mobile. */
(function (root) {
  "use strict";
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const BONUS = ["wide", "multi", "slow"];

  class Game {
    constructor(source, options = {}) {
      this.source = source;
      this.width = 960;
      this.height = options.height || 720;
      this.mode = options.mode === "detente" ? "detente" : "arcade";
      this.random = options.random || Math.random;
      this.score = 0;
      this.lives = this.mode === "detente" ? 5 : 3;
      this.level = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.charge = 0;
      this.destroyed = 0;
      this.elapsed = 0;
      this.events = [];
      this.effects = { wide: 0, slow: 0 };
      this.paddle = { x: 480, y: this.height - 54, width: this.basePaddle, height: 14 };
      this.targetX = 480;
      this.loadLevel();
    }

    get basePaddle() { return this.mode === "detente" ? 175 : 138; }
    get speed() {
      return (this.mode === "detente" ? 425 : 510) + this.level * 45 + Math.min(this.destroyed, 55) * 2;
    }
    get multiplier() { return Math.min(5, 1 + Math.floor(this.combo / 4)); }
    get remaining() { return this.bricks.filter((brick) => brick.hp > 0).length; }

    emit(type, extra = {}) { this.events.push({ type, ...extra }); }
    drain() { return this.events.splice(0); }

    loadLevel() {
      this.effects = { wide: 0, slow: 0 };
      this.paddle.width = this.basePaddle;
      this.drops = [];
      this.bricks = this.makeBricks();
      this.total = this.bricks.length;
      this.combo = 0;
      this.state = "ready";
      this.balls = [this.newBall(this.paddle.x, this.paddle.y - 20)];
      this.emit("level", { level: this.level });
    }

    makeBricks() {
      const bricks = [];
      const width = this.width;
      const add = (x, y, w, h, label, color, hp = 1, kind = "text") => {
        bricks.push({ x, y, width: w, height: h, label, color, hp, maxHp: hp, kind, id: bricks.length });
      };
      const lavender = "#c6acff", lime = "#d7ff83", blue = "#91d5f5";
      if (this.level === 0) {
        add(42, 42, 264, 42, this.source.brand, lavender, 2, "brand");
        const nav = this.source.navigation.slice(0, 4);
        nav.forEach((text, i) => add(320 + i * 150, 42, 138, 42, text, lavender));
        const words = this.source.title.split(/\s+/).filter(Boolean);
        const cell = (width - 100) / words.length;
        words.forEach((word, i) => add(42 + i * cell, 104, cell - 10, 78, word, lime, 2, "title"));
        ["EXPOSITION", "2006 — 2046", "ENTRER AU MUSÉE", "EXPLORER LE PLAN"].forEach((text, i) =>
          add(42 + i * 222, 202, 210, 43, text, i % 2 ? blue : lavender));
        for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++)
          add(42 + col * 148, 264 + row * 49, 136, 37, row === 0 ? "ARCHIVE / " + String(col + 1).padStart(2, "0") : "MÉMOIRE 2046", row ? lavender : blue);
        add(42, 381, 876, 32, this.source.footer, lavender, 2, "footer");
      } else if (this.level === 1) {
        this.source.exhibits.forEach((exhibit, i) => {
          const x = 42 + (i % 4) * 222, y = 44 + Math.floor(i / 4) * 162;
          add(x, y, 210, 61, String(exhibit.annee) + " / " + exhibit.objet, exhibit.couleur, 2, "exhibit");
          add(x, y + 71, 210, 34, exhibit.nature, lavender);
          add(x, y + 115, 210, 28, exhibit.salle === "avenir" ? "IMAGINER DEMAIN" : "ARCHIVE DOCUMENTÉE", blue);
        });
      } else {
        const tags = this.source.code;
        tags.forEach((tag, i) => add(42 + (i % 4) * 222, 42 + Math.floor(i / 4) * 60, 210, 47, tag, [lavender, blue, lime][Math.floor(i / 4) % 3], i < 4 ? 2 : 1, "code"));
        add(195, 376, 570, 53, "LE BUG DE 2046", "#ffab92", 5, "bug");
      }
      return bricks;
    }

    newBall(x, y, vx = 0, vy = 0) { return { x, y, vx, vy, radius: 9, trail: [] }; }

    launch() {
      if (this.state !== "ready") return false;
      const ball = this.balls[0];
      ball.vx = this.speed * .34 * (this.random() < .5 ? -1 : 1);
      ball.vy = -this.speed * Math.sqrt(1 - .34 ** 2);
      this.state = "running";
      this.emit("launch");
      return true;
    }

    aim(x) { this.targetX = clamp(x, this.paddle.width / 2 + 8, this.width - this.paddle.width / 2 - 8); }

    pause() {
      if (!["running", "ready"].includes(this.state)) return false;
      this.resumeState = this.state;
      this.state = "paused";
      return true;
    }

    resume() {
      if (this.state !== "paused") return false;
      this.state = this.resumeState;
      return true;
    }

    nextLevel() {
      if (this.state !== "between") return false;
      this.level++;
      this.loadLevel();
      return true;
    }

    resize(height) {
      const previous = this.height;
      this.height = height;
      this.paddle.y = height - 54;
      for (const ball of this.balls) {
        ball.y = clamp(ball.y * height / previous, ball.radius, this.paddle.y - ball.radius - 2);
        ball.trail = [];
      }
      for (const drop of this.drops) drop.y *= height / previous;
      if (this.state === "ready" || (this.state === "paused" && this.resumeState === "ready")) {
        this.balls[0].y = this.paddle.y - 20;
      }
    }

    hit(brick, fromPulse = false) {
      if (brick.hp <= 0) return;
      brick.hp--;
      this.emit("hit", { brick: { ...brick }, pulse: fromPulse });
      if (brick.hp > 0) { this.score += 15; return; }
      this.destroyed++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += 100 * this.multiplier;
      this.charge = Math.min(100, this.charge + (fromPulse ? 0 : 13));
      this.emit("break", { brick: { ...brick }, combo: this.combo });
      if (this.destroyed % 5 === 0) {
        const type = BONUS[(Math.floor(this.destroyed / 5) - 1) % BONUS.length];
        this.drops.push({ x: brick.x + brick.width / 2, y: brick.y + brick.height / 2, type });
      }
      if (!this.remaining) {
        this.score += this.lives * 250;
        this.state = this.level === 2 ? "won" : "between";
        this.emit(this.state);
      }
    }

    pulse() {
      if (this.state !== "running" || this.charge < 100) return false;
      this.charge = 0;
      const ball = this.balls[0];
      const candidates = this.bricks.filter((b) => b.hp > 0).sort((a, b) =>
        Math.hypot(a.x + a.width / 2 - ball.x, a.y + a.height / 2 - ball.y) -
        Math.hypot(b.x + b.width / 2 - ball.x, b.y + b.height / 2 - ball.y));
      this.emit("pulse", { x: ball.x, y: ball.y });
      for (const brick of candidates.slice(0, 4)) {
        while (brick.hp > 0) this.hit(brick, true);
      }
      return true;
    }

    collect(type) {
      if (type === "wide") {
        this.effects.wide = 12;
        this.paddle.width = this.basePaddle * 1.5;
        this.paddle.x = clamp(this.paddle.x, this.paddle.width / 2 + 8, this.width - this.paddle.width / 2 - 8);
        this.aim(this.targetX);
      }
      if (type === "slow") this.effects.slow = 8;
      if (type === "multi" && this.balls.length < 3) {
        const ball = this.balls[0];
        const angle = Math.atan2(ball.vy, ball.vx);
        for (const delta of [-.42, .42]) {
          if (this.balls.length >= 3) break;
          this.balls.push(this.newBall(ball.x, ball.y, Math.cos(angle + delta) * this.speed, Math.sin(angle + delta) * this.speed));
        }
      }
      this.score += 75;
      this.emit("bonus", { bonus: type });
    }

    step(dt, direction = 0) {
      if (!["running", "ready"].includes(this.state)) return;
      // Aucun rattrapage de plusieurs secondes après un changement d’onglet.
      dt = clamp(dt, 0, .05);
      if (direction) this.aim(this.targetX + direction * 880 * dt);
      const distance = this.targetX - this.paddle.x;
      this.paddle.x += clamp(distance, -1550 * dt, 1550 * dt);
      if (this.state === "ready") {
        this.balls[0].x = this.paddle.x;
        this.balls[0].y = this.paddle.y - 20;
        return;
      }
      this.elapsed += dt;
      for (const key of ["wide", "slow"]) this.effects[key] = Math.max(0, this.effects[key] - dt);
      if (!this.effects.wide && this.paddle.width !== this.basePaddle) this.paddle.width = this.basePaddle;
      const slow = this.effects.slow ? .68 : 1;
      for (const ball of this.balls) {
        const length = Math.hypot(ball.vx, ball.vy) || 1;
        ball.vx *= this.speed / length;
        ball.vy *= this.speed / length;
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 10) ball.trail.shift();
        const slices = Math.max(1, Math.ceil(this.speed * dt / (ball.radius * .6)));
        for (let n = 0; n < slices; n++) {
          if (this.state !== "running") break;
          ball.x += ball.vx * dt / slices * slow;
          ball.y += ball.vy * dt / slices * slow;
          if (ball.x < 14 + ball.radius) { ball.x = 14 + ball.radius; ball.vx = Math.abs(ball.vx); }
          if (ball.x > this.width - 14 - ball.radius) { ball.x = this.width - 14 - ball.radius; ball.vx = -Math.abs(ball.vx); }
          if (ball.y < 14 + ball.radius) { ball.y = 14 + ball.radius; ball.vy = Math.abs(ball.vy); }
          const paddle = this.paddle;
          if (ball.vy > 0 && ball.y + ball.radius >= paddle.y && ball.y - ball.radius < paddle.y + paddle.height && Math.abs(ball.x - paddle.x) < paddle.width / 2 + ball.radius) {
            const offset = clamp((ball.x - paddle.x) / (paddle.width / 2), -.95, .95);
            const angle = offset * 1.13;
            let horizontal = Math.sin(angle);
            if (Math.abs(horizontal) < .14) horizontal = .14 * (ball.vx < 0 ? -1 : 1);
            ball.vx = horizontal * this.speed;
            ball.vy = -Math.sqrt(1 - horizontal ** 2) * this.speed;
            ball.y = paddle.y - ball.radius - .1;
            this.emit("paddle", { x: ball.x, y: ball.y });
          }
          for (const brick of this.bricks) {
            if (!brick.hp) continue;
            const nearestX = clamp(ball.x, brick.x, brick.x + brick.width);
            const nearestY = clamp(ball.y, brick.y, brick.y + brick.height);
            let nx = ball.x - nearestX, ny = ball.y - nearestY;
            const length = Math.hypot(nx, ny);
            if (length >= ball.radius) continue;
            if (length > .001) {
              nx /= length; ny /= length;
              ball.x += nx * (ball.radius - length + .1);
              ball.y += ny * (ball.radius - length + .1);
            } else {
              const sides = [ball.x - brick.x, brick.x + brick.width - ball.x, ball.y - brick.y, brick.y + brick.height - ball.y];
              const side = sides.indexOf(Math.min(...sides));
              nx = side === 0 ? -1 : side === 1 ? 1 : 0;
              ny = side === 2 ? -1 : side === 3 ? 1 : 0;
              ball.x += nx * (sides[side] + ball.radius + .1);
              ball.y += ny * (sides[side] + ball.radius + .1);
            }
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              ball.vx -= 2 * dot * nx;
              ball.vy -= 2 * dot * ny;
              // Une balle presque horizontale doit toujours revenir vers la raquette.
              if (Math.abs(ball.vy) < this.speed * .22) {
                ball.vy = (ball.vy < 0 ? -1 : 1) * this.speed * .22;
              }
              this.hit(brick);
            }
            break;
          }
        }
      }
      if (this.state !== "running") return;
      this.balls = this.balls.filter((ball) => ball.y - ball.radius < this.height + 16);
      if (!this.balls.length) {
        this.lives--;
        this.combo = 0;
        this.drops = [];
        this.effects = { wide: 0, slow: 0 };
        this.paddle.width = this.basePaddle;
        this.state = this.lives ? "ready" : "lost";
        this.balls = [this.newBall(this.paddle.x, this.paddle.y - 20)];
        this.emit(this.lives ? "life" : "lost");
      }
      if (this.state !== "running") return;
      this.drops = this.drops.filter((drop) => {
        drop.y += 172 * dt;
        if (drop.y >= this.paddle.y - 15 && drop.y <= this.paddle.y + 23 && Math.abs(drop.x - this.paddle.x) < this.paddle.width / 2 + 15) {
          this.collect(drop.type);
          return false;
        }
        return drop.y < this.height + 30;
      });
    }
  }

  root.CasseSiteEngine = { Game };
  if (typeof module !== "undefined" && module.exports) module.exports = { Game };
})(globalThis);
