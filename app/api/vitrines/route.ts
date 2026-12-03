import { listExhibits, salles } from "@/lib/catalogue";

/** API du catalogue (reprise du serveur Node de Rayane). GET /api/vitrines?salle=cosmos|vivant|numerique|matiere|planete|avenir */
export function GET(request: Request) {
  const salle = new URL(request.url).searchParams.get("salle");
  if (salle !== null && !salles.some(({ id }) => id === salle)) {
    return Response.json({ erreur: "Salle inconnue.", salles: salles.map(({ id }) => id) }, { status: 400 });
  }
  return Response.json(listExhibits(salle ?? undefined));
}
