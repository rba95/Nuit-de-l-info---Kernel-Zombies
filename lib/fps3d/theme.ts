import type { Era } from "../era";

/** Une teinte de matériau standard. */
export type Mat = { color: string; metalness: number; roughness: number; emissive?: string; emissiveIntensity?: number };

/** Tout ce qui change dans la galerie 3D quand on change d’époque. */
export type FpsTheme = {
  background: string;
  fog: { color: string; density: number };
  exposure: number;
  envIntensity: number;
  hemi: { sky: string; ground: string; intensity: number };
  ambient: number;
  zenith: { color: string; intensity: number };
  lamps: { color: string; intensity: number };
  floor: Mat & { line: string; grid: "tiles" | "grating" | "light" | "organic" };
  wall: Mat;
  pilaster: Mat;
  ceiling: Mat;
  rib: Mat;
  baseboard: { color: string; intensity: number };
  strip: { color: string; intensity: number };
  stripSide: string;
  /** architecture organique (2046) : ossature courbe, ciel d’aurore, vitrines arrondies flottantes */
  organic: boolean;
  neon: { color: string; intensity: number; visible: boolean };
  bandA: { color: string; visible: boolean };
  bandB: { color: string; visible: boolean };
  witness: { color: string; visible: boolean };
  plinth: Mat & { visible: boolean };
  trim: { color: string; intensity: number };
  glass: { color: string; opacity: number; edge: string };
  holoTint: string;
  node: { color: string; size: number; wire: boolean; wireColor: string };
  particles: { color: string; visible: boolean };
  levitate: boolean;
  weapon: {
    body: Mat;
    trim: Mat;
    accent: Mat;
    core: string;
    led: string;
    sight: string;
    glove: string;
    extras: { amber: boolean; ceramic: boolean; ring: boolean; fins: boolean; organic: boolean };
  };
  laser: {
    core: string;
    sheath: string;
    rings: string;
    sparks: string;
    ringSides: number;
    helixStrands: number;
    wobble: number;
    particles: number;
  };
};

