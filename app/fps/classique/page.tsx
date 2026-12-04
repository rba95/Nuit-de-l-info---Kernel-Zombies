import FpsVisit from "@/components/FpsVisit";
import { rooms } from "@/lib/museum";

export const metadata = { title: "Casse-site · version classique" };

/** L’ancienne galerie en raycasting (traces de tir reportées sur le site), conservée telle quelle. */
export default async function GalleryClassic({ searchParams }: { searchParams: Promise<{ salle?: string }> }) {
  const { salle } = await searchParams;
  return <FpsVisit room={rooms.some((r) => r.id === salle) ? salle! : "hall"} />;
}
