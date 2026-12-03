// One material map per museum surface. Coordinates are fractions of its width
// and height, so a mobile reflow cannot move a hit onto another exhibit.
export const GRID = 96;
export const EVENT = "museum-impact";
const prefix = "kernel-zombies.fps.v1.";
const cache = new Map<string, Uint8Array>();
export function validSurface(id: string) { return /^[a-z0-9-]{1,90}$/.test(id); }
export function material(id: string) {
  let pixels = cache.get(id);
  if (pixels) return pixels;
  pixels = new Uint8Array(GRID * GRID);
  try {
    const raw = sessionStorage.getItem(prefix + id);
    if (raw && raw.length === GRID * GRID / 4) {
      for (let i=0;i<pixels.length;i++) pixels[i] = (raw.charCodeAt(i >> 2) >> ((i % 4)*2)) & 3;
    }
  } catch { /* Memory still works when storage is disabled. */ }
  cache.set(id,pixels);
  return pixels;
}
export function strike(id: string, u: number, v: number, laser: boolean) {
  if (!validSurface(id)) return 0;
  const pixels=material(id), radius=laser?4.6:11;
  const x=u*GRID, y=v*GRID;
  const reach=Math.ceil(radius*1.1);
  let fresh=0;
  for(let j=Math.max(0,Math.floor(y)-reach);j<Math.min(GRID,y+reach);j++){
    for(let i=Math.max(0,Math.floor(x)-reach);i<Math.min(GRID,x+reach);i++){
      const dx=i+.5-x,dy=j+.5-y,angle=Math.atan2(dy,dx);
      const r=radius*(.90+.07*Math.sin(angle*5+x)+.04*Math.cos(angle*7+y));
      const index=j*GRID+i;
      if(dx*dx+dy*dy<=r*r && !pixels[index]){pixels[index]=laser?2:1;fresh++;}
    }
  }
  if(fresh){
    let data="";
    for(let i=0;i<pixels.length;i+=4) data+=String.fromCharCode(pixels[i]|pixels[i+1]<<2|pixels[i+2]<<4|pixels[i+3]<<6);
    try {sessionStorage.setItem(prefix+id,data);} catch {}
    window.dispatchEvent(new CustomEvent(EVENT,{detail:id}));
  }
  return fresh;
}
export function paintMarks(ctx: CanvasRenderingContext2D,id:string) {
  const pixels=material(id);
  const image=ctx.createImageData(GRID,GRID);
  for(let i=0;i<pixels.length;i++){
    if(!pixels[i]) continue;
    const top=i<GRID || !pixels[i-GRID], left=i%GRID===0 || !pixels[i-1];
    const edge=top || left || !pixels[i+GRID] || i%GRID===GRID-1 || !pixels[i+1];
    const rgb=edge ? (pixels[i]===2 ? [219,113,55] : top||left?[104,94,119]:[198,188,207]) : [255,255,255];
    image.data.set([...rgb,255],i*4);
  }
  ctx.putImageData(image,0,0);
}
