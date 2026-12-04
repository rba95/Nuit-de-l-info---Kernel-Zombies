import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawScene, knot, knotSides } from "../scenes";
import type { Piece } from "../museum";
import type { FpsTheme } from "./theme";

/* Dimensions de la galerie (mètres). L’allée part de z = +4 et mène au nœud, au fond, vers z = −30. */
export const ROOM = { width: 11, height: 4.4, front: 4, back: -30 };
const HALF = ROOM.width / 2;
const LENGTH = ROOM.front - ROOM.back;
const MID_Z = (ROOM.front + ROOM.back) / 2;
const VITRINE_X = 3.5;
const VITRINE_Z = [-4, -9, -14, -19];
const NODE = new THREE.Vector3(0, 3.2, -25.2);
const PILASTER_Z = [1.5, -1.5, -6.5, -11.5, -16.5, -21.5, -26.5];
const VAULT_TOP = ROOM.height + HALF;
const YEARS = [2006, 2010, 2014, 2018, 2022, 2026, 2030, 2036, 2046];

export type Vitrine = {
  piece: Piece;
  group: THREE.Group;
  floating: THREE.Group;
  plinth: THREE.Mesh;
  holo: THREE.Mesh;
  glass: THREE.Mesh;
  edges: THREE.LineSegments;
  round: THREE.Mesh;
  trim: THREE.Mesh;
  halo: THREE.Mesh;
  scan: number;
  phase: number;
  side: 1 | -1;
};

export type WorldHit = {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  distance: number;
  vitrine: Vitrine | null;
  u: number;
  v: number;
};

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };

/** Texture radiale douce : halo sous les vitrines, lueurs. */
function radialTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Ciel d’aurore (2046) : bandes menthe et violettes sur la voûte. */
function auroraTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b1630";
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 70;
    const grad = g.createLinearGradient(x - 60, 0, x + 60, 256);
    grad.addColorStop(0, "rgba(114,255,210,0)");
    grad.addColorStop(0.45, i % 2 ? "rgba(181,155,255,0.55)" : "rgba(114,255,210,0.6)");
    grad.addColorStop(1, "rgba(114,255,210,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x - 30, 0);
    g.bezierCurveTo(x + 40, 80, x - 50, 170, x + 20, 256);
    g.lineTo(x + 70, 256);
    g.bezierCurveTo(x, 170, x + 90, 80, x + 30, 0);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

/** Années gravées le long de la frise au sol. */
function yearTexture(year: number) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.font = "600 40px monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(year), 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Dalle de sol selon l’époque : carrelage éditorial, grille industrielle, dalles claires ou motif organique. */
function floorCanvas(grid: FpsTheme["floor"]["grid"], line: string, base: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = line;
  if (grid === "tiles") {
    g.globalAlpha = 0.9;
    g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254);
    g.globalAlpha = 0.35;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(256, 256);
    g.stroke();
  } else if (grid === "grating") {
    g.globalAlpha = 0.55;
    g.lineWidth = 1;
    for (let i = 0; i <= 256; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
    g.globalAlpha = 0.9;
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 253, 253);
  } else if (grid === "light") {
    g.globalAlpha = 1;
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 253, 253);
  } else {
    g.globalAlpha = 0.35;
    g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const y = 14 + i * 28 + Math.sin(x / 26 + i) * 8;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  return c;
}

