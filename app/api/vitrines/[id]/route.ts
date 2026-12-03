import { pieceById } from "@/lib/museum";

/** GET /api/vitrines/webb : cartel et données d’une vitrine. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const piece = pieceById((await params).id);
  if (!piece) return Response.json({ erreur: "Vitrine inconnue." }, { status: 404 });
  return Response.json(piece);
}
