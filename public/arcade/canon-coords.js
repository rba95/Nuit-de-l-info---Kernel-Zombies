/* Résolution et projection des coordonnées de tir à travers les transitions vertical ↔ horizontal / épinglé. */
(function (root) {
  "use strict";

  function contains(box, p) {
    if (!box) return false;
    return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
  }

  /**
   * Convertit un point écran (clientX, clientY) en ancre stable dans le repère de l'élément visé :
   * - "hscroll" : piste horizontale [data-hscroll] ("Vingt ans qui ont compté")
   * - "pin-frise" : en-tête/conteneur épinglé de la frise (.frise-pin)
   * - "pin-rift" : conteneur épinglé de La Faille (.rift-pin)
   * - "page" : coordonnées document classiques
   */
  function resolveAnchor(clientPoint, boxes = {}, scroll = { x: 0, y: 0 }) {
    if (contains(boxes.hscroll, clientPoint)) {
      return {
        space: "hscroll",
        lx: clientPoint.x - boxes.hscroll.left,
        ly: clientPoint.y - boxes.hscroll.top,
      };
    }
    if (contains(boxes.frisePin, clientPoint)) {
      return {
        space: "pin-frise",
        lx: clientPoint.x - boxes.frisePin.left,
        ly: clientPoint.y - boxes.frisePin.top,
      };
    }
    if (contains(boxes.riftPin, clientPoint)) {
      return {
        space: "pin-rift",
        lx: clientPoint.x - boxes.riftPin.left,
        ly: clientPoint.y - boxes.riftPin.top,
      };
    }
    return {
      space: "page",
      lx: clientPoint.x + (scroll.x || 0),
      ly: clientPoint.y + (scroll.y || 0),
    };
  }

  /**
   * Projette une ancre vers les coordonnées écran actuelles en fonction de la position
   * courante des conteneurs épinglés/horizontaux et du défilement.
   */
  function projectAnchor(anchor, boxes = {}, scroll = { x: 0, y: 0 }) {
    if (anchor.space === "hscroll" && boxes.hscroll) {
      return {
        x: boxes.hscroll.left + anchor.lx,
        y: boxes.hscroll.top + anchor.ly,
      };
    }
    if (anchor.space === "pin-frise" && boxes.frisePin) {
      return {
        x: boxes.frisePin.left + anchor.lx,
        y: boxes.frisePin.top + anchor.ly,
      };
    }
    if (anchor.space === "pin-rift" && boxes.riftPin) {
      return {
        x: boxes.riftPin.left + anchor.lx,
        y: boxes.riftPin.top + anchor.ly,
      };
    }
    return {
      x: anchor.lx - (scroll.x || 0),
      y: anchor.ly - (scroll.y || 0),
    };
  }

  /**
   * Calcule la position instantanée d'un projectile en vol vers son ancre.
   * Même si la caméra passe en défilement horizontal pendant le vol, la cible est re-projetée
   * sur l'élément visé pour que le projectile poursuive sa trajectoire sans remonter.
   */
  function interpolateShot(origin, anchor, t, boxes = {}, scroll = { x: 0, y: 0 }) {
    const clamped = Math.max(0, Math.min(1, t));
    const target = projectAnchor(anchor, boxes, scroll);
    return {
      x: origin.x + (target.x - origin.x) * clamped,
      y: origin.y + (target.y - origin.y) * clamped,
      target,
    };
  }

  const api = { resolveAnchor, projectAnchor, interpolateShot };
  root.CanonCoords = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
