import { areas, areaAt, cast, type Pose, type Wall } from "./gallery";
import { GRID, paintMarks } from "./impact";
import { vitrines } from "./museum";
import { drawScene } from "./scenes";

const SIZE=384, HALF_HEIGHT=1.7, FOV=.82;
// Frame and caption belong to the wall. Only the image rectangle maps onto the web artwork.
const panel = { x: 12, y: 48, width: 360, height: 288 };
export function galleryRenderer(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext("2d",{alpha:false})!;
  const textures=new Map<Wall,HTMLCanvasElement>();
  const repaint=new Map<string,()=>void>();
  let disposed=false;
  function texture(w:Wall){
    const saved=textures.get(w);if(saved)return saved;
    const art=document.createElement("canvas");art.width=art.height=SIZE;
    const b=art.getContext("2d")!,s=w.surface;
    const scene=s && vitrines[s.id]?.scene;
    function background(){
      const gradient=b.createLinearGradient(0,0,SIZE,SIZE);
      gradient.addColorStop(0,w.color);gradient.addColorStop(.04,"#34303e");gradient.addColorStop(1,"#17161e");
      b.fillStyle=gradient;b.fillRect(0,0,SIZE,SIZE);
      b.strokeStyle="#ffffff12";b.lineWidth=1;
      for(let j=0;j<SIZE;j+=32){b.strokeRect(j,0,1,SIZE);b.strokeRect(0,j,SIZE,1);}
      if(!s)return;
      if(scene){
        b.save();b.translate(panel.x,panel.y);
        b.beginPath();b.rect(0,0,panel.width,panel.height);b.clip();
        drawScene(b,panel.width,panel.height,scene,1,true);b.restore();
        return;
      }
      b.save();b.translate(SIZE/2,SIZE/2);b.strokeStyle=s.color;b.lineWidth=2;
      const seed=[...s.id].reduce((n,c)=>n+c.charCodeAt(0),0);
      for(let j=0;j<12;j++){
        b.rotate(.12+seed%9*.014);b.beginPath();b.ellipse(0,0,88-j*2,22+j,0,0,Math.PI*2);b.stroke();
      }
      b.restore();
    }
    function label(){
      if(!s)return;
      b.fillStyle="#15151cf5";b.fillRect(0,336,SIZE,48);
      b.fillStyle=s.color;b.font="17px monospace";b.fillText(s.legend,14,32,SIZE-28);
      b.fillStyle="#fff6df";b.font="23px Georgia";b.fillText(s.title,14,367,SIZE-28);
    }
    background();label();
    const out=document.createElement("canvas");out.width=out.height=SIZE;
    const painter=out.getContext("2d")!;
    const mask=document.createElement("canvas");mask.width=mask.height=GRID;
    function refresh(){
      painter.drawImage(art,0,0);
      if(s){paintMarks(mask.getContext("2d")!,s.id);painter.drawImage(mask,panel.x,panel.y,panel.width,panel.height);}
    }
    refresh();
    if(s){
      repaint.set(s.id,refresh);
      if(s.image && !scene){
        const img=new Image();img.onload=()=>{
          if(disposed)return;
          const scale=Math.max(panel.width/img.width,panel.height/img.height);
          b.save();b.beginPath();b.rect(panel.x,panel.y,panel.width,panel.height);b.clip();
          b.drawImage(img,panel.x+(panel.width-img.width*scale)/2,panel.y+(panel.height-img.height*scale)/2,img.width*scale,img.height*scale);
          b.restore();refresh();
        };img.src=s.image;
      }
    }
    textures.set(w,out);return out;
  }
  function hit(p:Pose){
    const ray=cast(p,Math.cos(p.yaw),Math.sin(p.yaw));
    if(!ray?.wall.surface)return null;
    const focal=canvas.width/(2*FOV);
    const wallV=.5-p.pitch*canvas.height*ray.distance/(2*HALF_HEIGHT*focal);
    const u=(ray.u*SIZE-panel.x)/panel.width, v=(wallV*SIZE-panel.y)/panel.height;
    if(u<0||u>1||v<0||v>1)return null;
    return {surface:ray.wall.surface,u,v};
  }
  function draw(p:Pose,laser:boolean,flash:number){
    const W=canvas.width,H=canvas.height,horizon=H*(.5+p.pitch),focal=W/(2*FOV);
    const current=areaAt(p.x,p.z);
    const bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,"#171822");bg.addColorStop(Math.max(.05,Math.min(.95,horizon/H)),"#46404d");bg.addColorStop(1,"#191923");
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const fx=Math.cos(p.yaw),fz=Math.sin(p.yaw);
    // Perspective-correct wall columns. The crosshair uses the same ray and vertical projection.
    for(let x=0;x<W;x+=2){
      const side=((x+1)/W*2-1)*FOV;
      const ray=cast(p,fx-fz*side,fz+fx*side);
      if(!ray)continue;
      const half=HALF_HEIGHT*focal/ray.distance,top=horizon-half;
      const tx=Math.min(SIZE-1,Math.floor(ray.u*SIZE));
      ctx.drawImage(texture(ray.wall),tx,0,1,SIZE,x,top,2,half*2);
      ctx.fillStyle="rgba(9,8,17,"+Math.min(.54,ray.distance*.023)+")";ctx.fillRect(x,top,2,half*2);
      ctx.fillStyle=ray.wall.color;ctx.fillRect(x,top+half*2,2,Math.max(1,half*.014));
    }
    // Floor joints recede towards the horizon and make sideways movement legible.
    ctx.strokeStyle="#d4c8ed20";ctx.lineWidth=1;ctx.beginPath();
    for(let y=Math.max(0,Math.ceil(horizon+3));y<H;y+=3){
      const dist=HALF_HEIGHT*focal/(y-horizon);
      if(dist>23)continue;
      for(const axis of [0,1]){
        const base=axis?p.z+fz*dist:p.x+fx*dist;
        const span=(axis?fx:-fz)*FOV*dist;
        if(Math.abs(span)<.02)continue;
        for(let tile=Math.ceil((base-Math.abs(span))/2)*2;tile<=base+Math.abs(span);tile+=2){
          const side=(tile-base)/span,wx=p.x+(fx-fz*side*FOV)*dist,wz=p.z+(fz+fx*side*FOV)*dist;
          if(areaAt(wx,wz)!==current)continue;
          const x=(side+1)*W/2;ctx.moveTo(x,y);ctx.lineTo(x,y+1);
        }
      }
    }
    ctx.stroke();
    const tipX=W*.60,tipY=H*.70+flash*4;
    ctx.save();ctx.translate(tipX,tipY);ctx.rotate(Math.atan2(H*.36,W*.22));
    const unit=Math.min(W/680,H/460);
    ctx.scale(unit,unit);
    const metal=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    const charge=laser?"#ff995b":"#c7ee83";
    metal(0,-11,110,22,"#1d1928");metal(4,-8,96,10,"#a098af");metal(4,2,96,5,"#5a526d");
    for(let i=12;i<75;i+=18){metal(i,-12,7,24,"#383041");metal(i+1,-10,3,7,charge);}
    metal(62,-15,32,8,"#453c50");metal(72,-21,16,6,"#d4c8db");
    metal(85,-19,130,38,"#241e30");metal(89,-16,124,11,"#aaa0b9");
    metal(89,-5,124,20,"#61566e");metal(106,-2,40,8,"#302a38");
    for(let i=110;i<143;i+=8)metal(i,0,5,4,charge);
    metal(152,6,95,34,"#332b3e");metal(165,6,85,11,"#88748e");
    ctx.restore();
    if(flash>0){ctx.strokeStyle=laser?"#ffc482":"#daffad";ctx.lineWidth=laser?4:2;ctx.globalAlpha=flash;
      ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.lineTo(W/2,H/2);ctx.stroke();ctx.globalAlpha=1;}
    ctx.lineCap="butt";ctx.strokeStyle="#fcf5e1";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(W/2,H/2,5,0,Math.PI*2);ctx.stroke();
    const k=Math.min(W/260,H/180,2.7),mx=14,mz=14;
    ctx.fillStyle="#15131dda";ctx.fillRect(mx-5,mz-5,30*k+10,22*k+10);
    for(const a of areas){ctx.fillStyle=a===current?a.color+"99":"#554d60";ctx.fillRect(mx+a.x*k+1,mz+a.z*k+1,a.w*k-2,a.d*k-2);}
    ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(mx+p.x*k,mz+p.z*k,2.5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#fff";ctx.beginPath();ctx.moveTo(mx+p.x*k,mz+p.z*k);ctx.lineTo(mx+(p.x+fx*1.8)*k,mz+(p.z+fz*1.8)*k);ctx.stroke();
  }
  return {draw,hit,refresh:(id:string)=>repaint.get(id)?.(),dispose:()=>{disposed=true;textures.clear();repaint.clear();}};
}
