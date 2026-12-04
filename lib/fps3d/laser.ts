import * as THREE from "three";
import type { FpsTheme } from "./theme";

const LIFE = 0.34;
const IMPACT_LIFE = 0.6;
const UP = new THREE.Vector3(0, 1, 0);

type Shot = {
  group: THREE.Group;
  impact: THREE.Group;
  age: number;
  length: number;
  core: THREE.Mesh;
  glow: THREE.Mesh;
  helices: THREE.Mesh[];
  rings: THREE.Mesh[];
  wave: THREE.Mesh;
  sparks: THREE.Points;
  velocities: Float32Array;
  mats: THREE.Material[];
  geos: THREE.BufferGeometry[];
};

function additive(color: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
}

/** Hélice unitaire le long de +Y (0 → 1), rayon 1, pour la gaine énergétique. */
function helixGeometry(turns: number, phase: number, wobble: number) {
  const pts: THREE.Vector3[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = phase + t * turns * Math.PI * 2;
    const r = 1 + (wobble ? Math.sin(t * 23 + phase * 3) * 0.35 * wobble : 0);
    pts.push(new THREE.Vector3(Math.cos(a) * r, t, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, 0.06, 4, false);
}

/** VFX du tir laser : cœur incandescent, gaine en hélice, anneaux de pulsation, onde et gerbe d’impact. */
export function createLaser(scene: THREE.Scene) {
  const shots: Shot[] = [];
  const shared = {
    core: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true),
    wave: new THREE.RingGeometry(0.7, 1, 48),
  };
  shared.core.translate(0, 0.5, 0);
  let theme: FpsTheme | null = null;
  let ringGeo = new THREE.TorusGeometry(1, 0.06, 6, 32);

  function applyEra(t: FpsTheme) {
    theme = t;
    ringGeo.dispose();
    ringGeo = new THREE.TorusGeometry(1, t.laser.ringSides <= 6 ? 0.09 : 0.06, 4, t.laser.ringSides);
  }

  const quat = new THREE.Quaternion();
  const dir = new THREE.Vector3();

  function fire(from: THREE.Vector3, to: THREE.Vector3, normal: THREE.Vector3 | null) {
    if (!theme) return;
    const L = theme.laser;
    dir.subVectors(to, from);
    const length = Math.max(0.05, dir.length());
    dir.normalize();
    quat.setFromUnitVectors(UP, dir);

    const mats: THREE.Material[] = [];
    const geos: THREE.BufferGeometry[] = [];
    const group = new THREE.Group();
    group.position.copy(from);
    group.quaternion.copy(quat);

    const coreMat = additive(L.core);
    const core = new THREE.Mesh(shared.core, coreMat);
    core.scale.set(0.012, length, 0.012);
    const glowMat = additive(L.sheath, 0.35);
    const glow = new THREE.Mesh(shared.core, glowMat);
    glow.scale.set(0.045, length, 0.045);
    group.add(core, glow);
    mats.push(coreMat, glowMat);

    const helices: THREE.Mesh[] = [];
    for (let s = 0; s < L.helixStrands; s++) {
      const geo = helixGeometry(Math.max(3, length * 2.4), (s / L.helixStrands) * Math.PI * 2, L.wobble);
      const mat = additive(s % 2 ? L.rings : L.sheath, 0.85);
      const h = new THREE.Mesh(geo, mat);
      h.scale.set(0.07, length, 0.07);
      group.add(h);
      helices.push(h);
      mats.push(mat);
      geos.push(geo);
    }

    const rings: THREE.Mesh[] = [];
    const ringCount = Math.min(7, Math.max(3, Math.round(length / 2.2)));
    for (let i = 0; i < ringCount; i++) {
      const mat = additive(i % 2 ? L.rings : L.sheath, 0.9);
      const r = new THREE.Mesh(ringGeo, mat);
      r.rotation.x = Math.PI / 2;
      r.userData.offset = i / ringCount;
      group.add(r);
      rings.push(r);
      mats.push(mat);
    }
    scene.add(group);

    // Impact : onde concentrique et gerbe de particules
    const impact = new THREE.Group();
    impact.position.copy(to);
    const n = normal ?? dir.clone().negate();
    impact.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    impact.position.addScaledVector(n, 0.01);
    const waveMat = additive(L.sheath, 0.9);
    const wave = new THREE.Mesh(shared.wave, waveMat);
    wave.scale.setScalar(0.05);
    impact.add(wave);
    mats.push(waveMat);

    const count = L.particles;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spread = Math.random();
      const speed = 1.5 + Math.random() * 3.5;
      vel[i * 3] = Math.cos(a) * spread * speed;
      vel[i * 3 + 1] = Math.sin(a) * spread * speed;
      vel[i * 3 + 2] = (0.4 + Math.random()) * speed * 0.8;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const sparkMat = new THREE.PointsMaterial({ color: L.sparks, size: L.wobble ? 0.05 : 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    impact.add(sparks);
    mats.push(sparkMat);
    geos.push(sparkGeo);
    scene.add(impact);

    shots.push({ group, impact, age: 0, length, core, glow, helices, rings, wave, sparks, velocities: vel, mats, geos });
    while (shots.length > 7) remove(shots[0]);
  }

  function remove(s: Shot) {
    scene.remove(s.group, s.impact);
    for (const m of s.mats) m.dispose();
    for (const g of s.geos) g.dispose();
    shots.splice(shots.indexOf(s), 1);
  }

  function update(dt: number) {
    for (const s of [...shots]) {
      s.age += dt;
      const t = s.age / LIFE;
      const beam = Math.max(0, 1 - t);
      const ease = beam * beam;
      (s.core.material as THREE.MeshBasicMaterial).opacity = ease;
      (s.glow.material as THREE.MeshBasicMaterial).opacity = 0.35 * ease;
      s.core.scale.x = s.core.scale.z = 0.012 * (0.6 + beam);
      s.glow.scale.x = s.glow.scale.z = 0.045 * (0.5 + beam);
      for (const h of s.helices) {
        h.rotation.y += dt * 9;
        h.scale.x = h.scale.z = 0.07 * (1 + t * 0.8);
        (h.material as THREE.MeshBasicMaterial).opacity = 0.85 * ease;
      }
      for (const r of s.rings) {
        const travel = (r.userData.offset + s.age * 2.6) % 1;
        r.position.y = travel * s.length;
        const size = 0.06 + 0.05 * Math.sin(travel * Math.PI) + t * 0.05;
        r.scale.setScalar(size);
        r.rotation.z += dt * 4;
        (r.material as THREE.MeshBasicMaterial).opacity = 0.9 * ease;
      }
      const it = s.age / IMPACT_LIFE;
      const fade = Math.max(0, 1 - it);
      s.wave.scale.setScalar(0.05 + it * 0.9);
      (s.wave.material as THREE.MeshBasicMaterial).opacity = 0.9 * fade * fade;
      const arr = s.sparks.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += s.velocities[i] * dt;
        arr[i + 1] += s.velocities[i + 1] * dt;
        arr[i + 2] += s.velocities[i + 2] * dt;
        s.velocities[i + 2] -= dt * 3;
        s.velocities[i] *= 0.96;
        s.velocities[i + 1] *= 0.96;
      }
      s.sparks.geometry.attributes.position.needsUpdate = true;
      (s.sparks.material as THREE.PointsMaterial).opacity = fade;
      if (s.age > IMPACT_LIFE) remove(s);
    }
  }

  function dispose() {
    for (const s of [...shots]) remove(s);
    shared.core.dispose();
    shared.wave.dispose();
    ringGeo.dispose();
  }

  return { applyEra, fire, update, dispose };
}

export type Laser = ReturnType<typeof createLaser>;
