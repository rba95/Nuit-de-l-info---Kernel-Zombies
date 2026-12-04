import type { Piece } from "./museum";

/** Les quatre époques du musée. Un seul état global les pilote : l’interface 2D, les canvas et la galerie 3D. */
export type Era = "2006" | "2015" | "2026" | "2046";

export const ERAS: Era[] = ["2006", "2015", "2026", "2046"];
export const DEFAULT_ERA: Era = "2026";
export const ERA_KEY = "kernel-zombies.era";
export const ERA_EVENT = "museum-era";

export const ERA_NAMES: Record<Era, string> = {
  "2006": "Terminal Tech",
  "2015": "Material Design",
  "2026": "Présent",
  "2046": "Futur vivant",
};

/** Le hall de chaque époque (maquettes ui-2006 … ui-2046) : sur-titre, texte, pièce vedette et repères de frise. */
export const ERA_HALL: Record<Era, { kicker: string; lede: string; featured: string; highlights: string[] }> = {
  "2006": {
    kicker: "Ère 2006 · Terminal Tech",
    lede: "Janvier 2006 : les premiers grains cométaires reviennent sur Terre. Redécouvrez l’esthétique des interfaces scientifiques des années 2000.",
    featured: "stardust",
    highlights: ["stardust", "lhc"],
  },
  "2015": {
    kicker: "Ère 2015 · Material Design",
    lede: "Décembre 2015 : l’Accord de Paris rassemble les nations. Un design clair, structuré par des cartes et des couches tactiles.",
    featured: "paris",
    highlights: ["paris", "solar-impulse"],
  },
  "2026": {
    kicker: "Ère 2019–2026 · Présent",
    lede: "Vous revenez de 2046. Vos souvenirs s’effacent. Explorez le présent et choisissez ce que vous voulez transmettre.",
    featured: "webb",
    highlights: ["trou-noir", "webb"],
  },
  "2046": {
    kicker: "Horizon 2034–2046 · Futur vivant",
    lede: "En 2046, l’Humanité a appris à réparer, refroidir ses villes et habiter la planète avec intelligence.",
    featured: "refuges",
    highlights: ["pluie", "refuges"],
  },
};

export const isEra = (v: unknown): v is Era => typeof v === "string" && (ERAS as string[]).includes(v);

/** L’époque qui correspond à l’année d’une pièce : 2006–2012 → 2006, 2013–2018 → 2015, 2019–2030 → 2026, après → 2046. */
export function eraForYear(year: number): Era {
  if (year <= 2012) return "2006";
  if (year <= 2018) return "2015";
  if (year <= 2030) return "2026";
  return "2046";
}

/**
 * Sélectionne exactement 8 pièces cohérentes avec l’époque demandée.
 * Si une salle précise est demandée, ses pièces d’époque passent en priorité,
 * complétées par les autres pièces de la même époque (vitrines animées d’abord).
 */
export function piecesForEra(era: Era, allPieces: Piece[], room?: string): Piece[] {
  const byEra = allPieces.filter((p) => eraForYear(p.year) === era);
  const rank = (a: Piece, b: Piece) => {
    const aRoom = room && a.room === room ? 1 : 0;
    const bRoom = room && b.room === room ? 1 : 0;
    if (aRoom !== bRoom) return bRoom - aRoom;
    const aVitrine = a.vitrine ? 1 : 0;
    const bVitrine = b.vitrine ? 1 : 0;
    if (aVitrine !== bVitrine) return bVitrine - aVitrine;
    return a.year - b.year;
  };
  return [...byEra].sort(rank).slice(0, 8);
}

/** Couleurs partagées par les canvas 2D (nœud du hall, halos des vignettes) et la galerie 3D. */
export type EraPalette = {
  /** teinte HSL du nuage de points du nœud */
  hue: number;
  /** saturation et luminosité de base du nœud */
  sat: number;
  light: number;
  accent: string;
  cta: string;
  glow: string;
  ring: string;
};

export const PALETTES: Record<Era, EraPalette> = {
  "2006": { hue: 188, sat: 82, light: 52, accent: "#35d0e8", cta: "#ff9d3b", glow: "#35d0e8", ring: "#ff9d3b" },
  "2015": { hue: 222, sat: 78, light: 50, accent: "#1d4ed8", cta: "#0d9488", glow: "#2563eb", ring: "#0d9488" },
  "2026": { hue: 264, sat: 96, light: 59, accent: "#ceaefa", cta: "#deff89", glow: "#b879ff", ring: "#ead0ff" },
  "2046": { hue: 160, sat: 90, light: 58, accent: "#72ffd2", cta: "#72ffd2", glow: "#72ffd2", ring: "#b59bff" },
};

/** Script exécuté avant le premier rendu : pose data-era sans flash. */
export const ERA_BOOT = `try{var e=localStorage.getItem("${ERA_KEY}");document.documentElement.dataset.era=/^(2006|2015|2026|2046)$/.test(e)?e:"${DEFAULT_ERA}"}catch(_){document.documentElement.dataset.era="${DEFAULT_ERA}"}`;
