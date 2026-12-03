"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const fullTurn = Math.PI * 2;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (n) => Math.min(1, Math.max(0, n));
const smooth = (n) => {
  const x = clamp(n);
  return x * x * (3 - 2 * x);
};
const mix = (a, b, t) => a + (b - a) * t;
const random = (seed) => {
  const n = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
  return n - Math.floor(n);
};

function canvasFrame(canvas) {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const density = Math.min(window.devicePixelRatio || 1, 1.7);
  const width = Math.round(box.width * density);
  const height = Math.round(box.height * density);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, box.width, box.height);
  return { context, width: box.width, height: box.height };
}

function path(context, vertices, stroke, fill = null, width = 1, close = fill !== null) {
  context.beginPath();
  vertices.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  if (close) context.closePath();
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.stroke();
  }
}

function circle(context, x, y, radius, color, stroke = false) {
  context.beginPath();
  context.arc(x, y, radius, 0, fullTurn);
  if (stroke) {
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.stroke();
  } else {
    context.fillStyle = color;
    context.fill();
  }
}

function glow(context, x, y, radius, inside, outside) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inside);
  gradient.addColorStop(1, outside);
  circle(context, x, y, radius, gradient);
}

function label(context, x, y, text, color = "#e7dce8") {
  context.fillStyle = color;
  context.font = "10px monospace";
  context.textAlign = "center";
  context.fillText(text, x, y);
}

/* Sculpture du hall. Le tube suit une courbe de trèfle dans un repère local. */
const knotSlices = 260;
const knotSides = 44;
const knot = Array.from({ length: knotSlices }, (_, slice) => {
  const u = slice * fullTurn / knotSlices;
  const radius = 1.37 + .57 * Math.cos(3 * u);
  const radiusSlope = -1.71 * Math.sin(3 * u);
  const cx = radius * Math.cos(2 * u);
  const cy = radius * Math.sin(2 * u);
  const cz = .64 * Math.sin(3 * u);
  const dx = radiusSlope * Math.cos(2 * u) - 2 * cy;
  const dy = radiusSlope * Math.sin(2 * u) + 2 * cx;
  const dz = 1.92 * Math.cos(3 * u);
  const lengthXY = Math.hypot(dx, dy);
  const length = Math.hypot(dx, dy, dz);
  const nx = -dy / lengthXY;
  const ny = dx / lengthXY;
  const bx = -dz * ny / length;
  const by = dz * nx / length;
  const bz = lengthXY / length;
  return Array.from({ length: knotSides }, (_, side) => {
    const v = side * fullTurn / knotSides;
    const c = Math.cos(v);
    const s = Math.sin(v);
    const normalX = nx * c + bx * s;
    const normalY = ny * c + by * s;
    const normalZ = bz * s;
    return [cx + .43 * normalX, cy + .43 * normalY, cz + .43 * normalZ, normalX, normalY, normalZ];
  });
});
const knotColors = Array.from({ length: 10 }, (_, n) =>
  `hsla(${264 + n * 1.4} 96% ${59 + n * 4.1}% / ${.19 + n * .080})`
);

