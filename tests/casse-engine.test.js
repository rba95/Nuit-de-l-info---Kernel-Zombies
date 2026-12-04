"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { Game } = require("../public/arcade/casse-engine.js");
const page = fs.readFileSync(path.join(__dirname, "..", "public", "arcade", "index.html"), "utf8");
const catalogue = JSON.parse(page.match(/<script type="application\/json" id="catalogue">\s*([\s\S]*?)<\/script>/)[1]);
const source = { brand: "Kernel Zombies", title: "Les Archives de demain.", navigation: ["Visite guidée", "Plan du musée", "Mon carnet", "Casse-site"], footer: "Kernel Zombies · Nuit de l’Info 2026", exhibits: catalogue.vitrines, code: Array.from({ length: 20 }, (_, i) => '<section id="archive-' + i + '">') };
const create = (options = {}) => new Game(source, { random: () => .6, ...options });
const clear = (game) => { for (const brick of game.bricks) while (brick.hp) game.hit(brick); };

test("les trois manches utilisent les textes, le catalogue et les balises fournis par la page", () => {
  const game = create();
  assert.ok(game.bricks.some((brick) => brick.label === source.brand));
  assert.ok(game.bricks.some((brick) => brick.label === source.footer));
  clear(game);
  assert.equal(game.state, "between");
  assert.equal(game.nextLevel(), true);
  assert.equal(game.bricks.length, catalogue.vitrines.length * 3);
  for (const exhibit of source.exhibits) assert.ok(game.bricks.some((brick) => brick.label.includes(exhibit.objet)));
  clear(game); game.nextLevel();
  assert.equal(game.bricks[0].label, source.code[0]);
  assert.equal(game.bricks.at(-1).hp, 5);
  clear(game);
  assert.equal(game.state, "won");
  assert.equal(game.nextLevel(), false);
});

test("une collision rapide casse la brique et renvoie la balle sans traverser", () => {
  const game = create(); game.launch();
  game.bricks = [{ x: 400, y: 120, width: 140, height: 12, hp: 1, maxHp: 1, label: "test", color: "#d7ff83" }, { x: 40, y: 40, width: 80, height: 20, hp: 1 }];
  game.balls[0] = game.newBall(470, 153, 0, -game.speed);
  game.step(.05);
  assert.equal(game.bricks[0].hp, 0);
  assert.ok(game.balls[0].vy > 0);
  assert.equal(game.remaining, 1);
  assert.equal(game.destroyed, 1);
});

test("le bord de la raquette change l’angle, et la balle remonte", () => {
  const game = create(); game.launch();
  game.balls[0] = game.newBall(game.paddle.x + 45, game.paddle.y - 12, 0, game.speed);
  game.step(.02);
  assert.ok(game.balls[0].vy < 0);
  assert.ok(game.balls[0].vx > 0);
});

test("perdre une multiballe ne retire une vie qu’à la disparition de la dernière", () => {
  const game = create(); game.launch(); game.collect("multi");
  assert.equal(game.balls.length, 3);
  game.balls[0].y = game.height + 100;
  game.step(.001);
  assert.equal(game.balls.length, 2);
  assert.equal(game.lives, 3);
  game.balls.forEach((ball) => { ball.y = game.height + 100; });
  game.step(.001);
  assert.equal(game.lives, 2);
  assert.equal(game.state, "ready");
  assert.equal(game.balls.length, 1);
});

test("la dernière vie mène à la défaite et une partie en pause ne progresse pas", () => {
  const game = create(); game.launch();
  game.effects.slow = 8;
  game.pause();
  const before = JSON.stringify(game.balls);
  game.step(10, 1);
  assert.equal(JSON.stringify(game.balls), before);
  assert.equal(game.effects.slow, 8);
  game.resume(); game.lives = 1; game.balls[0].y = game.height + 100; game.step(.01);
  assert.equal(game.state, "lost");
  assert.equal(game.lives, 0);
  assert.equal(game.launch(), false);
});

test("l’onde demande une charge complète, détruit quatre cibles et ne se recharge pas elle-même", () => {
  const game = create(); game.launch();
  assert.equal(game.pulse(), false);
  game.charge = 100;
  const remaining = game.remaining;
  assert.equal(game.pulse(), true);
  assert.equal(game.remaining, remaining - 4);
  assert.equal(game.charge, 0);
  assert.equal(game.pulse(), false);
});

test("les bonus sont récupérés par la raquette et leurs durées expirent", () => {
  const game = create(); game.launch();
  game.drops.push({ x: game.paddle.x, y: game.paddle.y - 14, type: "wide" });
  game.step(.001);
  assert.equal(game.drops.length, 0);
  assert.equal(game.effects.wide, 12);
  assert.equal(game.paddle.width, game.basePaddle * 1.5);
  game.effects.wide = .01;
  game.step(.02);
  assert.equal(game.effects.wide, 0);
  assert.equal(game.paddle.width, game.basePaddle);
  const chill = create({ mode: "detente" });
  assert.equal(chill.lives, 5);
  assert.ok(chill.basePaddle > game.basePaddle);
  assert.ok(chill.speed < game.speed);
});

test("redimensionner garde la balle et la raquette dans le terrain", () => {
  const game = create();
  game.resize(1400);
  assert.equal(game.paddle.y, 1346);
  assert.equal(game.balls[0].y, 1326);
  game.launch(); game.balls[0].y = 1200;
  game.resize(680);
  assert.ok(game.balls[0].y < game.paddle.y);
  game.aim(-1000); game.step(.05);
  assert.ok(game.targetX >= game.paddle.width / 2);
});

test("le centre de la raquette stabilise le rebond et une brique volatile déclenche une réaction en chaîne", () => {
  const game = create(); game.launch();
  game.balls[0] = game.newBall(game.paddle.x + 5, game.paddle.y - 12, 180, game.speed);
  game.step(.02);
  assert.ok(game.balls[0].vy < 0);
  assert.ok(Math.abs(game.balls[0].vx) < game.speed * 0.2);

  // Réaction en chaîne sur une brique volatile
  const game2 = create(); game2.launch();
  const vBrick = { x: 200, y: 200, width: 120, height: 30, hp: 1, maxHp: 1, label: "CHAIN", color: "#e2b45a", volatile: true };
  const n1 = { x: 200, y: 245, width: 120, height: 30, hp: 1, maxHp: 1, label: "N1", color: "#c6acff", volatile: false };
  const n2 = { x: 340, y: 200, width: 120, height: 30, hp: 1, maxHp: 1, label: "N2", color: "#91d5f5", volatile: false };
  const far = { x: 750, y: 200, width: 120, height: 30, hp: 1, maxHp: 1, label: "FAR", color: "#91d5f5", volatile: false };
  game2.bricks = [vBrick, n1, n2, far];
  game2.total = 4;
  game2.hit(vBrick);
  assert.equal(n1.hp, 0);
  assert.equal(n2.hp, 0);
  assert.equal(far.hp, 1);
  assert.ok(game2.progress > 0.7);
});
