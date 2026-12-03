import { creations, itemsOf, rooms } from "./museum";
import type { RoomId } from "./museum";

type Side = "north" | "east" | "south" | "west";
type Area = {id:string; name:string; color:string; x:number; z:number; w:number; d:number; gaps:Partial<Record<Side,number>>};
// Same connections as MuseumMap: the hall opens onto B, D and E; D leads to A, C and the reserve.
const blocks: Record<RoomId,[number,number,number,number,Area["gaps"]]> = {
  cosmos:[0,0,10,12,{east:9}], matiere:[10,6,10,6,{west:9,east:9,south:15,north:15}],
  numerique:[20,0,10,12,{west:9}], vivant:[0,12,10,10,{east:17}], planete:[20,12,10,10,{west:17}]
};
export const areas:Area[] = rooms.map(room=>{
  const [x,z,w,d,gaps]=blocks[room.id];
  return {id:room.id,name:room.name,color:room.color,x,z,w,d,gaps};
});
areas.push({id:"hall",name:"Hall des archives",color:"#deff89",x:10,z:12,w:10,d:10,gaps:{north:15,west:17,east:17}},
  {id:"reserve",name:"Réserve 2046",color:"#edb9ff",x:10,z:0,w:10,d:6,gaps:{south:15}});
export const areaAt=(x:number,z:number)=>areas.find(a=>x>=a.x && x<a.x+a.w && z>=a.z && z<a.z+a.d);
export type Surface = {id:string; title:string; legend:string; url:string; image?:string; color:string};
export type Wall = {x:number; z:number; dx:number; dz:number; length:number; surface?:Surface;color:string};
export const walls:Wall[]=[];
for(const area of areas){
  const segments:Omit<Wall,"surface">[]=[];
  for(const side of ["north","east","south","west"] as const){
    const horizontal=side==="north"||side==="south";
    const base=horizontal?area.x:area.z;
    const end=base+(horizontal?area.w:area.d);
    const gap=area.gaps[side];
    const intervals=gap===undefined?[[base,end]]:[[base,gap-1.15],[gap+1.15,end]];
    for(const [a,b] of intervals){
      // Tangents go clockwise, so the readable front always faces into the room.
      const direction=side==="north"||side==="east"?1:-1;
      const start=direction===1?a:b;
      segments.push({x:horizontal?start:area.x+(side==="east"?area.w:0),
        z:horizontal?area.z+(side==="south"?area.d:0):start,dx:horizontal?direction:0,
        dz:horizontal?0:direction,length:b-a,color:area.color});
    }
  }
  const panels:Surface[]=area.id==="hall"?rooms.map(r=>({id:"porte-"+r.id,title:r.name,legend:"Porte "+r.door,url:"/#trace-porte-"+r.id,color:r.color})):
    (area.id==="reserve"?creations:itemsOf(area.id as RoomId)).map(it=>({
      id:it.id,title:it.title,legend:String(it.year)+" · "+area.name,color:area.color,
      image:"img" in it?it.img?.src:undefined,
      url:(area.id==="reserve"?"/":"/salle/"+area.id)+"#trace-"+it.id
    }));
  // Allocate panels by usable wall length, keeping every archive and every passage.
  const counts=segments.map(()=>0);
  for(const _ of panels){
    let best=0;
    for(let i=1;i<segments.length;i++) if(segments[i].length/(counts[i]+1)>segments[best].length/(counts[best]+1)) best=i;
    counts[best]++;
  }
  let piece=0;
  for(const [i,s] of segments.entries()){
    const n=Math.max(1,counts[i]),length=s.length/n;
    for(let k=0;k<n;k++) walls.push({...s,x:s.x+s.dx*k*length,z:s.z+s.dz*k*length,length,surface:counts[i]?panels[piece++]:undefined});
  }
}
export type Pose={x:number;z:number;yaw:number;pitch:number};
export function spawn(room:string):Pose {
  const a=areas.find(a=>a.id===room) || areas.find(a=>a.id==="hall")!;
  const x=a.x+a.w/2,z=a.z+a.d*.65;
  const front=walls.find(w=>w.surface && areaAt(w.x+w.dx*w.length/2-w.dz*.05,w.z+w.dz*w.length/2+w.dx*.05)?.id===a.id)!;
  return {x,z,yaw:Math.atan2(front.z+front.dz*front.length/2-z,front.x+front.dx*front.length/2-x),pitch:0};
}
export function walk(p:Pose,dx:number,dz:number){
  function free(x:number,z:number){
    if(!areaAt(x,z))return false;
    return !walls.some(w=>{
      const t=Math.max(0,Math.min(w.length,(x-w.x)*w.dx+(z-w.z)*w.dz));
      return Math.hypot(x-w.x-t*w.dx,z-w.z-t*w.dz)<.21;
    });
  }
  if(free(p.x+dx,p.z))p.x+=dx;
  if(free(p.x,p.z+dz))p.z+=dz;
}
export function cast(p:Pose,rx:number,rz:number){
  let nearest=Infinity, wall:Wall|undefined, u=0;
  for(const w of walls){
    const facing=rx*w.dz-rz*w.dx;
    if(facing<=.00001)continue;
    const ax=w.x-p.x,az=w.z-p.z;
    const distance=(ax*w.dz-az*w.dx)/facing;
    if(distance<=.001||distance>=nearest)continue;
    const t=(ax*rz-az*rx)/facing;
    if(t<0||t>w.length)continue;
    nearest=distance;u=t/w.length;wall=w;
  }
  return wall?{wall,distance:nearest,u}:null;
}