function drawKnot(canvas, phase, tiltX, tiltY, intensity) {
  const frame = canvasFrame(canvas);
  if (!frame) return;
  const { context: c, width, height } = frame;
  const size = Math.min(width * .220, height * .211);
  const x = width * .515;
  const y = height * .5;
  c.save();
  c.translate(x, y);
  glow(c, size * .2, 0, size * 2.45, "#b879ff4a", "#b879ff00");
  c.save();
  c.rotate(-.16);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.ellipse(0, size * .13, size * (2.62 - i * .24), size * (.64 - i * .081), 0, 0, fullTurn);
    c.strokeStyle = i === 1 ? "#ead0ff4d" : "#c8addb34";
    c.lineWidth = 1;
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = i * fullTurn / 12;
    const px = size * 2.62 * Math.cos(a);
    const py = size * (.13 + .64 * Math.sin(a));
    circle(c, px, py, i % 4 === 1 ? 2 : 1, "#e3d3f780");
  }
  c.restore();

  const yaw = phase - .35 + tiltX;
  const pitch = .96 + tiltY;
  const roll = -.38;
  const a = Math.cos(yaw), b = Math.sin(yaw);
  const e = Math.cos(pitch), f = Math.sin(pitch);
  const g = Math.cos(roll), h = Math.sin(roll);
  const screen = knot.map((slice) => slice.map(([px, py, pz, nx, ny, nz]) => {
    const ry = py * e - pz * f;
    const rz = py * f + pz * e;
    const rx = px * a + rz * b;
    const depth = -px * b + rz * a;
    const perspective = 1 + .10 * depth;
    const normalUp = ny * e - nz * f;
    const normalYaw = ny * f + nz * e;
    const normalDepth = -nx * b + normalYaw * a;
    const facing = Math.pow(1 - Math.abs(normalDepth), 4);
    const light = Math.max(0, .66 * normalDepth - .53 * normalUp - .24 * nx);
    return [
      (rx * g - ry * h) * size * perspective,
      (rx * h + ry * g) * size * perspective,
      facing * 3.6 + light * 5 + depth * 1.1
    ];
  }));
  c.globalAlpha = .68 + .32 * intensity;
  c.lineWidth = .58;
  for (let side = 0; side < knotSides; side += 2) {
    c.beginPath();
    screen.forEach((slice, index) => {
      const [px, py] = slice[side];
      if (index === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.closePath();
    c.strokeStyle = side % 6 === 0 ? "#cc9eff40" : "#ba82ff2b";
    c.stroke();
  }
  const lightBands = Array.from({ length: knotColors.length }, () => []);
  for (let slice = 0; slice < screen.length; slice++) {
    for (let side = 0; side < knotSides; side++) {
      const [px, py, light] = screen[slice][side];
      const sparkle = ((slice * 19 + side * 37) % 46) / 46;
      const shade = Math.min(9, Math.max(0, Math.floor(1.7 + light + sparkle * 2.6)));
      lightBands[shade].push(px, py);
    }
  }
  for (let level = 0; level < lightBands.length; level++) {
    const band = lightBands[level];
    const radius = .60 + .111 * level;
    c.fillStyle = knotColors[level];
    for (let i = 0; i < band.length; i += 2) c.fillRect(band[i], band[i + 1], radius, radius);
  }
  c.globalAlpha = 1;
  c.restore();
}

/* Objets. Les vignettes isolent l’objet. Les scènes en montrent le fonctionnement. */
function stardust(c, progress, thumbnail) {
  const x = thumbnail ? 278 : 267;
  const y = 114;
  const cyan = "#78edff";
  const front = [[x, y - 32], [x + 56, y - 53], [x + 56, y + 39], [x, y + 62]];
  const left = [[x - 57, y - 54], [x, y - 32], [x, y + 62], [x - 57, y + 40]];
  const top = [[x - 57, y - 54], [x - 1, y - 78], [x + 56, y - 53], [x, y - 32]];
  glow(c, x, y, 103, "#28def35d", "#28def300");
  path(c, front, "#b4e9f27a", "#27cbe32c");
  path(c, left, "#b4e9f281", "#23b7d43d");
  path(c, top, "#b4e9f289", "#72dceb29");
  c.save();
  c.translate(x, y - 1);
  c.scale(.83, 1);
  glow(c, 0, 0, 62, "#46f3ffe5", "#46f3ff00");
  c.restore();
  for (let i = 0; i < 950; i++) {
    const spread = random(i + 100);
    const length = random(i * 6 + 4);
    const t = length * (thumbnail ? 1 : smooth(progress * 1.75));
    const dx = mix(x - 180, x + 3, t);
    const dy = y + 9 * Math.sin(t * 9) + (spread - .5) * 37 * (1 - t);
    c.fillStyle = i % 7 === 0 ? "#fff2bcbd" : "#ffad5273";
    c.fillRect(dx, dy, .6 + spread, .6 + spread);
  }
  if (!thumbnail) {
    const t = smooth(progress * 1.7);
    const px = mix(x - 180, x + 3, t);
    const py = y + 9 * Math.sin(t * 9);
    glow(c, px, py, 22, "#fdb459a8", "#fdb45900");
    circle(c, px, py, 3.8, "#fff3c5");
    label(c, 92, 192, "PARTICULE", "#ffe4be");
    label(c, x, 203, "AÉROGEL", cyan);
  }
}

function paris(c, progress, thumbnail) {
  const chartX = thumbnail ? 270 : 190;
  const chartY = thumbnail ? 83 : 108;
  const green = "#86f4b9";
  glow(c, chartX, chartY, 138, "#3ceaa63e", "#36cd9000");
  c.save();
  c.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const t = thumbnail ? 1 : smooth((progress - i * .036) * 1.67);
    const left = chartX + (i - 4.5) * (thumbnail ? 33 : 25);
    const right = chartX + (i - 4.5) * (thumbnail ? -38 : -.9);
    const trajectory = new Path2D();
    trajectory.moveTo(left, 210 + (i % 3) * 12);
    trajectory.bezierCurveTo(
      mix(left, chartX, .24), 130,
      mix(right, chartX, 1.2), chartY,
      right, thumbnail ? 39 + Math.abs(4.5 - i) * 5 : 96 + (i % 3) * 10
    );
    c.setLineDash([]);
    c.lineWidth = 1;
    c.strokeStyle = "#64dca83a";
    c.stroke(trajectory);
    if (t <= 0) continue;
    c.setLineDash([252 * t, 370]);
    c.lineWidth = 1.9;
    c.strokeStyle = `hsla(${144 + i * 1.4} 90% 68% / .78)`;
    c.shadowBlur = 9;
    c.shadowColor = green;
    c.stroke(trajectory);
  }
  c.restore();
  if (!thumbnail) {
    const light = smooth((progress - .54) * 2.5);
    path(c, [[249,55],[340,55],[359,77],[359,164],[249,164]], green, "#213b33");
    for (let i = 0; i < 4; i++) {
      path(c, [[261,82 + i * 14],[261 + (i === 3 ? 36 : 74) * light,82 + i * 14]], "#a6f8cd", null, 1.6);
    }
    label(c, 305, 190, "ACCORD DE PARIS");
  }
}

const mirrorNodes = [];
for (let row = -2; row <= 2; row++) {
  for (let column = -2; column <= 2; column++) {
    if (Math.abs(row + column) <= 2 && (row || column)) {
      mirrorNodes.push([column + row / 2, row]);
    }
  }
}
function webb(c, progress, thumbnail) {
  const align = thumbnail ? 1 : smooth(progress * 1.8);
  const rays = thumbnail ? 0 : smooth((progress - .23) * 1.55);
  const x = thumbnail ? 274 : 143;
  const y = 114;
  const r = thumbnail ? 19 : 21;
  const focusX = 337;
  const focusY = 114;
  const positions = mirrorNodes.map(([q, k], i) => {
    const gap = 1 + .37 * (1 - align);
    const baseX = q * r * 1.75 * gap;
    const baseY = k * r * 1.52 * gap;
    return [
      x + baseX * (thumbnail ? 1 : .73),
      y + baseY + (thumbnail ? 0 : baseX * .25),
      .32 * (1 - align) * Math.sin(i)
    ];
  });
  glow(c, x, y, 125, "#efaf584f", "#efaf5800");
  if (rays > 0) {
    glow(c, focusX, focusY, 42 * rays, "#fed689c9", "#fed68900");
    c.save();
    c.shadowBlur = 6;
    c.shadowColor = "#ffda8b";
    for (const [px, py] of positions) {
      path(c, [[px,py],[mix(px,focusX,rays),mix(py,focusY,rays)]], "#ffe7ad98", null, .95);
    }
    c.restore();
    circle(c, focusX, focusY, 1 + 2.6 * rays, "#fff7cd");
  }
  for (const [i, [px, py, rotate]] of positions.entries()) {
    const hex = Array.from({ length: 6 }, (_, v) => {
      const angle = rotate + Math.PI / 6 + v * fullTurn / 6;
      return [px + r * Math.cos(angle) * (thumbnail ? .94 : .68), py + r * Math.sin(angle) * .94];
    });
    const gradient = c.createLinearGradient(px - r, py - r, px + r, py + r);
    const tint = Math.round(63 + 20 * random(i + 2));
    gradient.addColorStop(0, `hsl(47 94% ${tint}% / ${thumbnail ? 1 : .73})`);
    gradient.addColorStop(1, "hsl(32 76% 34% / .80)");
    path(c, hex, "#ffe8a6", gradient, thumbnail ? .95 : 1.12);
  }
  if (!thumbnail) {
    path(c, [[172,51],[192,34],[247,34]], "#f9db9482");
    label(c, 220, 28, "18 SEGMENTS", "#f7e4c4");
    if (rays > .1) {
      path(c, [[focusX,focusY - 5],[focusX,81],[363,81]], "#f9db9482");
      label(c, 349, 74, "FOYER", "#f7e4c4");
    }
  }
}

function repair(c, progress, thumbnail) {
  const lavender = "#dbb9ff";
  if (thumbnail) {
    c.save();
    c.translate(264, 107);
    c.rotate(.33);
    glow(c, 0, 0, 122, "#a375e56e", "#a375e500");
    const shape = [[-94,0],[-65,-52],[86,-52],[96,-42],[96,42],[86,50],[-65,50]];
    path(c, shape, lavender, "#4b326c", 1.5);
    c.strokeStyle = "#dcbcf7";
    c.strokeRect(-59, -42, 139, 82);
    circle(c, -73, 0, 6, lavender, true);
    path(c,[[-73,0],[-100,-3],[-126,-20],[-131,-36]], lavender);
    c.strokeStyle = "#ab82cb";
    c.strokeRect(-52, -25, 82, 50);
    c.strokeRect(38, -25, 35, 50);
    for (let i = 0; i < 11; i++) {
      const y = -28 + i * 5.5;
      path(c, [[43,y],[65 - i % 3 * 3,y]], "#ecd5ff8b", null, 1);
    }
    for (let i = 0; i < 4; i++) circle(c, -12, 0, 4 + i * 5, "#e3ccff80", true);
    label(c, 5, 37, "PIÈCE / 2034", "#f5dffd");
    c.restore();
    return;
  }
  const t = smooth((progress - .35) * 1.8);
  const old = 1 - smooth(progress * 3);
  glow(c, 205, 127, 165, "#a375e532", "#a375e500");
  path(c, [[119,78],[183,78],[201,161],[191,173],[97,173],[93,161]], lavender, "#3b2b4a", 1.7);
  path(c, [[186,92],[211,86],[225,98],[225,116],[207,134],[197,134]], lavender, null, 4.6);
  path(c, [[117,99],[81,83],[103,127]], lavender, "#3b2b4a");
  path(c, [[125,71],[174,71]], lavender, null, 3.5);
  const coil = (x, y, color) => {
    path(c, [[x,y],[x+10,y-9],[x+19,y+6],[x+28,y-9],[x+37,y+6],[x+46,y-9],[x+57,y]], color, null, 2.8);
  };
  c.save();
  c.globalAlpha = old * .9;
  coil(116 - 35 * (1 - old), 145, "#ff9f91");
  c.restore();
  coil(mix(298, 117, t), mix(128, 145, t), lavender);
  path(c, [[283,63],[345,63],[352,67],[352,106],[283,106]], lavender, "#45345b");
  for (let i = 0; i < 11; i++) path(c, [[291 + i * 5,73],[291 + i * 5,94]], lavender, null, 1 + i % 3);
  label(c, 144, 207, "BOUILLOIRE");
  label(c, 316, 207, "PASSEPORT");
}

function garden(c, progress, thumbnail) {
  const p = thumbnail ? .5 : progress;
  const x = thumbnail ? 43 : 0;
  const vegetation = "#9ce3b9";
  const ground = [[35,115],[103,115],[149,149],[252,149],[299,115],[378,115]];
  c.save();
  c.translate(x, 0);
  glow(c, 205, 122, 161, "#73db9c35", "#73db9c00");
  path(c, [...ground,[378,202],[35,202]], "#87bf9e", "#30443c");
  path(c, ground, vegetation, null, 2.4);
  for (let i = 0; i < 180; i++) {
    const px = 40 + 330 * random(i + 2);
    const py = 156 + 41 * random(i * 17);
    c.fillStyle = "#a9dfba65";
    c.fillRect(px, py, 1 + (i % 3) * .37, .9);
  }
  for (const px of [78, 93, 300, 322, 340]) {
    const dy = 9 + (px % 4) * 4;
    path(c, [[px - 6,103 - dy],[px,115],[px + 10,96 - dy]], vegetation, null, 1.6);
    circle(c, px + 9, 96 - dy, 3, "#80ddab");
  }
  const water = Math.sin(Math.PI * clamp(1.05 * p));
  path(c, [[150-water*19,148-water*17],[251+water*20,148-water*17],[252,148],[149,148]], null, "#83dff899");
  for (let i = 0; i < 49; i++) {
    const px = 46 + i * 67 % 316;
    const time = thumbnail ? (i * 43 % 70) / 70 : clamp(p * 2.9 - i * .021);
    if (time === 0 || time === 1) continue;
    const py = 21 + time * (px > 116 && px < 279 ? 109 : 83);
    path(c, [[px + 3,py - 9],[px,py]], "#afedfc9c", null, 1.4);
  }
  for (let i = 0; i < 8; i++) {
    const px = 158 + i * 12;
    const distance = smooth((p - .48 - i * .019) * 2.8);
    path(c, [[px,150],[px + 2,150 + 42 * distance]], "#8dddf4", null, 1.3);
    circle(c, px + 2, 150 + 42 * distance, 1.8, "#8dddf4");
  }
  if (!thumbnail) label(c, 205, 223, "COUPE DU JARDIN DE PLUIE");
  c.restore();
}

function refuge(c, progress, thumbnail) {
  const x = thumbnail ? 34 : 0;
  const ice = "#9deaff";
  const sheet = [[59,169],[90,69],[157,47],[223,73],[298,50],[343,78],[363,172],[302,155],[239,186],[159,166],[110,181]];
  c.save();
  c.translate(x, 0);
  glow(c, 212, 123, 150, "#5dbbf962", "#5dbbf900");
  path(c, sheet, ice, "#21364d", 1.4);
  c.save();
  c.clip();
  const folds = [[110,181],[157,47],[239,186],[298,50],[302,155]];
  path(c, folds, "#7bd9ffac", null, 1);
  for (let i = 0; i < 54; i++) {
    const y = i * 9.5 % 192 + 25;
    const start = 36 + random(i * 7) * 295;
    const end = start + 22 + 52 * random(i + 7);
    path(c, [[start,y],[start+11,y-7],[start+25,y+3],[end,y-13]], "#8ae2ff53");
    path(c, [[start,y],[start-7,y+16],[start+6,y+25]], "#8ae2ff42");
  }
  const course = [[101,138],[138,127],[163,140],[195,116],[235,124],[259,95],[306,110]];
  const t = thumbnail ? .78 : smooth(progress);
  const lengths = course.slice(1).map(([bx, by], i) => Math.hypot(bx - course[i][0], by - course[i][1]));
  let remaining = t * lengths.reduce((sum, length) => sum + length, 0);
  path(c, course, "#aae3fa5b", null, 1.3);
  for (const [i, length] of lengths.entries()) {
    const part = clamp(remaining / length);
    const [ax, ay] = course[i], [bx, by] = course[i+1];
    if (part > 0) path(c, [[ax,ay],[mix(ax,bx,part),mix(ay,by,part)]], "#dbff85", null, 2.5);
    remaining -= length;
  }
  circle(c, 101, 138, 4.6, "#eefbff");
  circle(c, 306, 110, 8, "#dbff85", true);
  if (t > .91) circle(c, 306, 110, 4.3, "#dbff85");
  c.restore();
  if (!thumbnail) {
    label(c, 103, 210, "DOMICILE");
    label(c, 309, 210, "BIBLIOTHÈQUE");
  }
  c.restore();
}

function solar(c, progress, thumbnail) {
  const night = thumbnail ? 0 : smooth((progress - .42) * 2.4);
  const x = thumbnail ? 253 : mix(187, 220, progress);
  const y = 108 - 6 * Math.sin(progress * Math.PI);
  const sunX = thumbnail ? 320 : 100;
  const gold = "#ffc981";
  glow(c, sunX, 63, 72, `rgba(255,172,80,${.49 * (1 - night)})`, "#ffac5000");
  c.save();
  c.globalAlpha = 1 - night;
  circle(c, sunX, 63 + night * 42, 15, gold);
  c.restore();
  c.save();
  c.globalAlpha = night;
  glow(c, 321, 63, 72, "#8199fa42", "#8199fa00");
  circle(c, 320, 63, 14, "#dce8ff");
  circle(c, 326, 59, 12, "#252435");
  for (let i = 0; i < 30; i++) circle(c, 61 + i * 87 % 307, 30 + i * 37 % 91, .5 + i % 3 * .28, "#e6ceffb9");
  c.restore();
  path(c, [[x-111,y+11],[x-8,y-5],[x-2,y-35],[x+3,y-36],[x+9,y-7],[x+110,y-14],[x+113,y-5],[x+9,y+8],[x+9,y+32],[x+25,y+36],[x+24,y+42],[x-24,y+43],[x-24,y+38],[x-8,y+32],[x-8,y+10],[x-110,y+20]], gold, "#55505a", 1.5);
  for (let i = -10; i <= 10; i++) {
    if (i === 0) continue;
    const xx = x + i * 10;
    const cy = y - 6 - 1.13 * i;
    path(c, [[xx,cy],[xx+2,cy+10]], "#ffdfa7bf");
  }
  if (!thumbnail) {
    c.strokeStyle = gold;
    c.strokeRect(149, 179, 122, 11);
    c.fillStyle = gold;
    c.fillRect(152, 182, (.31 + .61 * smooth(progress * 2.4) - .42 * night) * 116, 5);
    label(c, 210, 214, "RÉSERVE ÉLECTRIQUE");
  }
}

const ringDust = Array.from({ length: 2200 }, (_, i) => [
  random(i * 2) * fullTurn, random(i * 2 + 1), random(i + 731)
]);
function blackHole(c, progress, thumbnail) {
  const x = thumbnail ? 281 : 304;
  const y = 114;
  const t = thumbnail ? 1 : smooth(progress * 1.35);
  const halo = thumbnail ? 128 : 105;
  glow(c, x, y, halo, "#f86d2846", "#f86d2800");
  const radius = thumbnail ? 47 : 40;
  const ringLight = c.createRadialGradient(x, y, radius * .53, x, y, radius * 1.42);
  ringLight.addColorStop(0, "#ff8b3800");
  ringLight.addColorStop(.39, "#ff8b3834");
  ringLight.addColorStop(.65, "#ff71351a");
  ringLight.addColorStop(1, "#ff713500");
  circle(c, x, y, radius * 1.42, ringLight);
  for (const [a, scatter, shimmer] of ringDust) {
    const spread = (scatter - .5) * 41;
    const proto = (1 - t) * (11 + 42 * shimmer);
    const r = radius + spread * (.28 + shimmer * .68) + proto;
    const px = x + r * Math.cos(a + .32 * proto) * (.8 + .1 * shimmer);
    const py = y + r * Math.sin(a) * (1.02 - .09 * shimmer);
    const bias = .5 + .5 * Math.sin(a + .4);
    c.fillStyle = `hsla(${16 + 34 * shimmer} 99% ${41 + 45 * bias * shimmer}% / ${(.22 + .73 * bias) * (.47 + t * .53)})`;
    c.fillRect(px, py, .62 + shimmer * 1.48, .62 + shimmer * 1.48);
  }
  if (!thumbnail) {
    for (let i = 0; i < 8; i++) {
      const a = i * fullTurn / 8;
      const px = 103 + 47 * Math.cos(a);
      const py = 116 + 46 * Math.sin(a);
      circle(c, px, py, 3.4, "#ffc28a");
      path(c, [[px,py],[mix(px,103,t),mix(py,116,t)]], "#ffae6a85");
    }
    path(c, [[104,116],[mix(104,207,t),116]], "#ffbb7d");
    label(c, 102, 202, "RÉSEAU RADIO");
    label(c, x, 202, "OMBRE DE M87*");
  }
}
const scenes = [stardust, paris, webb, repair, garden, refuge, solar, blackHole];

function paintScene(canvas, exhibit, progress, thumbnail = false) {
  const frame = canvasFrame(canvas);
  if (!frame) return;
  const { context, width, height } = frame;
  const scale = Math.min(width / 420, height / (thumbnail ? 206 : 238));
  context.save();
  context.translate((width - 420 * scale) / 2, (height - 238 * scale) / 2);
  context.scale(scale, scale);
  context.lineJoin = "round";
  context.lineCap = "round";
  scenes[exhibit.id](context, progress, thumbnail);
  context.restore();
}

const roomNames = {
  sciences: "Sciences",
  planete: "Planète",
  avenir: "Futurs possibles"
};
const journalKey = "kernel-zombies.carnet.v1";

function startMuseum({ periode, vitrines }) {
  const exhibits = [...vitrines].sort((a, b) => a.annee - b.annee);
  const byId = new Map(exhibits.map((exhibit) => [exhibit.id, exhibit]));
  const guide = $$("[data-step]").map((link) => Number(link.dataset.exhibit));
  const memory = $("#memoire");
  const memoryValue = $("#memoire-valeur");
  const grid = $("#vitrines");
  const dialog = $("#vitrine");
  const stage = $("#stage");
  const object = $("#object");
  const glass = $("#glass");
  const progressControl = $("#avancement");
  const play = $("#play");
  const pause = $("#pause");
  const save = $("#garder");
  const title = $("#vitrine-titre");
  const previous = $("#precedente");
  const next = $("#suivante");
  const knownRooms = new Set(exhibits.map((exhibit) => exhibit.salle));
  const entries = [];
  let value = 84;
  let nextFade = performance.now() + 18000;
  let active = null;
  let routeInfo = null;
  let returnLink = null;
  let returnSection = "#plan";
  let progress = 0;
  let sceneFrame = 0;
  let startedAt = 0;
  let playing = false;
  let sceneStep = -1;
  const duration = 4500;

  function setMemory(percent) {
    value = percent;
    memoryValue.textContent = percent + "%";
    memory.setAttribute("aria-valuenow", String(percent));
    memory.style.setProperty("--memory", percent + "%");
    memory.dataset.restored = String(percent === 100);
  }
  function delayFade() {
    nextFade = performance.now() + 18000;
  }
  function restoreMemory() {
    setMemory(100);
    delayFade();
  }
  setMemory(value);
  memory.hidden = false;
  for (const event of ["pointerdown", "keydown", "wheel"]) {
    document.addEventListener(event, delayFade, { passive: true });
  }
  document.addEventListener("visibilitychange", delayFade);
  window.setInterval(() => {
    if (document.hidden || performance.now() < nextFade || value <= 0) return;
    setMemory(value - 1);
    nextFade = performance.now() + 14000;
  }, 1000);

  const pieceHash = (id) => "#piece-" + id;
  for (const exhibit of exhibits) {
    const card = $("#carte-vitrine").content.firstElementChild.cloneNode(true);
    const date = $(".date", card);
    card.href = pieceHash(exhibit.id);
    card.dataset.exhibit = exhibit.id;
    card.style.setProperty("--halo", exhibit.couleur + "60");
    date.dateTime = String(exhibit.annee);
    date.textContent = exhibit.annee;
    $("small", card).textContent = roomNames[exhibit.salle] + " · " + (exhibit.salle === "avenir" ? "Fiction" : "Archive réelle");
    $("h3", card).textContent = exhibit.titre;
    grid.append(card);
    entries.push({ card, exhibit, canvas: $(".card-art", card) });
  }
  function paintCards() {
    for (const { card, exhibit, canvas } of entries) {
      if (!card.hidden) paintScene(canvas, exhibit, 1, true);
    }
  }
  const filters = $$(".filters button");
  function filterBy(room) {
    if (!knownRooms.has(room)) room = "all";
    for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.filter === room));
    let count = 0;
    for (const { card, exhibit } of entries) {
      card.hidden = room !== "all" && exhibit.salle !== room;
      if (!card.hidden) count++;
    }
    const label = count === 1 ? " vitrine" : " vitrines";
    $("#statut").textContent = count + label + " · " + periode.debut + " — " + periode.fin;
    paintCards();
  }
  for (const button of filters) button.addEventListener("click", () => filterBy(button.dataset.filter));
  for (const link of $$("[data-jump-filter]")) link.addEventListener("click", () => filterBy(link.dataset.jumpFilter));
  $(".filter-bar").hidden = false;

  /* Le carnet reste local quel que soit le mode d’ouverture du musée. */
  const saved = new Set();
  const storageNote = $("#stockage");
  function showStorageFallback() {
    storageNote.textContent = "Le carnet est disponible pour cette visite. Téléchargez-le pour le garder.";
  }
  try {
    const previousSaves = JSON.parse(localStorage.getItem(journalKey) || "[]");
    if (Array.isArray(previousSaves)) {
      for (const id of previousSaves) if (byId.has(id)) saved.add(id);
    }
  } catch {
    showStorageFallback();
  }
  function renderSaveButton() {
    const selected = active ? saved.has(active.id) : false;
    save.setAttribute("aria-pressed", String(selected));
    $("#garder-label").textContent = selected ? "Dans mon carnet" : "Garder dans mon carnet";
  }
  function renderJournal() {
    const list = $("#souvenirs");
    list.replaceChildren();
    for (const exhibit of exhibits.filter(({ id }) => saved.has(id))) {
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.href = pieceHash(exhibit.id);
      link.dataset.exhibit = exhibit.id;
      link.textContent = exhibit.annee + " · " + exhibit.titre;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button";
      remove.textContent = "Retirer";
      remove.setAttribute("aria-label", "Retirer « " + exhibit.titre + " » du carnet");
      remove.addEventListener("click", () => {
        toggleSave(exhibit.id);
        ($("button", list) || $("#titre-carnet")).focus();
      });
      row.append(link, remove);
      list.append(row);
    }
    $("#compte").textContent = saved.size > 0
      ? saved.size + (saved.size === 1 ? " souvenir conservé" : " souvenirs conservés")
      : "Ouvrez une vitrine pour en garder le souvenir.";
    $("#exporter").disabled = saved.size === 0;
    renderSaveButton();
  }
  function toggleSave(id) {
    if (saved.has(id)) {
      saved.delete(id);
    } else {
      saved.add(id);
      restoreMemory();
    }
    try {
      localStorage.setItem(journalKey, JSON.stringify([...saved]));
    } catch {
      showStorageFallback();
    }
    renderJournal();
  }
  save.addEventListener("click", () => {
    if (active) toggleSave(active.id);
  });
  $("#exporter").addEventListener("click", () => {
    const text = exhibits.filter(({ id }) => saved.has(id)).map((exhibit) => [
      exhibit.annee + " · " + exhibit.nature + " · " + exhibit.titre,
      exhibit.resume,
      exhibit.source?.url
    ].filter(Boolean).join("\n"));
    const blob = new Blob([["Les Archives de demain · Mon carnet", ...text].join("\n\n")], {
      type: "text/plain;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mon-carnet-2006-2046.txt";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  /* Console de la vitrine */
  function renderScene() {
    if (!active || !dialog.open) return;
    paintScene(object, active, progress);
    const percent = Math.round(progress * 100);
    progressControl.value = String(percent);
    progressControl.style.setProperty("--progress", percent + "%");
    const step = progress < .34 ? 0 : progress < .73 ? 1 : 2;
    if (sceneStep !== step) {
      $("#scene-step").textContent = active.etapes[step];
      sceneStep = step;
    }
  }
  function renderControls() {
    if (!active) return;
    pause.hidden = reducedMotion.matches || progress === 1;
    pause.textContent = playing ? "Pause" : "Continuer";
    play.textContent = reducedMotion.matches ? "Voir le résultat" : active.geste;
    play.setAttribute("aria-label", progress === 1 && !reducedMotion.matches ? "Rejouer · " + active.geste : play.textContent);
  }
  function stopScene() {
    playing = false;
    if (sceneFrame) cancelAnimationFrame(sceneFrame);
    sceneFrame = 0;
  }
  function animateScene(now) {
    if (!playing || !dialog.open || !active) return;
    progress = clamp((now - startedAt) / duration);
    renderScene();
    if (progress === 1) {
      stopScene();
      renderControls();
    } else {
      sceneFrame = requestAnimationFrame(animateScene);
    }
  }
  function resumeScene() {
    stopScene();
    if (reducedMotion.matches) {
      progress = 1;
    } else {
      startedAt = performance.now() - duration * progress;
      playing = true;
      sceneFrame = requestAnimationFrame(animateScene);
    }
    renderScene();
    renderControls();
  }
  function replay() {
    progress = 0;
    resumeScene();
  }
  play.addEventListener("click", replay);
  glass.addEventListener("click", replay);
  pause.addEventListener("click", () => {
    if (!playing) {
      resumeScene();
      return;
    }
    stopScene();
    renderControls();
  });
  progressControl.addEventListener("input", () => {
    stopScene();
    progress = clamp(Number(progressControl.value) / 100);
    renderScene();
    renderControls();
  });

  /* Les fragments conservent les liens de la V2, y compris les anciens cartels. */
  function getRoute() {
    const hash = location.hash;
    if (hash === "#transmission") return { exit: true };
    const stop = /^#etape-([1-3])$/.exec(hash);
    if (stop) {
      const index = Number(stop[1]) - 1;
      return { exhibit: byId.get(guide[index]), index, voyage: true };
    }
    const id = /^#piece-(\d+)$/.exec(hash);
    const exhibit = id ? byId.get(Number(id[1])) : exhibits.find(({ slug }) => "#" + slug === hash);
    return exhibit ? { exhibit, index: exhibits.indexOf(exhibit), voyage: false } : null;
  }
  function setHeading(exhibit, index, voyage) {
    $("#room").textContent = roomNames[exhibit.salle] + " / " + (voyage
      ? "Étape " + (index + 1) + " sur " + guide.length
      : "Vitrine " + (index + 1) + " sur " + exhibits.length);
    $("#piece-meta").textContent = exhibit.annee + " · " + exhibit.nature + " · " + exhibit.objet;
    title.textContent = exhibit.titre;
    $("#story").textContent = exhibit.resume;
    $("#piece-summary").textContent = exhibit.question;
    $("#piece-details-text").textContent = exhibit.complement;
    $("#piece-details").open = false;
    $("#source").hidden = exhibit.source === null;
    if (exhibit.source) {
      const source = $("#source-link");
      source.href = exhibit.source.url;
      source.textContent = exhibit.source.label;
    }
    stage.style.setProperty("--stage-glow", exhibit.couleur + "45");
    glass.setAttribute("aria-label", "Rejouer · " + exhibit.geste);
    $("#scene-caption").textContent = exhibit.legende;
  }
  function routeHash(index, voyage) {
    return voyage ? "#etape-" + (index + 1) : pieceHash(exhibits[index].id);
  }
  function setExhibitNav(index, voyage) {
    const length = voyage ? guide.length : exhibits.length;
    previous.hidden = index === 0;
    if (index > 0) previous.href = routeHash(index - 1, voyage);
    const end = index === length - 1;
    next.href = end ? "#transmission" : routeHash(index + 1, voyage);
    next.textContent = end ? "Transmettre un souvenir" : voyage ? "Étape suivante" : "Vitrine suivante";
  }
  function route() {
    const to = getRoute();
    stopScene();
    if (!to) {
      if (location.hash === "#collections" || location.hash === "#contenu") {
        location.replace(location.hash === "#collections" ? "#plan" : "#hall");
        return;
      }
      if (dialog.open) {
        dialog.close();
        const section = location.hash;
        const destination = section === "#carnet" ? $("#titre-carnet") :
          section === "#defi" ? $("#commencer") : null;
        if (destination) destination.focus({ preventScroll: true });
        else if (returnLink?.isConnected && !returnLink.hidden) returnLink.focus({ preventScroll: true });
        else $("#titre-plan").focus({ preventScroll: true });
      }
      active = null;
      routeInfo = null;
      returnLink = null;
      returnSection = "#plan";
      return;
    }
    const { exhibit, index, voyage, exit } = to;
    if (!dialog.open) dialog.showModal();
    stage.hidden = Boolean(exit);
    $("#piece-details").hidden = Boolean(exit);
    $("#dialog-nav").hidden = Boolean(exit);
    $("#sortie").hidden = !exit;
    if (exit) {
      $("#room").textContent = "Sortie du musée";
      $("#piece-meta").textContent = "Transmission · 2046";
      title.textContent = "Quel souvenir garderez-vous ?";
      $("#story").textContent = "Imaginez un objet qui aiderait quelqu’un près de chez vous en 2046. À qui le confieriez-vous ? Quel premier geste pourriez-vous faire cette année ?";
      $("#source").hidden = true;
      active = null;
    } else {
      routeInfo = to;
      active = exhibit;
      setHeading(exhibit, index, voyage);
      setExhibitNav(index, voyage);
      renderSaveButton();
      restoreMemory();
      sceneStep = -1;
      replay();
    }
    const cartel = $("#cartel");
    cartel.classList.remove("reveal");
    void cartel.offsetWidth;
    cartel.classList.add("reveal");
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
  }
  function closeRoom() {
    location.hash = returnSection;
  }
  for (const link of $$("a[data-exhibit]")) {
    if (!link.href.includes("#piece-")) {
      link.href = link.dataset.step ? "#etape-" + link.dataset.step : pieceHash(Number(link.dataset.exhibit));
    }
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-exhibit]");
    if (!link || dialog.open || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    returnLink = link;
    returnSection = "#" + (link.closest("#hall, #plan, #visite, #carnet")?.id || "plan");
  });
  $("#fermer").addEventListener("click", closeRoom);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeRoom();
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("keydown", (event) => {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.target === progressControl) return;
    if (event.key === "ArrowRight" && routeInfo && active) {
      event.preventDefault();
      location.hash = next.hash;
    }
    if (event.key === "ArrowLeft" && routeInfo) {
      if (!active) {
        event.preventDefault();
        location.hash = routeHash(routeInfo.index, routeInfo.voyage);
      } else if (!previous.hidden) {
        event.preventDefault();
        location.hash = previous.hash;
      }
    }
  });

  /* Défi de datation */
  const real = exhibits.filter(({ salle }) => salle !== "avenir");
  const quiz = $("#epreuve");
  const answers = $("#reponses");
  const feedback = $("#verdict");
  const advance = $("#suite");
  const begin = $("#commencer");
  const questionTitle = $("#question");
  let questions = [];
  let questionIndex = 0;
  let score = 0;
  function shuffle(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
  function showQuestion() {
    const exhibit = questions[questionIndex];
    const years = [...new Set(real.map(({ annee }) => annee))].filter((year) => year !== exhibit.annee);
    const choices = shuffle([exhibit.annee, ...shuffle(years).slice(0, 2)]);
    let answered = false;
    $("#manche").textContent = "Archive " + (questionIndex + 1) + " sur " + questions.length;
    questionTitle.textContent = exhibit.titre + " — en quelle année ?";
    feedback.textContent = "";
    advance.hidden = true;
    answers.replaceChildren();
    for (const year of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pill";
      button.textContent = year;
      button.dataset.year = year;
      button.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const correct = year === exhibit.annee;
        if (correct) score++;
        for (const choice of answers.children) {
          choice.disabled = true;
          if (Number(choice.dataset.year) === exhibit.annee) choice.classList.add("correct");
        }
        if (!correct) button.classList.add("incorrect");
        feedback.textContent = (correct ? "Bonne réponse. " : "L’archive date de " + exhibit.annee + ". ") + exhibit.resume;
        advance.textContent = questionIndex + 1 === questions.length ? "Voir mon score" : "Archive suivante";
        advance.hidden = false;
        advance.focus();
      });
      answers.append(button);
    }
    questionTitle.focus();
  }
  begin.addEventListener("click", () => {
    questions = shuffle(real).slice(0, 3);
    questionIndex = 0;
    score = 0;
    begin.hidden = true;
    quiz.hidden = false;
    showQuestion();
  });
  advance.addEventListener("click", () => {
    questionIndex++;
    if (questionIndex < questions.length) {
      showQuestion();
      return;
    }
    $("#manche").textContent = "Défi terminé";
    questionTitle.textContent = "Votre score : " + score + " / " + questions.length;
    answers.replaceChildren();
    feedback.textContent = "";
    advance.hidden = true;
    begin.hidden = false;
    begin.textContent = "Rejouer au défi";
    questionTitle.focus();
  });

  /* Le hall se fige lorsqu’il quitte l’écran ou que la vitrine est ouverte. */
  const heroCanvas = $("#noeud");
  const demolitionDialog = $("#demolition-game");
  let visible = true;
  let yaw = 0;
  let pitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let turn = .2;
  let heroFrame = 0;
  let lastFrame = 0;
  function paintHall() {
    drawKnot(heroCanvas, turn, yaw, pitch, value / 100);
  }
  function animateHall(now) {
    heroFrame = 0;
    if (!visible || reducedMotion.matches || dialog.open || demolitionDialog?.open || document.hidden) return;
    if (now - lastFrame >= 31) {
      lastFrame = now;
      turn += .0045;
      yaw = mix(yaw, targetYaw, .09);
      pitch = mix(pitch, targetPitch, .09);
      paintHall();
    }
    heroFrame = requestAnimationFrame(animateHall);
  }
  function wakeHall() {
    if (!heroFrame && visible && !reducedMotion.matches && !dialog.open && !demolitionDialog?.open && !document.hidden) {
      heroFrame = requestAnimationFrame(animateHall);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wakeHall();
  }).observe(heroCanvas);
  $(".sculpture").addEventListener("pointermove", (event) => {
    const box = heroCanvas.getBoundingClientRect();
    targetYaw = ((event.clientX - box.left) / box.width - .5) * .46;
    targetPitch = ((event.clientY - box.top) / box.height - .5) * .35;
  });
  $(".sculpture").addEventListener("pointerleave", () => { targetYaw = targetPitch = 0; });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && active) {
      stopScene();
      progress = 1;
      renderScene();
      renderControls();
    } else if (active) {
      renderControls();
    }
    paintHall();
    wakeHall();
  });
  dialog.addEventListener("close", wakeHall);
  demolitionDialog?.addEventListener("close", wakeHall);
  document.addEventListener("visibilitychange", wakeHall);
  const observer = new ResizeObserver(() => {
    paintHall();
    paintCards();
    renderScene();
  });
  observer.observe(heroCanvas);
  observer.observe(grid);
  observer.observe(object);

  $(".atelier").hidden = false;
  renderJournal();
  filterBy("all");
  route();
  paintHall();
  wakeHall();
  document.dispatchEvent(new Event("museum-ready"));
}

