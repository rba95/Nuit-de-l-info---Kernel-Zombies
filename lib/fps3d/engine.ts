import * as THREE from "three";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Era } from "../era";
import type { Piece } from "../museum";
import { FPS_THEMES } from "./theme";
import { createWorld, type Vitrine } from "./world";
import { createWeapon } from "./weapon";
import { createLaser } from "./laser";

const BLOOM: Record<Era, { strength: number; radius: number; threshold: number }> = {
  "2006": { strength: 0.85, radius: 0.45, threshold: 0.62 },
  "2015": { strength: 0.22, radius: 0.3, threshold: 0.92 },
  "2026": { strength: 0.75, radius: 0.55, threshold: 0.6 },
  "2046": { strength: 1.05, radius: 0.7, threshold: 0.5 },
};

const SPEED = 3.3;
const SHOT_COST = 6;
const FIRE_DELAY = 0.16;
const EYE = 1.65;

export type EngineEvents = {
  onLock: (locked: boolean) => void;
  onTarget: (piece: Piece | null) => void;
  onScan: (piece: Piece, u: number, v: number) => void;
  onEnergy: (energy: number) => void;
  onFire: () => void;
};

export function createEngine(canvas: HTMLCanvasElement, pieces: Piece[], era: Era, reduced: boolean, events: EngineEvents) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRoom = new RoomEnvironment();
  const env = pmrem.fromScene(envRoom, 0.04).texture;
  envRoom.dispose();
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 90);
  const weaponCam = new THREE.PerspectiveCamera(70, 1, 0.01, 5);
  scene.add(camera);

  const world = createWorld(scene, pieces);
  const weapon = createWeapon();
  const laser = createLaser(scene);
  camera.position.copy(world.spawn);
  camera.lookAt(0, EYE, world.node.z);

  const muzzleLight = new THREE.PointLight("#fff", 0, 6, 2);
  scene.add(muzzleLight);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.5, 0.6);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const controls = new PointerLockControls(camera, canvas);
  controls.pointerSpeed = 0.9;
  controls.addEventListener("lock", () => events.onLock(true));
  controls.addEventListener("unlock", () => {
    keys.clear();
    trigger = false;
    events.onLock(false);
  });

  /* ——— Époque ——— */
  let current: Era = era;
  function applyFpsEra(next: Era) {
    current = next;
    const t = FPS_THEMES[next];
    scene.background = new THREE.Color(t.background);
    scene.fog = new THREE.FogExp2(t.fog.color, t.fog.density);
    scene.environmentIntensity = t.envIntensity;
    renderer.toneMappingExposure = t.exposure;
    const b = BLOOM[next];
    bloom.strength = b.strength;
    bloom.radius = b.radius;
    bloom.threshold = b.threshold;
    world.applyEra(t);
    weapon.applyEra(t);
    laser.applyEra(t);
    muzzleLight.color.set(t.laser.sheath);
  }
  applyFpsEra(era);

  /* ——— Entrées ——— */
  const keys = new Set<string>();
  let touchActive = false;
  const touch = { x: 0, z: 0 };
  let trigger = false;
  let lookX = 0;
  let lookY = 0;

  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const move = ["z", "q", "s", "d", "w", "a", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"];
    if (!move.includes(k)) return;
    if (e.type === "keydown") {
      if (!controls.isLocked && !touchActive) return;
      e.preventDefault();
      keys.add(k);
    } else keys.delete(k);
  };
  const onDown = (e: MouseEvent) => {
    if (e.button === 0 && controls.isLocked) trigger = true;
  };
  const onUp = (e: MouseEvent) => {
    if (e.button === 0) trigger = false;
  };
  const onMove = (e: MouseEvent) => {
    if (controls.isLocked) {
      lookX += e.movementX;
      lookY += e.movementY;
    }
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  document.addEventListener("mousedown", onDown);
  document.addEventListener("mouseup", onUp);
  document.addEventListener("mousemove", onMove);

  // Regard au doigt (même convention d’Euler que PointerLockControls)
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  function lookBy(dx: number, dy: number) {
    euler.setFromQuaternion(camera.quaternion);
    euler.y -= dx * 0.0042;
    euler.x = Math.max(-1.35, Math.min(1.35, euler.x - dy * 0.0042));
    camera.quaternion.setFromEuler(euler);
    lookX += dx;
    lookY += dy;
  }

  /* ——— Simulation ——— */
  const velocity = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const wish = new THREE.Vector3();
  const center = new THREE.Vector3();
  let energy = 100;
  let lastShot = -10;
  let reportedEnergy = -1;
  let target: Vitrine | null = null;
  let bobPhase = 0;
  let time = 0;
  let raf = 0;
  let last = performance.now();
  let slowFrames = 0;
  let disposed = false;

  function aim() {
    camera.getWorldDirection(center);
    return world.raycast(camera.position, center);
  }

  function shoot() {
    if (energy < SHOT_COST) return;
    energy -= SHOT_COST;
    lastShot = time;
    weapon.fire();
    events.onFire();
    camera.updateMatrixWorld();
    const hit = aim();
    const from = camera.localToWorld(weapon.muzzle().clone());
    const to = hit ? hit.point : camera.position.clone().addScaledVector(center, 40);
    laser.fire(from, to, hit?.normal ?? null);
    muzzleLight.position.copy(from);
    muzzleLight.intensity = 6;
    if (hit?.vitrine) {
      world.scan(hit.vitrine);
      events.onScan(hit.vitrine.piece, hit.u, hit.v);
    }
  }

  function frame(now: number) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    const active = controls.isLocked || touchActive;

    // Déplacement ZQSD / WASD / flèches
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    const f = Number(keys.has("z") || keys.has("w") || keys.has("arrowup")) - Number(keys.has("s") || keys.has("arrowdown")) + touch.z;
    const s = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("q") || keys.has("a") || keys.has("arrowleft")) + touch.x;
    wish.set(0, 0, 0).addScaledVector(forward, f).addScaledVector(right, s);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(active ? SPEED * (keys.has("shift") ? 1.5 : 1) : 0);
    velocity.lerp(wish, 1 - Math.exp(-dt * 10));
    camera.position.addScaledVector(velocity, dt);
    world.collide(camera.position);
    const speed01 = Math.min(1, velocity.length() / SPEED);
    bobPhase += dt * 9 * speed01;
    camera.position.y = EYE + (reduced ? 0 : Math.sin(bobPhase * 2) * 0.022 * speed01);

    // Tir et énergie
    if (trigger && active && time - lastShot > FIRE_DELAY) shoot();
    if (time - lastShot > 0.35) energy = Math.min(100, energy + dt * 24);
    const rounded = Math.round(energy);
    if (rounded !== reportedEnergy) {
      reportedEnergy = rounded;
      events.onEnergy(rounded);
    }

    // Réticule réactif : la vitrine visée
    const hit = active ? aim() : null;
    const next = hit?.vitrine && hit.distance < 14 ? hit.vitrine : null;
    if (next !== target) {
      target = next;
      events.onTarget(next?.piece ?? null);
    }

    world.update(time, dt, reduced);
    laser.update(dt);
    weapon.update(dt, time, speed01, lookX, lookY, energy / 100, reduced);
    lookX = 0;
    lookY = 0;
    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 40);

    renderer.clear();
    composer.render(dt);
    renderer.clearDepth();
    renderer.render(weapon.scene, weaponCam);

    // Qualité adaptative : coupe le bloom si la machine peine
    if (dt > 0.026) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 90 && bloom.enabled) {
      bloom.enabled = false;
      renderer.setPixelRatio(1);
      resize();
    }
  }

  function resize() {
    const w = Math.max(2, canvas.clientWidth);
    const h = Math.max(2, canvas.clientHeight);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = weaponCam.aspect = w / h;
    camera.updateProjectionMatrix();
    weaponCam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  raf = requestAnimationFrame(frame);

  return {
    applyFpsEra,
    get era() {
      return current;
    },
    lock() {
      try {
        const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        r?.catch?.(() => undefined);
      } catch {}
    },
    unlock() {
      controls.unlock();
    },
    setTouch(active: boolean) {
      touchActive = active;
      if (!active) {
        touch.x = touch.z = 0;
        trigger = false;
      }
    },
    setTouchMove(x: number, z: number) {
      touch.x = x;
      touch.z = z;
    },
    setTrigger(on: boolean) {
      trigger = on;
    },
    lookBy,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("mousemove", onMove);
      world.dispose();
      weapon.dispose();
      laser.dispose();
      composer.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
