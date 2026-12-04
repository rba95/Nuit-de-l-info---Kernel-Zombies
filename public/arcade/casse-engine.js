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
    get progress() { return this.total ? (this.total - this.remaining) / this.total : 1; }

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
      const add = (x, y, w, h, label, color, hp = 1, kind = "text", volatile = false) => {
        bricks.push({ x, y, width: w, height: h, label, color, hp, maxHp: hp, kind, volatile, id: bricks.length });
      };
      const violet = "#a855f7", red = "#f43f5e", blue = "#38bdf8", frost = "#cbd5e1";
      if (this.level === 0) {
        add(42, 42, 264, 42, this.source.brand, violet, 2, "brand");
        const nav = this.source.navigation.slice(0, 4);
        nav.forEach((text, i) => add(320 + i * 150, 42, 138, 42, text, blue));
        const words = this.source.title.split(/\s+/).filter(Boolean);
        const cell = (width - 100) / words.length;
        words.forEach((word, i) => add(42 + i * cell, 104, cell - 10, 78, word, frost, 2, "title"));
        ["EXPOSITION", "2006 — 2046", "ENTRER AU MUSÉE", "EXPLORER LE PLAN"].forEach((text, i) =>
          add(42 + i * 222, 202, 210, 43, text, i === 1 || i === 2 ? red : i % 2 ? blue : violet, 1, "cta", i === 1 || i === 2));
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 6; col++) {
            const isChain = row === 0 && (col === 1 || col === 4);
            add(
              42 + col * 148,
              264 + row * 49,
              136,
              37,
              row === 0 ? "ARCHIVE / " + String(col + 1).padStart(2, "0") : "MÉMOIRE 2046",
              isChain ? red : row ? violet : blue,
              1,
              "text",
              isChain,
            );
          }
        }
        add(42, 381, 876, 32, this.source.footer, violet, 2, "footer");
      } else if (this.level === 1) {
        this.source.exhibits.forEach((exhibit, i) => {
          const x = 42 + (i % 4) * 222, y = 44 + Math.floor(i / 4) * 162;
          add(x, y, 210, 61, String(exhibit.annee) + " / " + exhibit.objet, i % 2 ? blue : red, 2, "exhibit", i === 1 || i === 6);
          add(x, y + 71, 210, 34, exhibit.nature, violet);
          add(x, y + 115, 210, 28, exhibit.salle === "avenir" ? "IMAGINER DEMAIN" : "ARCHIVE DOCUMENTÉE", frost);
        });
      } else {
        const tags = this.source.code;
        tags.forEach((tag, i) => add(42 + (i % 4) * 222, 42 + Math.floor(i / 4) * 60, 210, 47, tag, [violet, blue, frost][Math.floor(i / 4) % 3], i < 4 ? 2 : 1, "code", i === 5 || i === 10));
        add(195, 376, 570, 53, "LE BUG DE 2046", "#f43f5e", 5, "bug");
      }
      return bricks;
    }

    newBall(x, y, vx = 0, vy = 0) { return { x, y, vx, vy, radius: 9, trail: [] }; }

    launch() {
      if (this.state !== "ready") return false;
      const ball = this.balls[0];
      ball.vx = this.speed * 0.34 * (this.random() < 0.5 ? -1 : 1);
      ball.vy = -this.speed * Math.sqrt(1 - 0.34 ** 2);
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
        ball.y = clamp((ball.y * height) / previous, ball.radius, this.paddle.y - ball.radius - 2);
        ball.trail = [];
      }
      for (const drop of this.drops) drop.y *= height / previous;
      if (this.state === "ready" || (this.state === "paused" && this.resumeState === "ready")) {
        this.balls[0].y = this.paddle.y - 20;
      }
    }

    hit(brick, fromPulse = false, fromChain = false) {
      if (brick.hp <= 0) return;
      brick.hp--;
      this.emit("hit", { brick: { ...brick }, pulse: fromPulse, chain: fromChain });
      if (brick.hp > 0) {
        this.score += 15;
        return;
      }
      this.destroyed++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += 100 * this.multiplier;
      this.charge = Math.min(100, this.charge + (fromPulse || fromChain ? 0 : 13));
      this.emit("break", { brick: { ...brick }, combo: this.combo, chain: fromChain });

      if (this.destroyed % 5 === 0) {
        const type = BONUS[(Math.floor(this.destroyed / 5) - 1) % BONUS.length];
        this.drops.push({ x: brick.x + brick.width / 2, y: brick.y + brick.height / 2, type });
      }

      if (brick.volatile && !fromChain && this.remaining > 0) {
        const cx = brick.x + brick.width / 2;
        const cy = brick.y + brick.height / 2;
        const neighbors = this.bricks
          .filter((b) => b.hp > 0 && b !== brick && Math.hypot(b.x + b.width / 2 - cx, b.y + b.height / 2 - cy) <= 195)
          .sort((a, b) => Math.hypot(a.x + a.width / 2 - cx, a.y + a.height / 2 - cy) - Math.hypot(b.x + b.width / 2 - cx, b.y + b.height / 2 - cy))
          .slice(0, 3);
        if (neighbors.length) {
          this.emit("chain", { x: cx, y: cy, count: neighbors.length });
          for (const target of neighbors) {
            if (target.hp > 0) this.hit(target, false, true);
          }
        }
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
      const candidates = this.bricks
        .filter((b) => b.hp > 0)
        .sort((a, b) => Math.hypot(a.x + a.width / 2 - ball.x, a.y + a.height / 2 - ball.y) - Math.hypot(b.x + b.width / 2 - ball.x, b.y + b.height / 2 - ball.y));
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
        for (const delta of [-0.42, 0.42]) {
          if (this.balls.length >= 3) break;
          this.balls.push(this.newBall(ball.x, ball.y, Math.cos(angle + delta) * this.speed, Math.sin(angle + delta) * this.speed));
        }
      }
      this.score += 75;
      this.emit("bonus", { bonus: type });
    }

    step(dt, direction = 0) {
      if (!["running", "ready"].includes(this.state)) return;
      dt = clamp(dt, 0, 0.05);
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
      const slow = this.effects.slow ? 0.68 : 1;
      for (const ball of this.balls) {
        const length = Math.hypot(ball.vx, ball.vy) || 1;
        ball.vx *= this.speed / length;
        ball.vy *= this.speed / length;
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 10) ball.trail.shift();
        const slices = Math.max(1, Math.ceil((this.speed * dt) / (ball.radius * 0.6)));
        for (let n = 0; n < slices; n++) {
          if (this.state !== "running") break;
          ball.x += (ball.vx * dt) / slices * slow;
          ball.y += (ball.vy * dt) / slices * slow;
          if (ball.x < 14 + ball.radius) { ball.x = 14 + ball.radius; ball.vx = Math.abs(ball.vx); }
          if (ball.x > this.width - 14 - ball.radius) { ball.x = this.width - 14 - ball.radius; ball.vx = -Math.abs(ball.vx); }
          if (ball.y < 14 + ball.radius) { ball.y = 14 + ball.radius; ball.vy = Math.abs(ball.vy); }
          const paddle = this.paddle;
          if (
            ball.vy > 0 &&
            ball.y + ball.radius >= paddle.y &&
            ball.y - ball.radius < paddle.y + paddle.height &&
            Math.abs(ball.x - paddle.x) < paddle.width / 2 + ball.radius
          ) {
            // Centre de la raquette : reprise de contrôle ; bords : tir incliné pour viser précisément
            const offset = clamp((ball.x - paddle.x) / (paddle.width / 2), -0.95, 0.95);
            const absOffset = Math.abs(offset);
            let horizontal;
            if (absOffset < 0.22) {
              horizontal = offset * 0.55;
              if (Math.abs(horizontal) < 0.06) horizontal = 0.06 * (ball.vx < 0 ? -1 : 1);
            } else {
              const edgeT = (absOffset - 0.22) / 0.73;
              const angle = 0.22 + edgeT * 0.92;
              horizontal = Math.sign(offset) * Math.sin(angle);
            }
            ball.vx = horizontal * this.speed;
            ball.vy = -Math.sqrt(1 - horizontal ** 2) * this.speed;
            ball.y = paddle.y - ball.radius - 0.1;
            this.emit("paddle", { x: ball.x, y: ball.y, control: absOffset < 0.22 ? "center" : "edge" });
          }
          for (const brick of this.bricks) {
            if (!brick.hp) continue;
            const nearestX = clamp(ball.x, brick.x, brick.x + brick.width);
            const nearestY = clamp(ball.y, brick.y, brick.y + brick.height);
            let nx = ball.x - nearestX, ny = ball.y - nearestY;
            const d = Math.hypot(nx, ny);
            if (d >= ball.radius) continue;
            if (d > 0.001) {
              nx /= d;
              ny /= d;
              ball.x += nx * (ball.radius - d + 0.1);
              ball.y += ny * (ball.radius - d + 0.1);
            } else {
              const sides = [ball.x - brick.x, brick.x + brick.width - ball.x, ball.y - brick.y, brick.y + brick.height - ball.y];
              const side = sides.indexOf(Math.min(...sides));
              nx = side === 0 ? -1 : side === 1 ? 1 : 0;
              ny = side === 2 ? -1 : side === 3 ? 1 : 0;
              ball.x += nx * (sides[side] + ball.radius + 0.1);
              ball.y += ny * (sides[side] + ball.radius + 0.1);
            }
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              ball.vx -= 2 * dot * nx;
              ball.vy -= 2 * dot * ny;
              if (Math.abs(ball.vy) < this.speed * 0.22) {
                ball.vy = (ball.vy < 0 ? -1 : 1) * this.speed * 0.22;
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
        this.emit(this.state === "lost" ? "lost" : "life");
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
