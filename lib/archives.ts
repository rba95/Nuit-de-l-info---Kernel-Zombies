import { pieceById, type Piece } from "./museum";

export type ArchiveAnnotation = {
  id: string;
  x: number;
  y: number;
  title: string;
  detail: string;
};

export type ArchiveDossier = {
  pieceId: string;
  cote: string;
  exactDate: string;
  attribution: string;
  detailPrompt: string;
  explain: string;
  magnifier: {
    title: string;
    caption: string;
    focusX: number;
    focusY: number;
  };
  futureId: string;
  futureNote: string;
  annotations: ArchiveAnnotation[];
};

export const ARCHIVE_QUESTION =
  "« Que s’est-il passé entre 2006 et 2046 ? » — Quelles aventures humaines méritent de rester en mémoire pour observer, soigner et habiter la planète ?";

export const ARCHIVE_SOURCE_NOTE =
  "Question adaptée du sujet officiel « La Nuit de l’Info 2026 — la 20ème édition » ; dates et attributions vérifiées auprès des agences et comités sources.";

export const ARCHIVE_DOSSIERS: ArchiveDossier[] = [
  {
    pieceId: "stardust",
    cote: "ARC-2006 · COSMOS",
    exactDate: "15 janvier 2006",
    attribution: "NASA · Jet Propulsion Laboratory (Mission Stardust)",
    detailPrompt: "Observez la trace en forme de carotte laissée par un grain cométaire dans le bloc d’aérogel.",
    explain:
      "L’aérogel de silice freine des poussières lancées à 6,1 km/s sans les vaporiser. Conserver ces grains sur Terre permet à des générations futures de les analyser avec des microscopes qui n’existaient pas lors du lancement en 1999.",
    magnifier: {
      title: "Fragment de silicate piégé dans l’aérogel",
      caption: "La cavité conique (à gauche) conserve intacte la trajectoire d’entrée du grain issu de la comète 81P/Wild 2.",
      focusX: 54,
      focusY: 46,
    },
    futureId: "archive",
    futureNote: "En 2046, l’Archive de verre gravée au laser reprend exactement cette logique : préserver un support lisible sans électricité pendant des siècles.",
    annotations: [
      { id: "a1", x: 26, y: 38, title: "Matrice d’aérogel", detail: "Solide composé à 99,8 % d’air, conçu pour amortir un impact hypervéloce." },
      { id: "a2", x: 54, y: 48, title: "Sillage du grain", detail: "La trace mesure jusqu’à 200 fois la taille de la particule qu’elle arrête." },
      { id: "a3", x: 76, y: 66, title: "Capsule de retour", detail: "Atterrissage dans le désert de l’Utah le 15 janvier 2006 après 4,6 milliards de km." },
    ],
  },
  {
    pieceId: "crispr",
    cote: "ARC-2012 · VIVANT",
    exactDate: "28 juin 2012",
    attribution: "Emmanuelle Charpentier & Jennifer Doudna · Science / Prix Nobel de chimie 2020",
    detailPrompt: "Repérez le guide ARN qui désigne la séquence d’ADN exacte où la protéine Cas9 vient couper.",
    explain:
      "Inspirés d’un mécanisme immunitaire bactérien, ces ciseaux moléculaires remplacent des années d’ingénierie complexe par un simple brin d’ARN programmable. Onze ans plus tard, le premier traitement humain contre la drépanocytose (Casgevy, 2023) est autorisé.",
    magnifier: {
      title: "Complexe Cas9–ARN–ADN (structure PDB 4OO8)",
      caption: "Le brin guide épouse la double hélice cible avant que les deux domaines catalytiques n’ouvrent la séquence.",
      focusX: 50,
      focusY: 50,
    },
    futureId: "organes",
    futureNote: "En 2045–2046, l’édition ciblée et la culture cellulaire ouvrent la voie aux greffes sans liste d’attente.",
    annotations: [
      { id: "c1", x: 32, y: 34, title: "ARN guide programmable", detail: "Séquence de 20 nucléotides qui sert d’adresse postale sur le génome." },
      { id: "c2", x: 52, y: 52, title: "Site de coupure double brin", detail: "Coupure nette à trois paires de bases en amont du motif PAM." },
      { id: "c3", x: 72, y: 62, title: "Transition clinique (2023)", detail: "Autorisation britannique MHRA de Casgevy le 16 novembre 2023." },
    ],
  },
  {
    pieceId: "paris",
    cote: "ARC-2015 · PLANÈTE",
    exactDate: "12 décembre 2015",
    attribution: "COP21 · Convention-cadre des Nations Unies sur les changements climatiques (UNFCCC)",
    detailPrompt: "Examinez le faisceau des courbes d’émissions qui bifurquent vers le seuil de +1,5 °C / +2 °C.",
    explain:
      "Adopté par 196 parties au Bourget, l’Accord de Paris remplace un plafond unique imposé par des contributions nationales révisées tous les cinq ans à la hausse. Le document fixe un cap partagé tout en organisant la transparence des résultats.",
    magnifier: {
      title: "Convergence des trajectoires (Article 2)",
      caption: "Chaque courbe représente une trajectoire nationale ramenée dans l’enveloppe compatible avec le maintien sous 2 °C.",
      focusX: 58,
      focusY: 42,
    },
    futureId: "refuges",
    futureNote: "En 2038–2046, la carte des refuges frais traduit cet accord global en équipement municipal de proximité contre les canicules.",
    annotations: [
      { id: "p1", x: 24, y: 30, title: "Trajectoire tendancielle", detail: "Sans bifurcation, le réchauffement dépassait 3 °C avant la fin du siècle." },
      { id: "p2", x: 56, y: 46, title: "Cliquet de 5 ans", detail: "Mécanisme de révision obligatoire où chaque nouvel engagement doit progresser." },
      { id: "p3", x: 78, y: 68, title: "196 signataires", detail: "Premier traité climatique universel juridiquement contraignant sur la transparence." },
    ],
  },
  {
    pieceId: "trou-noir",
    cote: "ARC-2019 · COSMOS",
    exactDate: "10 avril 2019",
    attribution: "Collaboration Event Horizon Telescope (EHT) · CC BY 4.0",
    detailPrompt: "Observez l’asymétrie lumineuse en bas de l’anneau : le gaz qui s’approche de nous paraît plus brillant.",
    explain:
      "Pour résoudre un objet gros comme une orange sur la Lune depuis 55 millions d’années-lumière, huit observatoires répartis sur quatre continents ont synchronisé leurs horloges atomiques et transporté 5 pétaoctets de disques durs.",
    magnifier: {
      title: "Ombre de M87* et effet Doppler relativiste",
      caption: "Le croissant inférieur plus intense confirme la rotation du plasma à une vitesse proche de celle de la lumière.",
      focusX: 50,
      focusY: 56,
    },
    futureId: "ciel",
    futureNote: "En 2043, l’observatoire partagé des écoles applique cette même science ouverte à des télescopes citoyens mis en réseau.",
    annotations: [
      { id: "t1", x: 50, y: 48, title: "Horizon des événements", detail: "Zone centrale sombre de 40 milliards de km de diamètre au cœur de Messier 87." },
      { id: "t2", x: 52, y: 68, title: "Croissant Doppler", detail: "La matière en rotation vers la Terre voit son rayonnement amplifié." },
      { id: "t3", x: 24, y: 30, title: "Interféromètre planétaire", detail: "Résolution angulaire de 20 microsecondes d’arc à 1,3 mm de longueur d’onde." },
    ],
  },
  {
    pieceId: "webb",
    cote: "ARC-2022 · COSMOS",
    exactDate: "12 juillet 2022",
    attribution: "NASA / ESA / CSA / STScI · Télescope spatial James Webb",
    detailPrompt: "Regardez les 18 hexagones dorés alignés à 10 nanomètres près pour ne former qu’un seul miroir.",
    explain:
      "Trop large pour tenir dans une fusée Ariane 5, le miroir de 6,5 mètres s’est déplié dans l’espace à 1,5 million de km de la Terre, puis chacun de ses 18 segments en béryllium a été calibré au millionième de millimètre.",
    magnifier: {
      title: "Segmentation hexagonale & Falaises cosmiques",
      caption: "Chaque hexagone dispose de 7 actionneurs motorisés permettant de corriger la mise au point en orbite L2.",
      focusX: 48,
      focusY: 44,
    },
    futureId: "filet",
    futureNote: "En 2039, le filet à débris orbital protège ces points d’observation précieux contre la saturation de l’orbite basse.",
    annotations: [
      { id: "w1", x: 30, y: 36, title: "18 segments de béryllium", detail: "Recouverts d’une couche d’or de 100 nanomètres optimisée pour l’infrarouge." },
      { id: "w2", x: 52, y: 50, title: "Alignement au foyer", detail: "Précision de phase inférieure à 1/10 000e de l’épaisseur d’un cheveu." },
      { id: "w3", x: 74, y: 64, title: "Pouponnière NGC 3324", detail: "La lumière infrarouge traverse les poussières opaques aux télescopes optiques." },
    ],
  },
];

export type ResolvedArchive = ArchiveDossier & {
  piece: Piece;
  futurePiece: Piece;
};

export function getArchiveDossiers(): ResolvedArchive[] {
  return ARCHIVE_DOSSIERS.flatMap((d) => {
    const piece = pieceById(d.pieceId);
    const futurePiece = pieceById(d.futureId);
    return piece && futurePiece ? [{ ...d, piece, futurePiece }] : [];
  });
}
