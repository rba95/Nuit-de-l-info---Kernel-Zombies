import { pieces, rooms } from "./museum";

export const salles = [...rooms.map(({ id, name }) => ({ id, nom: name })), { id: "avenir", nom: "Réserve 2046" }];

export function listExhibits(salle?: string) {
  const vitrines = salle === undefined
    ? pieces
    : pieces.filter((piece) => (piece.fiction ? "avenir" : piece.room) === salle);

  return { periode: { debut: 2006, fin: 2046 }, total: vitrines.length, salles, vitrines };
}
