import { pieces, rooms } from "@/lib/museum";

/** API du catalogue (reprise du serveur Node de Rayane). GET /api/vitrines?salle=cosmos|vivant|numerique|matiere|planete|avenir */
const salles = new Set<string>([...rooms.map((r) => r.id), "avenir"]);

export function GET(request: Request) {
  const salle = new URL(request.url).searchParams.get("salle");
  if (salle !== null && !salles.has(salle)) {
    return Response.json({ erreur: "Salle inconnue.", salles: [...salles] }, { status: 400 });
  }
  const vitrines = salle === null ? pieces : salle === "avenir" ? pieces.filter((p) => p.fiction) : pieces.filter((p) => p.room === salle && !p.fiction);
  return Response.json({ periode: { debut: 2006, fin: 2046 }, total: vitrines.length, vitrines });
}