function validCatalogue(remote, offline) {
  return remote?.periode?.debut === offline.periode.debut &&
    remote?.periode?.fin === offline.periode.fin &&
    Array.isArray(remote.vitrines) &&
    remote.vitrines.length === offline.vitrines.length &&
    offline.vitrines.every((entry) => {
      const candidate = remote.vitrines.find(({ id }) => id === entry.id);
      if (!candidate) return false;
      return Object.keys(entry).every((key) => {
        const value = candidate[key];
        if (key === "source") return value === null ||
          (typeof value?.url === "string" && value.url.startsWith("https://") && typeof value.label === "string");
        if (key === "etapes") return Array.isArray(value) && value.length === 3 && value.every((step) => typeof step === "string");
        if (key === "salle") return Object.hasOwn(roomNames, value);
        return typeof value === typeof entry[key];
      });
    });
}

async function openMuseum() {
  const local = JSON.parse($("#catalogue").textContent);
  const endpoint = document.body.dataset.api;
  if (!endpoint) {
    startMuseum(local);
    return;
  }
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(1800) });
    if (response.ok) {
      const remote = await response.json();
      if (validCatalogue(remote, local)) {
        startMuseum(remote);
        return;
      }
    }
  } catch {
    // Le même catalogue est intégré au document pour la visite hors ligne.
  }
  startMuseum(local);
}
openMuseum();