/** Image holographique d’une pièce : scène Canvas de Rayane si elle existe, sinon photo d’archive, sinon motif. */
function holoTexture(piece: Piece, onReady: () => void) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 300;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let additive = true;

  const fallback = () => {
    g.clearRect(0, 0, 512, 300);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 2;
    g.globalAlpha = 0.85;
    const seed = [...piece.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
    g.translate(256, 150);
    for (let j = 0; j < 14; j++) {
      g.rotate(0.13 + (seed % 9) * 0.015);
      g.beginPath();
      g.ellipse(0, 0, 120 - j * 3, 26 + j * 2, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    tex.needsUpdate = true;
  };

  if (piece.vitrine) {
    drawScene(g, 512, 300, piece.vitrine.scene, 1, true);
    tex.needsUpdate = true;
  } else if (piece.img) {
    fallback();
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      g.clearRect(0, 0, 512, 300);
      const s = Math.max(512 / img.width, 300 / img.height);
      g.drawImage(img, (512 - img.width * s) / 2, (300 - img.height * s) / 2, img.width * s, img.height * s);
      // Lignes de balayage : la photo devient un hologramme.
      g.fillStyle = "rgba(0,0,0,0.22)";
      for (let y = 0; y < 300; y += 3) g.fillRect(0, y, 512, 1);
      tex.needsUpdate = true;
      additive = false;
      onReady();
    };
    img.onerror = () => undefined;
    img.src = piece.img.src;
  } else fallback();

  return { tex, additive: () => additive };
}

function standard(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: "#222", metalness: 0.5, roughness: 0.5 });
}
function glow(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false });
}
function setMat(m: THREE.MeshStandardMaterial, t: FpsTheme["wall"]) {
  m.color.set(t.color);
  m.metalness = t.metalness;
  m.roughness = t.roughness;
  m.emissive.set(t.emissive ?? "#000000");
  m.emissiveIntensity = t.emissiveIntensity ?? 1;
}
function setGlow(m: THREE.MeshBasicMaterial, color: string, intensity: number) {
  m.color.set(color).multiplyScalar(Math.max(0.0001, intensity));
}

