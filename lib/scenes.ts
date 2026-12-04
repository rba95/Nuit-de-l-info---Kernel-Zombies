// @ts-nocheck
/* Moteur Canvas de Rayane (musee.js) : nœud de mémoire du hall et scènes animées des vitrines. Porté tel quel. */

const fullTurn = Math.PI * 2;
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
/* Palette du nœud selon l’époque (lib/era.ts) : teinte, saturation, luminosité, halo et anneaux. */
const knotPalettes = new Map();
function knotPalette(p) {
  const key = p ? p.hue + "|" + p.sat + "|" + p.light + "|" + p.glow + "|" + p.ring : "default";
  let pal = knotPalettes.get(key);
  if (pal) return pal;
  const hue = p ? p.hue : 264, sat = p ? p.sat : 96, light = p ? p.light : 59;
  const glowHex = p ? p.glow : "#b879ff", ringHex = p ? p.ring : "#ead0ff";
  pal = {
    colors: Array.from({ length: 10 }, (_, n) => `hsla(${hue + n * 1.4} ${sat}% ${Math.min(96, light + n * 4.1)}% / ${.19 + n * .080})`),
    glowIn: glowHex + "4a", glowOut: glowHex + "00",
    ringA: ringHex + "4d", ringB: ringHex + "34", dots: ringHex + "80",
    strandA: `hsla(${hue + 8} ${sat}% ${Math.min(90, light + 22)}% / .25)`, strandB: `hsla(${hue} ${sat}% ${light + 8}% / .17)`,
  };
  knotPalettes.set(key, pal);
  return pal;
}

function drawKnot(canvas, phase, tiltX, tiltY, intensity, palette) {
  const pal = knotPalette(palette);
  const knotColors = pal.colors;
  const frame = canvasFrame(canvas);
  if (!frame) return;
  const { context: c, width, height } = frame;
  const size = Math.min(width * .220, height * .211);
  const x = width * .515;
  const y = height * .5;
  c.save();
  c.translate(x, y);
  glow(c, size * .2, 0, size * 2.45, pal.glowIn, pal.glowOut);
  c.save();
  c.rotate(-.16);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.ellipse(0, size * .13, size * (2.62 - i * .24), size * (.64 - i * .081), 0, 0, fullTurn);
    c.strokeStyle = i === 1 ? pal.ringA : pal.ringB;
    c.lineWidth = 1;
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = i * fullTurn / 12;
    const px = size * 2.62 * Math.cos(a);
    const py = size * (.13 + .64 * Math.sin(a));
    circle(c, px, py, i % 4 === 1 ? 2 : 1, pal.dots);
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
    c.strokeStyle = side % 6 === 0 ? pal.strandA : pal.strandB;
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

export type SceneName = "stardust" | "paris" | "webb" | "repair" | "garden" | "refuge" | "solar" | "blackHole";
const scenes = { stardust, paris, webb, repair, garden, refuge, solar, blackHole };

export function paintScene(canvas: HTMLCanvasElement, scene: SceneName, progress: number, thumbnail = false) {
  const frame = canvasFrame(canvas);
  if (!frame) return;
  const { context, width, height } = frame;
  drawScene(context, width, height, scene, progress, thumbnail);
}

export function drawScene(context: CanvasRenderingContext2D, width: number, height: number, scene: SceneName, progress: number, thumbnail: boolean) {
  const scale = Math.min(width / 420, height / (thumbnail ? 206 : 238));
  context.save();
  context.translate((width - 420 * scale) / 2, (height - 238 * scale) / 2);
  context.scale(scale, scale);
  context.lineJoin = "round";
  context.lineCap = "round";
  scenes[scene](context, progress, thumbnail);
  context.restore();
}

export { drawKnot, clamp, mix, knot, knotSides, fullTurn };