export const FPS_THEMES: Record<Era, FpsTheme> = {
  "2006": {
    background: "#0a0f16",
    fog: { color: "#0a0f16", density: 0.045 },
    exposure: 1.05,
    envIntensity: 0.35,
    hemi: { sky: "#7fb6c9", ground: "#0d141c", intensity: 0.55 },
    ambient: 0.15,
    zenith: { color: "#9fdcea", intensity: 0.35 },
    lamps: { color: "#35d0e8", intensity: 14 },
    floor: { color: "#1a222d", metalness: 0.75, roughness: 0.45, line: "#35d0e8", grid: "grating" },
    wall: { color: "#1b2430", metalness: 0.7, roughness: 0.5 },
    pilaster: { color: "#26313f", metalness: 0.8, roughness: 0.35 },
    ceiling: { color: "#0d141b", metalness: 0.6, roughness: 0.5 },
    rib: { color: "#c8f7ff", metalness: 0.1, roughness: 0.4, emissive: "#9fefff", emissiveIntensity: 1.7 },
    baseboard: { color: "#ff9d3b", intensity: 0.0 },
    strip: { color: "#35d0e8", intensity: 2.4 },
    stripSide: "#35d0e8",
    organic: false,
    neon: { color: "#35d0e8", intensity: 3.2, visible: true },
    bandA: { color: "#1d4ed8", visible: false },
    bandB: { color: "#00b894", visible: false },
    witness: { color: "#ff9d3b", visible: true },
    plinth: { color: "#1c2533", metalness: 0.8, roughness: 0.4, visible: true },
    trim: { color: "#35d0e8", intensity: 2.2 },
    glass: { color: "#9fe8f4", opacity: 0.08, edge: "#35d0e8" },
    holoTint: "#7fe3f2",
    node: { color: "#35d0e8", size: 0.022, wire: true, wireColor: "#35d0e8" },
    particles: { color: "#35d0e8", visible: false },
    levitate: false,
    weapon: {
      body: { color: "#2c3542", metalness: 0.85, roughness: 0.38 },
      trim: { color: "#46525f", metalness: 0.9, roughness: 0.28 },
      accent: { color: "#11171f", metalness: 0.6, roughness: 0.6 },
      core: "#35d0e8",
      led: "#ff9d3b",
      sight: "#35d0e8",
      glove: "#1a1d22",
      extras: { amber: true, ceramic: false, ring: false, fins: true, organic: false },
    },
    laser: { core: "#c8f7ff", sheath: "#35d0e8", rings: "#35d0e8", sparks: "#ff9d3b", ringSides: 6, helixStrands: 1, wobble: 0, particles: 46 },
  },
  "2015": {
    background: "#dfe5ee",
    fog: { color: "#dfe5ee", density: 0.022 },
    exposure: 1.0,
    envIntensity: 0.9,
    hemi: { sky: "#ffffff", ground: "#b9c3d1", intensity: 1.35 },
    ambient: 0.45,
    zenith: { color: "#ffffff", intensity: 2.3 },
    lamps: { color: "#ffffff", intensity: 6 },
    floor: { color: "#2c3644", metalness: 0.35, roughness: 0.35, line: "#46546a", grid: "light" },
    wall: { color: "#eef1f5", metalness: 0.0, roughness: 0.85 },
    pilaster: { color: "#ffffff", metalness: 0.0, roughness: 0.7 },
    ceiling: { color: "#e9eef5", metalness: 0.0, roughness: 0.8 },
    rib: { color: "#ffffff", metalness: 0.0, roughness: 0.5, emissive: "#eaf4ff", emissiveIntensity: 1.5 },
    baseboard: { color: "#1d4ed8", intensity: 0.6 },
    strip: { color: "#1d4ed8", intensity: 1.0 },
    stripSide: "#00b894",
    organic: false,
    neon: { color: "#ffffff", intensity: 0.9, visible: true },
    bandA: { color: "#1d4ed8", visible: true },
    bandB: { color: "#00b894", visible: true },
    witness: { color: "#00b894", visible: false },
    plinth: { color: "#ffffff", metalness: 0.0, roughness: 0.55, visible: true },
    trim: { color: "#1d4ed8", intensity: 0.8 },
    glass: { color: "#e6f0ff", opacity: 0.18, edge: "#1d4ed8" },
    holoTint: "#ffffff",
    node: { color: "#1d4ed8", size: 0.024, wire: false, wireColor: "#00b894" },
    particles: { color: "#1d4ed8", visible: false },
    levitate: false,
    weapon: {
      body: { color: "#f4f6fa", metalness: 0.05, roughness: 0.35 },
      trim: { color: "#d7dde6", metalness: 0.1, roughness: 0.3 },
      accent: { color: "#1d4ed8", metalness: 0.2, roughness: 0.4 },
      core: "#00b894",
      led: "#1d4ed8",
      sight: "#2aa4ff",
      glove: "#1f2530",
      extras: { amber: false, ceramic: true, ring: false, fins: false, organic: false },
    },
    laser: { core: "#ffffff", sheath: "#1d4ed8", rings: "#00b894", sparks: "#1d4ed8", ringSides: 4, helixStrands: 0, wobble: 0, particles: 34 },
  },
  "2026": {
    background: "#0d0d12",
    fog: { color: "#0d0d12", density: 0.03 },
    exposure: 1.1,
    envIntensity: 0.55,
    hemi: { sky: "#cbb5f5", ground: "#121218", intensity: 0.65 },
    ambient: 0.18,
    zenith: { color: "#d9c4ff", intensity: 0.9 },
    lamps: { color: "#ceaefa", intensity: 12 },
    floor: { color: "#16161d", metalness: 0.6, roughness: 0.18, line: "#3a3846", grid: "tiles" },
    wall: { color: "#17171f", metalness: 0.3, roughness: 0.55 },
    pilaster: { color: "#1c1c25", metalness: 0.35, roughness: 0.45 },
    ceiling: { color: "#1b1724", metalness: 0.2, roughness: 0.6 },
    rib: { color: "#efe4ff", metalness: 0.1, roughness: 0.4, emissive: "#d9c4ff", emissiveIntensity: 1.6 },
    baseboard: { color: "#deff89", intensity: 2.0 },
    strip: { color: "#deff89", intensity: 1.8 },
    stripSide: "#deff89",
    organic: false,
    neon: { color: "#f2eaff", intensity: 1.4, visible: true },
    bandA: { color: "#ceaefa", visible: false },
    bandB: { color: "#deff89", visible: false },
    witness: { color: "#deff89", visible: false },
    plinth: { color: "#141419", metalness: 0.4, roughness: 0.5, visible: true },
    trim: { color: "#ceaefa", intensity: 1.6 },
    glass: { color: "#ffffff", opacity: 0.1, edge: "#e9dcff" },
    holoTint: "#ffffff",
    node: { color: "#ceaefa", size: 0.022, wire: false, wireColor: "#ceaefa" },
    particles: { color: "#ceaefa", visible: false },
    levitate: false,
    weapon: {
      body: { color: "#26252e", metalness: 0.55, roughness: 0.32 },
      trim: { color: "#3a3844", metalness: 0.7, roughness: 0.28 },
      accent: { color: "#121217", metalness: 0.4, roughness: 0.6 },
      core: "#ceaefa",
      led: "#deff89",
      sight: "#deff89",
      glove: "#15151b",
      extras: { amber: false, ceramic: false, ring: false, fins: true, organic: false },
    },
    laser: { core: "#f4ffd4", sheath: "#ceaefa", rings: "#ceaefa", sparks: "#deff89", ringSides: 32, helixStrands: 2, wobble: 0, particles: 40 },
  },
  "2046": {
    background: "#061019",
    fog: { color: "#0b2430", density: 0.06 },
    exposure: 1.15,
    envIntensity: 0.6,
    hemi: { sky: "#72ffd2", ground: "#1d1638", intensity: 0.7 },
    ambient: 0.2,
    zenith: { color: "#b59bff", intensity: 0.5 },
    lamps: { color: "#72ffd2", intensity: 10 },
    floor: { color: "#0b1d26", metalness: 0.5, roughness: 0.25, line: "#72ffd2", grid: "organic" },
    wall: { color: "#0f3340", metalness: 0.25, roughness: 0.45 },
    pilaster: { color: "#10293a", metalness: 0.3, roughness: 0.5 },
    ceiling: { color: "#140f2a", metalness: 0.1, roughness: 0.8 },
    rib: { color: "#2a2050", metalness: 0.2, roughness: 0.4, emissive: "#b59bff", emissiveIntensity: 0.55 },
    baseboard: { color: "#72ffd2", intensity: 1.2 },
    strip: { color: "#72ffd2", intensity: 2.4 },
    stripSide: "#72ffd2",
    organic: true,
    neon: { color: "#72ffd2", intensity: 0.8, visible: false },
    bandA: { color: "#72ffd2", visible: false },
    bandB: { color: "#b59bff", visible: false },
    witness: { color: "#72ffd2", visible: false },
    plinth: { color: "#10293a", metalness: 0.3, roughness: 0.5, visible: false },
    trim: { color: "#72ffd2", intensity: 1.8 },
    glass: { color: "#c9fff0", opacity: 0.09, edge: "#72ffd2" },
    holoTint: "#c9fff0",
    node: { color: "#72ffd2", size: 0.026, wire: false, wireColor: "#b59bff" },
    particles: { color: "#72ffd2", visible: true },
    levitate: true,
    weapon: {
      body: { color: "#dfe9f2", metalness: 0.3, roughness: 0.12 },
      trim: { color: "#b9a6ff", metalness: 0.6, roughness: 0.15 },
      accent: { color: "#8fe9d6", metalness: 0.4, roughness: 0.2 },
      core: "#72ffd2",
      led: "#72ffd2",
      sight: "#72ffd2",
      glove: "#d8a888",
      extras: { amber: false, ceramic: false, ring: true, fins: false, organic: true },
    },
    laser: { core: "#e9fff8", sheath: "#72ffd2", rings: "#b59bff", sparks: "#72ffd2", ringSides: 32, helixStrands: 3, wobble: 1, particles: 70 },
  },
};