export function createWorld(scene: THREE.Scene, pieces: Piece[]) {
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const radial = keep(radialTexture());

  const mats = {
    floor: keep(standard()),
    wall: keep(standard()),
    pilaster: keep(standard()),
    ceiling: keep(standard()),
    rib: keep(standard()),
    plinth: keep(standard()),
    baseboard: keep(glow()),
    strip: keep(glow()),
    neon: keep(glow()),
    bandA: keep(glow()),
    bandB: keep(glow()),
    witness: keep(glow()),
    trim: keep(glow()),
    stripSide: keep(glow()),
    bone: keep(new THREE.MeshPhysicalMaterial({ color: "#0f3a46", metalness: 0.2, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2 })),
    round: keep(new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0, roughness: 0.05, transparent: true, opacity: 0.22, iridescence: 1, iridescenceIOR: 1.5, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })),
    year: keep(new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })),
    rings: keep(new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })),
    glass: keep(new THREE.MeshStandardMaterial({ color: "#fff", metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide })),
    edge: keep(new THREE.LineBasicMaterial({ color: "#fff", transparent: true, opacity: 0.9, toneMapped: false })),
    halo: keep(new THREE.MeshBasicMaterial({ map: radial, color: "#fff", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })),
  };
  let floorTex: THREE.CanvasTexture | null = null;
  const aurora = keep(auroraTexture());

  const world = new THREE.Group();
  scene.add(world);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = world) => {
    keep(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.matrixAutoUpdate = parent !== world;
    m.updateMatrix();
    parent.add(m);
    return m;
  };

  /* ——— Coque ——— */
  const floor = add(new THREE.PlaneGeometry(ROOM.width, LENGTH), mats.floor, 0, 0, MID_Z);
  floor.rotation.x = -Math.PI / 2;
  floor.updateMatrix();
  // Voûte en berceau au-dessus des murs
  const ceiling = add(new THREE.CylinderGeometry(HALF, HALF, LENGTH, 48, 1, true, Math.PI / 2, Math.PI), mats.ceiling, 0, ROOM.height, MID_Z);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.material = mats.ceiling;
  (ceiling.material as THREE.MeshStandardMaterial).side = THREE.BackSide;
  ceiling.updateMatrix();
  const vaultEnds = [ROOM.back, ROOM.front].map((z) => {
    const cap = add(new THREE.CircleGeometry(HALF, 48, 0, Math.PI), mats.wall, 0, ROOM.height, z);
    if (z > 0) cap.rotation.y = Math.PI;
    cap.updateMatrix();
    return cap;
  });
  for (const side of [-1, 1]) {
    const wall = add(new THREE.PlaneGeometry(LENGTH, ROOM.height), mats.wall, side * HALF, ROOM.height / 2, MID_Z);
    wall.rotation.y = -side * Math.PI / 2;
    wall.updateMatrix();
  }
  const back = add(new THREE.PlaneGeometry(ROOM.width, ROOM.height), mats.wall, 0, ROOM.height / 2, ROOM.back);
  const front = add(new THREE.PlaneGeometry(ROOM.width, ROOM.height), mats.wall, 0, ROOM.height / 2, ROOM.front);
  front.rotation.y = Math.PI;
  front.updateMatrix();
  void back;

  /* ——— Pilastres, néons verticaux, plinthes lumineuses, bandes, témoins ——— */
  const pilasterGeo = keep(new THREE.BoxGeometry(0.6, ROOM.height, 0.9));
  const neonGeo = keep(new THREE.BoxGeometry(0.035, ROOM.height - 1.2, 0.035));
  const neons: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    for (const z of PILASTER_Z) {
      const p = new THREE.Mesh(pilasterGeo, mats.pilaster);
      p.position.set(side * (HALF - 0.3), ROOM.height / 2, z);
      p.matrixAutoUpdate = false;
      p.updateMatrix();
      world.add(p);
      for (const dz of [-0.52, 0.52]) {
        const n = new THREE.Mesh(neonGeo, mats.neon);
        n.position.set(side * (HALF - 0.62), ROOM.height / 2, z + dz);
        n.matrixAutoUpdate = false;
        n.updateMatrix();
        world.add(n);
        neons.push(n);
      }
    }
    const board = add(new THREE.BoxGeometry(0.04, 0.07, LENGTH), mats.baseboard, side * (HALF - 0.02), 0.1, MID_Z);
    void board;
    const bandA = add(new THREE.BoxGeometry(0.03, 0.16, LENGTH), mats.bandA, side * (HALF - 0.02), 2.7, MID_Z);
    const bandB = add(new THREE.BoxGeometry(0.03, 0.1, LENGTH), mats.bandB, side * (HALF - 0.02), 2.95, MID_Z);
    bandA.userData.band = "A";
    bandB.userData.band = "B";
    // Bandes géométriques en L sur les pilastres (2015)
    PILASTER_Z.forEach((z, i) => {
      const color = i % 2 ? "B" : "A";
      const v = add(new THREE.BoxGeometry(0.03, 2.2, 0.16), color === "A" ? mats.bandA : mats.bandB, side * (HALF - 0.615), 1.75, z + (i % 2 ? 0.25 : -0.25));
      v.userData.band = color;
      const h = add(new THREE.BoxGeometry(0.03, 0.16, 0.7), color === "A" ? mats.bandA : mats.bandB, side * (HALF - 0.615), 2.85, z + (i % 2 ? 0.55 : -0.55));
      h.userData.band = color;
    });
  }
  const bands = world.children.filter((c) => c.userData.band) as THREE.Mesh[];

  // Témoins ambre au sol (2006), instanciés
  const witnessGeo = keep(new THREE.BoxGeometry(0.12, 0.02, 0.05));
  const witnessCount = Math.floor(LENGTH / 1.5) * 2;
  const witness = new THREE.InstancedMesh(witnessGeo, mats.witness, witnessCount);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < witnessCount; i++) {
    const side = i % 2 ? 1 : -1;
    tmp.position.set(side * (HALF - 0.85), 0.012, ROOM.front - 0.7 - Math.floor(i / 2) * 1.5);
    tmp.updateMatrix();
    witness.setMatrixAt(i, tmp.matrix);
  }
  world.add(witness);

  /* ——— Voûte : barres lumineuses longitudinales et arches transversales ——— */
  const BARS = 11;
  const barGeo = keep(new THREE.BoxGeometry(0.42, 0.08, LENGTH));
  const bars = new THREE.InstancedMesh(barGeo, mats.rib, BARS);
  for (let i = 0; i < BARS; i++) {
    const a = Math.PI * (0.08 + (0.84 * i) / (BARS - 1));
    tmp.position.set(Math.cos(a) * (HALF - 0.08), ROOM.height + Math.sin(a) * (HALF - 0.08), MID_Z);
    tmp.rotation.set(0, 0, a - Math.PI / 2);
    tmp.updateMatrix();
    bars.setMatrixAt(i, tmp.matrix);
  }
  tmp.rotation.set(0, 0, 0);
  world.add(bars);
  const archGeo = keep(new THREE.TorusGeometry(HALF - 0.25, 0.22, 8, 40, Math.PI));
  const arches = new THREE.InstancedMesh(archGeo, mats.pilaster, PILASTER_Z.length);
  PILASTER_Z.forEach((z, i) => {
    tmp.position.set(0, ROOM.height, z);
    tmp.updateMatrix();
    arches.setMatrixAt(i, tmp.matrix);
  });
  world.add(arches);

  /* ——— Ossature organique (2046) ——— */
  const boneGeo = keep(new THREE.TorusGeometry(HALF + 0.2, 0.42, 14, 48, Math.PI));
  const bones = new THREE.InstancedMesh(boneGeo, mats.bone, 6);
  for (let i = 0; i < 6; i++) {
    tmp.position.set(0, 0, ROOM.front - 3 - i * 5);
    tmp.scale.set(1, 1.6, 1.6);
    tmp.rotation.set(0, Math.sin(i * 1.7) * 0.08, 0);
    tmp.updateMatrix();
    bones.setMatrixAt(i, tmp.matrix);
  }
  tmp.scale.set(1, 1, 1);
  tmp.rotation.set(0, 0, 0);
  world.add(bones);

  /* ——— Frise lumineuse au sol, graduations et anneaux devant le nœud ——— */
  const stripLen = ROOM.front - (NODE.z + 2.2);
  add(new THREE.BoxGeometry(0.05, 0.012, stripLen), mats.strip, 0, 0.006, ROOM.front - stripLen / 2);
  for (const dx of [-0.32, 0.32]) add(new THREE.BoxGeometry(0.02, 0.01, stripLen), mats.stripSide, dx, 0.005, ROOM.front - stripLen / 2);
  // Années le long de la frise, comme sur les maquettes
  YEARS.forEach((year, i) => {
    const tex = keep(yearTexture(year));
    const mat = keep(mats.year.clone());
    mat.map = tex;
    const label = add(new THREE.PlaneGeometry(0.9, 0.225), mat, 0.62, 0.008, ROOM.front - 1.5 - (i * (stripLen - 3)) / (YEARS.length - 1));
    label.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    label.updateMatrix();
    label.userData.year = true;
  });
  const yearLabels = world.children.filter((c) => c.userData.year) as THREE.Mesh[];
  const tickGeo = keep(new THREE.BoxGeometry(0.22, 0.012, 0.02));
  const tickCount = Math.floor(stripLen);
  const ticks = new THREE.InstancedMesh(tickGeo, mats.strip, tickCount);
  for (let i = 0; i < tickCount; i++) {
    tmp.position.set(0, 0.007, ROOM.front - 0.5 - i);
    tmp.updateMatrix();
    ticks.setMatrixAt(i, tmp.matrix);
  }
  world.add(ticks);
  const floorRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = add(new THREE.RingGeometry(0.9 + i * 0.45, 0.93 + i * 0.45, 64), mats.rings, 0, 0.015 + i * 0.002, NODE.z + 2.6);
    r.rotation.x = -Math.PI / 2;
    r.updateMatrix();
    floorRings.push(r);
  }

  /* ——— Vitrines ——— */
  const plinthGeo = keep(new THREE.BoxGeometry(1.2, 1.0, 1.2));
  const trimGeo = keep(new THREE.BoxGeometry(1.24, 0.035, 1.24));
  const glassGeo = keep(new THREE.BoxGeometry(1.1, 1.1, 1.1));
  const edgeGeo = keep(new THREE.EdgesGeometry(glassGeo));
  const holoGeo = keep(new THREE.PlaneGeometry(1.0, 0.586));
  const haloGeo = keep(new THREE.PlaneGeometry(1.5, 1.5));
  const roundGeo = keep(new RoundedBoxGeometry(1.2, 1.2, 1.2, 5, 0.22));

  const vitrines: Vitrine[] = pieces.slice(0, 8).map((piece, i) => {
    const side: 1 | -1 = i % 2 === 0 ? -1 : 1;
    const z = VITRINE_Z[Math.floor(i / 2)];
    const group = new THREE.Group();
    group.position.set(side * VITRINE_X, 0, z);
    world.add(group);

    const plinth = new THREE.Mesh(plinthGeo, mats.plinth);
    plinth.position.y = 0.5;
    group.add(plinth);

    const floating = new THREE.Group();
    group.add(floating);
    const trim = new THREE.Mesh(trimGeo, mats.trim);
    trim.position.y = 1.0;
    floating.add(trim);

    const holoMat = keep(new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    const { tex, additive } = holoTexture(piece, () => {
      holoMat.blending = additive() ? THREE.AdditiveBlending : THREE.NormalBlending;
      holoMat.opacity = additive() ? 1 : 0.92;
      holoMat.needsUpdate = true;
    });
    keep(tex);
    holoMat.map = tex;
    holoMat.blending = additive() ? THREE.AdditiveBlending : THREE.NormalBlending;
    const holo = new THREE.Mesh(holoGeo, holoMat);
    holo.position.y = 1.58;
    holo.rotation.y = -side * Math.PI / 2;
    floating.add(holo);

    const halo = new THREE.Mesh(haloGeo, mats.halo);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 1.04;
    floating.add(halo);

    const glass = new THREE.Mesh(glassGeo, mats.glass);
    glass.position.y = 1.58;
    floating.add(glass);
    const edgeMat = keep(mats.edge.clone());
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    edges.position.y = 1.58;
    floating.add(edges);
    // Cube de verre arrondi et irisé (2046)
    const round = new THREE.Mesh(roundGeo, mats.round);
    round.position.y = 1.58;
    round.visible = false;
    floating.add(round);

    const v: Vitrine = { piece, group, floating, plinth, holo, glass, edges, round, trim, halo, scan: 0, phase: i * 1.7, side };
    glass.userData.vitrine = v;
    holo.userData.vitrine = v;
    round.userData.vitrine = v;
    return v;
  });

  /* ——— Nœud de mémoire (nuage de points), filaire en 2006 ——— */
  const nodePositions: number[] = [];
  for (const slice of knot as number[][][]) for (const [x, y, z] of slice) nodePositions.push(x, y, z);
  const nodeGeo = keep(new THREE.BufferGeometry());
  nodeGeo.setAttribute("position", new THREE.Float32BufferAttribute(nodePositions, 3));
  const nodeMat = keep(new THREE.PointsMaterial({ size: 0.022, color: "#fff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const node = new THREE.Group();
  node.position.copy(NODE);
  node.scale.setScalar(0.95);
  node.add(new THREE.Points(nodeGeo, nodeMat));
  const wirePositions: number[] = [];
  const slices = knot as number[][][];
  for (let side = 0; side < knotSides; side += 4) {
    for (let s = 0; s < slices.length; s++) {
      const a = slices[s][side];
      const b = slices[(s + 1) % slices.length][side];
      wirePositions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  }
  const wireGeo = keep(new THREE.BufferGeometry());
  wireGeo.setAttribute("position", new THREE.Float32BufferAttribute(wirePositions, 3));
  const wireMat = keep(new THREE.LineBasicMaterial({ color: "#fff", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const wire = new THREE.LineSegments(wireGeo, wireMat);
  node.add(wire);
  const orbitMat = keep(new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.35, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  for (let i = 0; i < 2; i++) {
    const orbit = new THREE.Mesh(keep(new THREE.RingGeometry(2.6 + i * 0.35, 2.615 + i * 0.35, 128)), orbitMat);
    orbit.rotation.x = Math.PI / 2 - 0.25;
    orbit.rotation.y = -0.16 + i * 0.1;
    node.add(orbit);
  }
  node.scale.setScalar(1.25);
  world.add(node);
  const pedestal = add(new THREE.CylinderGeometry(0.9, 1.1, 0.35, 48), mats.bone, 0, 0.175, NODE.z);
  const halo2046 = add(new THREE.TorusGeometry(2.7, 0.04, 10, 96), mats.trim, 0, NODE.y, NODE.z);
  const nodeLight = new THREE.PointLight("#fff", 8, 12, 1.6);
  nodeLight.position.copy(NODE);
  world.add(nodeLight);

  /* ——— Particules bioluminescentes (2046) ——— */
  const PCOUNT = 520;
  const pPos = new Float32Array(PCOUNT * 3);
  const pSpeed = new Float32Array(PCOUNT);
  for (let i = 0; i < PCOUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * (ROOM.width - 1);
    pPos[i * 3 + 1] = Math.random() * (VAULT_TOP - 1);
    pPos[i * 3 + 2] = ROOM.back + Math.random() * LENGTH;
    pSpeed[i] = 0.08 + Math.random() * 0.25;
  }
  const pGeo = keep(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const pMat = keep(new THREE.PointsMaterial({ size: 0.045, map: radial, color: "#fff", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const particles = new THREE.Points(pGeo, pMat);
  particles.frustumCulled = false;
  world.add(particles);

  /* ——— Éclairage ——— */
  const hemi = new THREE.HemisphereLight("#fff", "#000", 1);
  const ambient = new THREE.AmbientLight("#fff", 0.2);
  const zenith = new THREE.DirectionalLight("#fff", 1);
  zenith.position.set(0, 10, MID_Z + 4);
  zenith.target.position.set(0, 0, MID_Z);
  scene.add(hemi, ambient, zenith, zenith.target);
  const lamps = [2, -7, -16].map((z) => {
    const l = new THREE.PointLight("#fff", 10, 11, 1.5);
    l.position.set(0, ROOM.height + 2, z);
    world.add(l);
    return l;
  });

  /* ——— Collisions ——— */
  const bounds = { minX: -HALF + 0.75, maxX: HALF - 0.75, minZ: NODE.z + 2.0, maxZ: ROOM.front - 0.45 };
  const boxes: Box[] = [
    ...vitrines.map((v) => ({ minX: v.group.position.x - 0.72, maxX: v.group.position.x + 0.72, minZ: v.group.position.z - 0.72, maxZ: v.group.position.z + 0.72 })),
  ];

  function collide(pos: THREE.Vector3, radius = 0.32) {
    pos.x = Math.min(bounds.maxX, Math.max(bounds.minX, pos.x));
    pos.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, pos.z));
    for (const b of boxes) {
      const cx = Math.min(b.maxX, Math.max(b.minX, pos.x));
      const cz = Math.min(b.maxZ, Math.max(b.minZ, pos.z));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < radius) {
        if (d > 1e-5) {
          pos.x = cx + (dx / d) * radius;
          pos.z = cz + (dz / d) * radius;
        } else {
          pos.x += radius;
        }
      }
    }
  }

  /* ——— Visée ——— */
  const ray = new THREE.Raycaster();
  ray.far = 60;
  const targets: THREE.Object3D[] = [...vitrines.flatMap((v) => [v.glass, v.round, v.holo]), floor, ceiling, ...vaultEnds, ...world.children.filter((c) => (c as THREE.Mesh).isMesh && (c as THREE.Mesh).material === mats.wall)];
  const pilasterBoxes = world.children.filter((c) => (c as THREE.Mesh).geometry === pilasterGeo);
  targets.push(...pilasterBoxes, node);

  function raycast(origin: THREE.Vector3, dir: THREE.Vector3): WorldHit | null {
    ray.set(origin, dir);
    ray.params.Points = { threshold: 0.08 };
    ray.params.Line = { threshold: 0.04 };
    const hits = ray.intersectObjects(targets, true);
    for (const h of hits) {
      const v = (h.object.userData.vitrine as Vitrine | undefined) ?? null;
      const normal = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : dir.clone().negate();
      if (normal.dot(dir) > 0) normal.negate();
      let u = 0.5;
      let vv = 0.5;
      if (v && h.object === v.holo && h.uv) {
        u = h.uv.x;
        vv = 1 - h.uv.y;
      } else if (v && h.uv) {
        u = h.uv.x;
        vv = 1 - h.uv.y;
      }
      return { point: h.point.clone(), normal, distance: h.distance, vitrine: v, u, v: vv };
    }
    return null;
  }

  /* ——— Époque ——— */
  let theme: FpsTheme | null = null;
  function applyEra(t: FpsTheme) {
    theme = t;
    setMat(mats.floor, t.floor);
    setMat(mats.wall, t.wall);
    setMat(mats.pilaster, t.pilaster);
    setMat(mats.ceiling, t.ceiling);
    setMat(mats.rib, t.rib);
    setMat(mats.plinth, t.plinth);
    floorTex?.dispose();
    floorTex = new THREE.CanvasTexture(floorCanvas(t.floor.grid, t.floor.line, "#ffffff"));
    floorTex.colorSpace = THREE.SRGBColorSpace;
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(ROOM.width / 2, LENGTH / 2);
    floorTex.anisotropy = 8;
    mats.floor.map = floorTex;
    mats.floor.needsUpdate = true;
    setGlow(mats.baseboard, t.baseboard.color, t.baseboard.intensity);
    setGlow(mats.strip, t.strip.color, t.strip.intensity);
    setGlow(mats.neon, t.neon.color, t.neon.intensity);
    setGlow(mats.bandA, t.bandA.color, 1.1);
    setGlow(mats.bandB, t.bandB.color, 1.1);
    setGlow(mats.witness, t.witness.color, 2.2);
    setGlow(mats.trim, t.trim.color, t.trim.intensity);
    setGlow(mats.stripSide, t.stripSide, t.strip.intensity);
    mats.year.color.set(t.strip.color);
    for (const y of yearLabels) (y.material as THREE.MeshBasicMaterial).color.set(t.strip.color);
    // Architecture : voûte nervurée ou ossature organique
    const organic = t.organic;
    bars.visible = arches.visible = !organic;
    bones.visible = pedestal.visible = halo2046.visible = organic;
    for (const p of world.children) if ((p as THREE.Mesh).geometry === pilasterGeo) p.visible = !organic;
    mats.ceiling.emissiveMap = organic ? aurora : null;
    if (organic) {
      mats.ceiling.emissive.set("#ffffff");
      mats.ceiling.emissiveIntensity = 1.1;
    }
    mats.ceiling.needsUpdate = true;
    mats.rings.color.set(t.strip.color);
    for (const n of neons) n.visible = t.neon.visible && !t.organic;
    for (const b of bands) b.visible = b.userData.band === "A" ? t.bandA.visible : t.bandB.visible;
    witness.visible = t.witness.visible;
    mats.glass.color.set(t.glass.color);
    mats.glass.opacity = t.glass.opacity;
    mats.halo.color.set(t.trim.color);
    for (const v of vitrines) {
      (v.edges.material as THREE.LineBasicMaterial).color.set(t.glass.edge);
      (v.holo.material as THREE.MeshBasicMaterial).color.set(t.holoTint);
      v.plinth.visible = t.plinth.visible;
      v.glass.visible = v.edges.visible = v.trim.visible = !t.organic;
      v.round.visible = t.organic;
      if (!t.levitate) v.floating.position.y = 0;
    }
    nodeMat.color.set(t.node.color);
    nodeMat.size = t.node.size;
    wire.visible = t.node.wire;
    wireMat.color.set(t.node.wireColor);
    orbitMat.color.set(t.node.wireColor);
    nodeLight.color.set(t.node.color);
    particles.visible = t.particles.visible;
    pMat.color.set(t.particles.color);
    hemi.color.set(t.hemi.sky);
    hemi.groundColor.set(t.hemi.ground);
    hemi.intensity = t.hemi.intensity;
    ambient.intensity = t.ambient;
    zenith.color.set(t.zenith.color);
    zenith.intensity = t.zenith.intensity;
    for (const l of lamps) {
      l.color.set(t.lamps.color);
      l.intensity = t.lamps.intensity;
    }
  }

  /* ——— Animation ——— */
  function update(time: number, dt: number, reduced: boolean) {
    node.rotation.y = time * 0.12;
    node.rotation.x = Math.sin(time * 0.2) * 0.12;
    for (let i = 0; i < floorRings.length; i++) {
      const r = floorRings[i];
      r.scale.setScalar(1 + ((time * 0.25 + i / 3) % 1) * 0.12);
      r.updateMatrix();
    }
    const lev = theme?.levitate && !reduced;
    for (const v of vitrines) {
      if (lev) v.floating.position.y = 0.28 + Math.sin(time * 1.3 + v.phase) * 0.07;
      else if (theme?.levitate) v.floating.position.y = 0.28;
      v.holo.rotation.y = -v.side * Math.PI / 2 + (reduced ? 0 : Math.sin(time * 0.6 + v.phase) * 0.35);
      if (v.scan > 0) {
        v.scan = Math.max(0, v.scan - dt * 0.6);
        const edge = v.edges.material as THREE.LineBasicMaterial;
        const pulse = 1 + v.scan * 3 * (0.6 + 0.4 * Math.sin(time * 18));
        edge.color.set(theme?.weapon.sight ?? "#ffffff").multiplyScalar(pulse);
        if (v.scan === 0 && theme) edge.color.set(theme.glass.edge);
      }
    }
    if (particles.visible && !reduced) {
      const arr = pGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < PCOUNT; i++) {
        arr[i * 3 + 1] += pSpeed[i] * dt;
        arr[i * 3] += Math.sin(time * 0.5 + i) * 0.002;
        if (arr[i * 3 + 1] > VAULT_TOP - 1) arr[i * 3 + 1] = 0;
      }
      pGeo.attributes.position.needsUpdate = true;
    }
    nodeLight.intensity = 6 + Math.sin(time * 1.4) * 2;
  }

  function scan(v: Vitrine) {
    v.scan = 1;
  }

  function dispose() {
    scene.remove(world, hemi, ambient, zenith, zenith.target);
    floorTex?.dispose();
    for (const d of disposables) d.dispose();
    witness.dispose();
    bars.dispose();
    arches.dispose();
    bones.dispose();
    ticks.dispose();
  }

  return { vitrines, raycast, collide, applyEra, update, scan, dispose, spawn: new THREE.Vector3(0, 1.65, ROOM.front - 1.2), node: NODE };
}

export type World = ReturnType<typeof createWorld>;
