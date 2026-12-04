"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolveAnchor, projectAnchor, interpolateShot } = require("../public/arcade/canon-coords.js");

function makeScene(scrollY) {
  // Simulation fidèle de "Vingt ans qui ont compté" :
  // Débute à docY = 2000, s'épingle à top = 0 entre scrollY = 2000 et scrollY = 5000,
  // puis reprend le défilement vertical après scrollY = 5000.
  const pinStart = 2000;
  const pinEnd = 5000;
  const hOffsetTop = 180;
  let pinTop;
  let hShift = 0;

  if (scrollY < pinStart) {
    pinTop = pinStart - scrollY;
  } else if (scrollY <= pinEnd) {
    pinTop = 0;
    hShift = scrollY - pinStart;
  } else {
    pinTop = pinEnd - scrollY;
    hShift = pinEnd - pinStart;
  }

  return {
    scroll: { x: 0, y: scrollY },
    boxes: {
      frisePin: { left: 0, top: pinTop, right: 1280, bottom: pinTop + 720, width: 1280, height: 720 },
      hscroll: { left: -hShift, top: pinTop + hOffsetTop, right: 4000 - hShift, bottom: pinTop + hOffsetTop + 420, width: 4000, height: 420 },
      riftPin: null,
    },
  };
}

test("tir déclenché juste avant l'entrée : la trajectoire suit la carte même après le passage en défilement horizontal", () => {
  const before = makeScene(1850); // frisePin.top = 150, hscroll.top = 330
  const targetOnCard = { x: 600, y: 500 }; // dans hscroll (y=330..750)
  const anchor = resolveAnchor(targetOnCard, before.boxes, before.scroll);
  assert.equal(anchor.space, "hscroll");
  assert.equal(anchor.lx, 600);
  assert.equal(anchor.ly, 170);

  // Le joueur continue à descendre rapidement jusque dans le défilement horizontal (scrollY = 2600, hShift = 600)
  const during = makeScene(2600);
  const origin = { x: 140, y: 680 };
  const shotMid = interpolateShot(origin, anchor, 0.5, during.boxes, during.scroll);
  const shotEnd = interpolateShot(origin, anchor, 1, during.boxes, during.scroll);

  // La cible doit rester alignée à la carte (Y fixe à 180 + 170 = 350, X décalé de -600 soit 0)
  assert.equal(shotEnd.y, 350);
  assert.equal(shotEnd.x, 0);
  assert.ok(shotMid.x > Math.min(origin.x, shotEnd.x) && shotMid.x < Math.max(origin.x, shotEnd.x));
});

test("tir déclenché pendant la transition horizontale : défilement rapide puis retour en arrière restent exacts", () => {
  const during = makeScene(3200); // hShift = 1200, hscroll.top = 180
  const aim = { x: 520, y: 400 };
  const anchor = resolveAnchor(aim, during.boxes, during.scroll);
  assert.equal(anchor.space, "hscroll");
  assert.equal(anchor.lx, 1720);
  assert.equal(anchor.ly, 220);

  // Défilement rapide en avant (scrollY = 4200, hShift = 2200)
  const fastForward = makeScene(4200);
  const posForward = projectAnchor(anchor, fastForward.boxes, fastForward.scroll);
  assert.deepEqual(posForward, { x: -480, y: 400 });

  // Retour en arrière exactement à scrollY = 3200
  const back = makeScene(3200);
  const posBack = projectAnchor(anchor, back.boxes, back.scroll);
  assert.deepEqual(posBack, aim);

  // Retour encore plus haut avant la section (scrollY = 1900)
  const beforePin = makeScene(1900);
  const posBefore = projectAnchor(anchor, beforePin.boxes, beforePin.scroll);
  assert.deepEqual(posBefore, { x: 1720, y: 100 + 180 + 220 });
});

test("tir sur l'en-tête épinglé et tir après la sortie de la section", () => {
  const during = makeScene(2500);
  const headingAim = { x: 300, y: 90 }; // dans frisePin mais au-dessus de hscroll
  const headAnchor = resolveAnchor(headingAim, during.boxes, during.scroll);
  assert.equal(headAnchor.space, "pin-frise");

  // Toujours épinglé à scrollY = 4500
  const laterPin = makeScene(4500);
  assert.deepEqual(projectAnchor(headAnchor, laterPin.boxes, laterPin.scroll), headingAim);

  // Après la sortie de la section (scrollY = 5300) : un tir hors zone utilise le repère page
  const after = makeScene(5300);
  const belowAim = { x: 420, y: 650 };
  const pageAnchor = resolveAnchor(belowAim, after.boxes, after.scroll);
  assert.equal(pageAnchor.space, "page");
  const evenLower = makeScene(5600);
  assert.deepEqual(projectAnchor(pageAnchor, evenLower.boxes, evenLower.scroll), { x: 420, y: 350 });
});
