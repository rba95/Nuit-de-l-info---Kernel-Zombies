import FpsVisit from "@/components/FpsVisit";
import { rooms } from "@/lib/museum";
export const metadata={title:"Visite FPS · Casse-site"};
export default async function Gallery({searchParams}:{searchParams:Promise<{salle?:string}>}){
  const {salle}=await searchParams;
  return <FpsVisit room={rooms.some(r=>r.id===salle)?salle!:"hall"}/>;
}
