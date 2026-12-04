import * as THREE from "three";
import type { FpsTheme } from "./theme";

/**
 * Arme procédurale vue à la première personne. Un seul squelette ; matériaux, émissifs et petits détails
 * de silhouette changent avec l’époque. Rendue dans sa propre scène pour ne jamais traverser les murs.
 */
export function createWeapon() {
  const scene = new THREE.Scene();
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const hemi = new THREE.HemisphereLight("#fff", "#222", 1.2);
  const key = new THREE.DirectionalLight("#fff", 2.2);
  key.position.set(-1, 2, 1.5);
  const rim = new THREE.DirectionalLight("#fff", 1.4);
  rim.position.set(1.5, 0.5, -2);
  const flashLight = new THREE.PointLight("#fff", 0, 1.6, 2);
  scene.add(hemi, key, rim, flashLight);

  const body = keep(new THREE.MeshPhysicalMaterial({ color: "#333", metalness: 0.6, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.3 }));
  const trim = keep(new THREE.MeshStandardMaterial({ color: "#444", metalness: 0.8, roughness: 0.3 }));
  const accent = keep(new THREE.MeshStandardMaterial({ color: "#111", metalness: 0.5, roughness: 0.6 }));
  const glove = keep(new THREE.MeshStandardMaterial({ color: "#121216", metalness: 0.1, roughness: 0.85 }));
  const glass = keep(new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0, roughness: 0.05, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }));
  const core = keep(new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false }));
  const led = keep(new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false }));
  const amber = keep(new THREE.MeshBasicMaterial({ color: "#ff9d3b", toneMapped: false }));

  // Viseur holographique : un réticule dessiné, teinté par l’époque
  const sightCanvas = document.createElement("canvas");
  sightCanvas.width = sightCanvas.height = 128;
  const sg = sightCanvas.getContext("2d")!;
  sg.strokeStyle = "#fff";
  sg.fillStyle = "rgba(255,255,255,0.18)";
  sg.beginPath();
  sg.moveTo(18, 4);
  sg.lineTo(110, 4);
  sg.lineTo(124, 18);
  sg.lineTo(124, 110);
  sg.lineTo(110, 124);
  sg.lineTo(18, 124);
  sg.lineTo(4, 110);
  sg.lineTo(4, 18);
  sg.closePath();
  sg.fill();
  sg.lineWidth = 3;
  sg.stroke();
  sg.lineWidth = 2;
  sg.beginPath();
  sg.arc(64, 64, 30, 0, Math.PI * 2);
  sg.stroke();
  sg.beginPath();
  sg.arc(64, 64, 18, 0, Math.PI * 2);
  sg.stroke();
  sg.fillStyle = "#fff";
  sg.fillRect(62, 62, 4, 4);
  for (const [x, y, w, h] of [[64, 22, 1, 14], [64, 92, 1, 14], [22, 64, 14, 1], [92, 64, 14, 1]]) sg.fillRect(x - (w > 1 ? 0 : 1), y - (h > 1 ? 0 : 1), w + 1, h + 1);
  const sightTex = keep(new THREE.CanvasTexture(sightCanvas));
  sightTex.colorSpace = THREE.SRGBColorSpace;
  const sight = keep(new THREE.MeshBasicMaterial({ map: sightTex, color: "#fff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));

  // Écran latéral (jauge d’énergie à LED)
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 64;
  screenCanvas.height = 96;
  const screenTex = keep(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex, color: "#fff", toneMapped: false }));
  let lastScreen = "";
  function paintScreen(energy: number, color: string) {
    const key = Math.round(energy * 10) + color;
    if (key === lastScreen) return;
    lastScreen = key;
    const g = screenCanvas.getContext("2d")!;
    g.fillStyle = "#06080a";
    g.fillRect(0, 0, 64, 96);
    g.fillStyle = color;
    const bars = Math.round(energy * 8);
    for (let i = 0; i < 8; i++) {
      g.globalAlpha = i < bars ? 1 : 0.15;
      g.fillRect(10, 84 - i * 10, 44, 6);
    }
    g.globalAlpha = 1;
    screenTex.needsUpdate = true;
  }

  const gun = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = gun) => {
    keep(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  /* Châssis angulaire : profil latéral extrudé, chanfreiné */
  const profile = new THREE.Shape();
  const pts: [number, number][] = [[0, 0.02], [0.05, -0.045], [0.3, -0.045], [0.34, -0.075], [0.5, -0.075], [0.56, -0.03], [0.56, 0.03], [0.48, 0.062], [0.2, 0.072], [0.06, 0.072], [0, 0.05]];
  profile.moveTo(...pts[0]);
  for (const p of pts.slice(1)) profile.lineTo(...p);
  profile.closePath();
  const chassisGeo = new THREE.ExtrudeGeometry(profile, { depth: 0.078, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
  chassisGeo.translate(0, 0, -0.039);
  chassisGeo.rotateY(Math.PI / 2);
  const chassis = add(chassisGeo, body, 0, 0, 0);

  /* Châssis organique (2046) : courbes douces, biseau épais, comme un coquillage perlé */
  const organicShape = new THREE.Shape();
  organicShape.moveTo(0, 0.03);
  organicShape.bezierCurveTo(0.02, -0.06, 0.12, -0.05, 0.2, -0.035);
  organicShape.bezierCurveTo(0.3, -0.02, 0.33, -0.08, 0.42, -0.07);
  organicShape.bezierCurveTo(0.52, -0.06, 0.58, -0.03, 0.6, 0.0);
  organicShape.bezierCurveTo(0.58, 0.05, 0.5, 0.07, 0.4, 0.06);
  organicShape.bezierCurveTo(0.28, 0.05, 0.22, 0.09, 0.12, 0.08);
  organicShape.bezierCurveTo(0.05, 0.075, -0.01, 0.07, 0, 0.03);
  const organicGeo = new THREE.ExtrudeGeometry(organicShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 5, curveSegments: 24 });
  organicGeo.translate(0, 0, -0.03);
  organicGeo.rotateY(Math.PI / 2);
  const organicBody = add(organicGeo, body, 0, 0, 0);
  // Rail supérieur et capot avant
  add(new THREE.BoxGeometry(0.03, 0.018, 0.34), trim, 0, 0.083, -0.27);
  add(new THREE.BoxGeometry(0.07, 0.04, 0.16), accent, 0, -0.01, -0.5);

  /* Chambre cylindrique vitrée + noyau émissif */
  const chamber = new THREE.Group();
  chamber.position.set(-0.05, -0.012, -0.21);
  chamber.rotation.x = Math.PI / 2;
  gun.add(chamber);
  add(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 28, 1, true), glass, 0, 0, 0, chamber);
  const coreMesh = add(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 16), core, 0, 0, 0, chamber);
  for (const y of [-0.085, 0.085]) add(new THREE.TorusGeometry(0.045, 0.007, 8, 28), trim, 0, y, 0, chamber).rotation.x = Math.PI / 2;

  /* Canon avant + bague de bouche */
  const barrel = new THREE.Group();
  barrel.position.set(0, 0.0, -0.56);
  barrel.rotation.x = Math.PI / 2;
  gun.add(barrel);
  add(new THREE.CylinderGeometry(0.017, 0.02, 0.22, 18), trim, 0, -0.11, 0, barrel);
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 18), accent, 0, -0.03, 0, barrel);
  const muzzleRing = add(new THREE.TorusGeometry(0.02, 0.006, 8, 24), core, 0, -0.222, 0, barrel);
  muzzleRing.rotation.x = Math.PI / 2;
  const MUZZLE = new THREE.Vector3(0, 0, -0.79);

  /* Viseur holographique supérieur */
  add(new THREE.BoxGeometry(0.03, 0.03, 0.05), accent, 0, 0.1, -0.36);
  const sightPanel = add(new THREE.PlaneGeometry(0.085, 0.07), sight, 0, 0.15, -0.36);
  void sightPanel;

  /* Barre LED d’énergie + écran latéral */
  const ledBar = add(new THREE.BoxGeometry(0.004, 0.012, 0.14), led, -0.046, 0.04, -0.12);
  void ledBar;
  const screen = add(new THREE.PlaneGeometry(0.035, 0.05), screenMat, -0.0465, 0.01, -0.04);
  screen.rotation.y = -Math.PI / 2;

  /* Poignée, main gantée et avant-bras */
  const grip = add(new THREE.BoxGeometry(0.045, 0.14, 0.06), accent, 0, -0.1, -0.08);
  grip.rotation.x = 0.32;
  add(new THREE.BoxGeometry(0.085, 0.09, 0.1), glove, 0.005, -0.12, -0.06);
  const forearm = add(new THREE.CapsuleGeometry(0.055, 0.34, 6, 12), glove, 0.04, -0.2, 0.16);
  forearm.rotation.x = 1.15;
  add(new THREE.BoxGeometry(0.07, 0.05, 0.09), glove, -0.02, -0.06, -0.47);

  /* Détails propres à chaque époque */
  const fins = new THREE.Group();
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.06, 0.03, 0.006), trim, 0, 0.088, -0.03 - i * 0.018, fins);
  gun.add(fins);
  const amberLights = new THREE.Group();
  for (const z of [-0.3, -0.42]) add(new THREE.BoxGeometry(0.006, 0.01, 0.018), amber, -0.044, -0.045, z, amberLights);
  // Câbles apparents (2006)
  for (const [y0, y1, r] of [[-0.03, 0.05, 0.005], [-0.045, 0.035, 0.004]] as const) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.045, y0, -0.02), new THREE.Vector3(-0.058, y0 - 0.03, -0.12), new THREE.Vector3(-0.055, y1, -0.24), new THREE.Vector3(-0.044, y1 - 0.01, -0.33)]);
    add(new THREE.TubeGeometry(curve, 24, r, 6, false), accent, 0, 0, 0, amberLights);
  }
  gun.add(amberLights);
  const ceramic = new THREE.Group();
  add(new THREE.BoxGeometry(0.006, 0.06, 0.2), body, -0.046, 0.02, -0.38, ceramic);
  add(new THREE.BoxGeometry(0.0062, 0.012, 0.2), led, -0.047, -0.02, -0.38, ceramic);
  const teal = keep(new THREE.MeshStandardMaterial({ color: "#0d9488", metalness: 0.1, roughness: 0.35 }));
  add(new THREE.BoxGeometry(0.0064, 0.026, 0.12), teal, -0.0472, 0.045, -0.2, ceramic);
  add(new THREE.BoxGeometry(0.0064, 0.05, 0.05), accent, -0.0472, -0.04, -0.12, ceramic);
  gun.add(ceramic);
  const ring = add(new THREE.TorusGeometry(0.045, 0.004, 10, 48), core, 0, 0.16, -0.3);
  ring.rotation.x = Math.PI / 2;
  const ring2 = add(new THREE.TorusGeometry(0.03, 0.003, 8, 40), led, 0, 0, -0.74);

  /* Lueur de bouche */
  const flashCanvas = document.createElement("canvas");
  flashCanvas.width = flashCanvas.height = 64;
  const fg = flashCanvas.getContext("2d")!;
  const grad = fg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  fg.fillStyle = grad;
  fg.fillRect(0, 0, 64, 64);
  const flashTex = keep(new THREE.CanvasTexture(flashCanvas));
  const flashMat = keep(new THREE.SpriteMaterial({ map: flashTex, color: "#fff", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
  const flash = new THREE.Sprite(flashMat);
  flash.position.copy(MUZZLE);
  flash.scale.setScalar(0.16);
  gun.add(flash);
  flashLight.position.copy(MUZZLE);

  const rig = new THREE.Group();
  rig.add(gun);
  scene.add(rig);
  const BASE = new THREE.Vector3(0.24, -0.23, -0.42);
  rig.position.copy(BASE);
  gun.rotation.set(0.012, 0.035, 0);

  let kick = 0;
  let flashAmt = 0;
  let stepPhase = 0;
  let swayX = 0;
  let swayY = 0;
  let theme: FpsTheme | null = null;

  function applyEra(t: FpsTheme) {
    theme = t;
    const w = t.weapon;
    body.color.set(w.body.color);
    body.metalness = w.body.metalness;
    body.roughness = w.body.roughness;
    body.iridescence = w.extras.ring ? 1 : 0;
    body.iridescenceIOR = 1.6;
    body.clearcoat = w.extras.ceramic || w.extras.ring ? 1 : 0.35;
    body.transmission = 0;
    trim.color.set(w.trim.color);
    trim.metalness = w.trim.metalness;
    trim.roughness = w.trim.roughness;
    accent.color.set(w.accent.color);
    accent.metalness = w.accent.metalness;
    accent.roughness = w.accent.roughness;
    core.color.set(w.core).multiplyScalar(1.6);
    led.color.set(w.led).multiplyScalar(1.4);
    sight.color.set(w.sight);
    glass.color.set(w.core);
    flashMat.color.set(t.laser.core);
    flashLight.color.set(t.laser.sheath);
    fins.visible = w.extras.fins;
    glove.color.set(w.glove);
    glove.roughness = w.extras.organic ? 0.55 : 0.85;
    chassis.visible = !w.extras.organic;
    organicBody.visible = w.extras.organic;
    amberLights.visible = w.extras.amber;
    ceramic.visible = w.extras.ceramic;
    ring.visible = ring2.visible = w.extras.ring;
    hemi.color.set(t.hemi.sky);
    hemi.groundColor.set(t.hemi.ground);
    hemi.intensity = t.hemi.intensity * 1.2 + 0.4;
    key.color.set(t.zenith.color);
    rim.color.set(t.lamps.color);
    lastScreen = "";
  }

  function fire() {
    kick = 1;
    flashAmt = 1;
  }

  /** speed : 0–1 (marche), look : déplacement de la souris pendant la frame. */
  function update(dt: number, time: number, speed: number, lookX: number, lookY: number, energy: number, reduced: boolean) {
    const k = 1 - Math.exp(-dt * 14);
    kick += (0 - kick) * k;
    flashAmt = Math.max(0, flashAmt - dt * 9);
    const motion = reduced ? 0.25 : 1;
    stepPhase += dt * (5 + speed * 6) * speed;
    swayX += (-lookX * 0.00035 - swayX) * (1 - Math.exp(-dt * 10));
    swayY += (lookY * 0.00035 - swayY) * (1 - Math.exp(-dt * 10));
    const breathe = Math.sin(time * 1.4) * 0.004 * motion;
    const bobY = -Math.abs(Math.sin(stepPhase)) * 0.016 * speed * motion;
    const bobX = Math.cos(stepPhase) * 0.01 * speed * motion;
    rig.position.set(BASE.x + bobX + Math.sin(time * 0.7) * 0.003 * motion + swayX, BASE.y + bobY + breathe + swayY, BASE.z + kick * 0.065);
    rig.rotation.set(kick * 0.11 + swayY * 2, swayX * 2 + Math.sin(time * 0.9) * 0.004 * motion, bobX * 0.6);
    flashMat.opacity = flashAmt;
    flash.scale.setScalar(0.12 + flashAmt * 0.18);
    flashLight.intensity = flashAmt * 3;
    coreMesh.scale.set(1, 0.9 + 0.1 * Math.sin(time * 8), 1);
    core.color.set(theme?.weapon.core ?? "#fff").multiplyScalar(1.2 + energy * 0.8 + flashAmt);
    if (ring.visible) {
      ring.rotation.z = time * 1.6;
      ring.rotation.x = Math.PI / 2 + Math.sin(time * 1.2) * 0.12;
      ring.position.y = 0.16 + Math.sin(time * 2) * 0.006;
      ring2.rotation.z = -time * 2.4;
    }
    paintScreen(energy, theme?.weapon.led ?? "#ffffff");
  }

  /** Position de la bouche du canon dans l’espace caméra (pour faire partir le laser au bon endroit). */
  const muzzleOut = new THREE.Vector3();
  function muzzle() {
    rig.updateMatrixWorld(true);
    return muzzleOut.copy(MUZZLE).applyMatrix4(gun.matrixWorld);
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { scene, applyEra, fire, update, muzzle, dispose };
}

export type Weapon = ReturnType<typeof createWeapon>;
