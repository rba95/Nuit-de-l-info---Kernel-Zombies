import FpsGallery from "@/components/FpsGallery";
import { rooms } from "@/lib/museum";

export const metadata = { title: "Mode FPS 3D" };

/** Galerie 3D (Three.js) synchronisée sur l’époque du musée. ?salle=cosmos|…|reserve */
export default async function Gallery({ searchParams }: { searchParams: Promise<{ salle?: string }> }) {
  const { salle } = await searchParams;
  const room = salle === "reserve" || rooms.some((r) => r.id === salle) ? salle! : "hall";
  return <FpsGallery key={room} room={room} />;
}
