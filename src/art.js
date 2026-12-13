import * as T from 'three'
import {random} from './prng.js'
import {TILE_KINDS,TILE_N} from './bakes.js'
const tileKinds=TILE_KINDS,N=TILE_N

export function canvas(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  // GPU-backed: nothing reads these back on the CPU any more (tiles are baked as typed arrays).
  return c.getContext('2d')
}
export function paint(col,tile='flat',size=1,rough=.74,glow=0,lamp=null){
  const rgb=typeof col==='string'?parseInt(col.replace('#',''),16):col
  return {rgb,t:tileKinds.indexOf(tile),size,rough,glow,lamp}
}
export function type(c,str,x,y,px,color,family='Pen',align='center',max){
  c.fillStyle=color;c.font=px+'px '+family+', "Microsoft JhengHei", serif';c.textAlign=align;c.textBaseline='middle'
  if(max)c.fillText(str,x,y,max)
  else c.fillText(str,x,y)
}
export function line(c,x,y,x1,y1,color,w=1){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()
}
export function paper(c,w,h,r,base='#e7dfc3'){
  c.fillStyle=base;c.fillRect(0,0,w,h)
  const alpha=c.globalAlpha
  c.fillStyle='rgb(94,61,31)'
  for(let i=0;i<w*h*.035;i++){
    c.globalAlpha=alpha*r()*.17;c.fillRect(r()*w,r()*h,r.range(.5,2),r.range(.5,2))
  }
  c.globalAlpha=alpha
  for(let i=0;i<9;i++){
    const x=r()*w,y=r()*h,R=r.range(8,w*.36),g=c.createRadialGradient(x,y,0,x,y,R)
    g.addColorStop(0,'#78542b12');g.addColorStop(1,'#735e3700')
    c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)
  }
  c.strokeStyle='#75583355';c.lineWidth=3;c.strokeRect(1,1,w-2,h-2)
}
export function seal(c,text,x,y,r=26,ink='#a5342c'){
  c.save();c.translate(x,y);c.rotate(-.12)
  c.strokeStyle=ink;c.lineWidth=r*.09
  c.strokeRect(-r,-r,r*2,r*2)
  for(let i=0;i<4;i++)type(c,text[i]||'印',(i>1?-1:1)*r*.47,(i%2?1:-1)*r*.46,r*.87,ink,'Ming')
  c.restore()
}

const S=4096
// Bake all material tiles through the engine's BakeHost: one job per layer, spread over the worker pool and
// cached in IndexedDB per build. Resolves with the packed DataArrayTexture payload.
export async function bakeTiles(host){
  const layer=N*N*4,colors=new Uint8Array(tileKinds.length*layer)
  await Promise.all(tileKinds.map((kind,i)=>host.run('tile:'+kind,'tile',{kind,seed:i+3}).then(px=>colors.set(px,i*layer))))
  return colors
}
export class Art{
  constructor(colors=null){
    // Upload once, then drop the CPU copy (16 MB): a lost context re-bakes from the IndexedDB cache.
    const tx=this.tiles=new T.DataArrayTexture(colors||new Uint8Array(4),colors?N:1,colors?N:1,colors?tileKinds.length:1)
    tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.generateMipmaps=true;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=4;tx.needsUpdate=true
    tx.onUpdate=()=>{if(this.releaseTiles&&tx.image.data?.length>4)tx.image.data=null}
    this.ctx=canvas(S,S);this.atlas=new T.CanvasTexture(this.ctx.canvas)
    this.atlas.anisotropy=4
    this.atlas.onUpdate=()=>{this.uploaded=true}
    this._shelves=[];this._y=0;this.cache=new Map()
    this.renderer=null;this.releaseTiles=false
    this.deferred=true;this.queue=[]
  }
  setTiles(colors){
    const img=this.tiles.image
    img.data=colors;img.width=N;img.height=N;img.depth=tileKinds.length
    this.tiles.needsUpdate=true
  }
  // Redraw one label in place. With a live renderer only that rectangle is re-uploaded (and the atlas
  // mipmaps regenerated on the GPU) instead of re-sending the whole 4096² canvas, a 64 MB texture upload.
  patch(m,w,h){
    const gl=this.renderer
    if(!gl||!this.uploaded){this.atlas.needsUpdate=true;return}
    let p=this.patchTex
    if(!p||p.image.width<w||p.image.height<h){
      const c=canvas(Math.max(w,p?.image.width||0),Math.max(h,p?.image.height||0))
      p?.dispose();p=this.patchTex=new T.CanvasTexture(c.canvas);p.generateMipmaps=false;p.minFilter=T.LinearFilter
      this.patchCtx=c
    }
    const c=this.patchCtx,cw=p.image.width,ch=p.image.height
    c.clearRect(0,0,cw,ch);c.drawImage(this.ctx.canvas,m.x,m.y,w,h,0,ch-h,w,h)
    p.needsUpdate=true
    // flipY uploads put canvas row y at GL row (height-1-y): the patch's bottom-left lands at (x, S-y-h).
    gl.copyTextureToTexture(p,this.atlas,null,new T.Vector2(m.x,S-m.y-h))
  }
  label(key,w,h,draw,opts={}){
    if(this.cache.has(key)){
      const m=this.cache.get(key)
      if(this.refresh===key){
        this.refresh=null
        // Still queued from layout: the redraw simply replaces the pending paint.
        if(m.job){m.job.draw=draw;m.job.seed=511;return m}
        this.paintLabel(m.x,m.y,w,h,draw,511)
        this.patch(m,w,h)
      }
      return m
    }
    const hh=Math.ceil((h+6)/32)*32
    let row=this._shelves.filter(s=>s.h>=hh&&s.x+w+8<S&&s.h<=hh*1.4).sort((a,b)=>a.h-b.h)[0]
    if(!row){
      row={x:0,y:this._y,h:hh};this._y+=hh;this._shelves.push(row)
      if(this._y>S)throw Error('Texture atlas exhausted at '+key+' '+this._y)
    }
    const x=row.x+3,y=row.y+3;row.x+=w+6
    const m=paint(0xffffff,'flat',1,opts.rough??.78,opts.glow||0,opts.lamp)
    m.t=opts.cut?-3:-2;m.rect=[(x+.7)/S,1-(y+h-.7)/S,(w-1.4)/S,(h-1.4)/S];m.x=x;m.y=y
    // Layout is immediate (UVs are needed by the geometry); painting is queued and drained in slices.
    const job={m,x,y,w,h,draw,seed:101+this.cache.size*31}
    if(this.deferred){m.job=job;this.queue.push(job)}
    else this.paintLabel(x,y,w,h,draw,job.seed)
    this.cache.set(key,m);this.atlas.needsUpdate=true
    return m
  }
  paintLabel(x,y,w,h,draw,seed){
    const c=this.ctx;c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    draw(c,w,h,random(seed))
    c.restore()
  }
  // Paint queued labels in ~8 ms slices so the 2D canvas work (CJK text, paper grain) never blocks a frame.
  async drain(sliceMs=8){
    const q=this.queue,yieldNow=()=>new Promise(r=>{const ch=new MessageChannel();ch.port1.onmessage=()=>r();ch.port2.postMessage(0)})
    let t0=performance.now()
    while(q.length){
      const j=q.shift()
      j.m.job=null
      this.paintLabel(j.x,j.y,j.w,j.h,j.draw,j.seed)
      if(performance.now()-t0>sliceMs){await yieldNow();t0=performance.now()}
    }
    this.deferred=false
    this.atlas.needsUpdate=true
  }
  sign(text,bg='#103c35',fg='#e5e1c6',w=384,h=96,font='Ming',glow=0,frame=true){
    return this.label([text,bg,fg,w,h,font,glow,frame].join('|'),w,h,(c,w,h,r)=>{
      paper(c,w,h,r,bg)
      c.lineWidth=2;c.strokeStyle=fg+'9c'
      if(frame)c.strokeRect(5,5,w-10,h-10)
      const n=[...text].length
      const px=Math.min(h*.67,(w-24)/n)
      if(n<=7&&/[\u4e00-\u9fa5]/.test(text)){
        for(let i=0;i<n;i++)type(c,text[i],w*.065+w*.87*(i+.5)/n,h*.49,px,fg,font)
      }else type(c,text,w*.5,h*.49,px,fg,font,'center',w-21)
    },{glow})
  }
  vertical(text,bg='#a13320',fg='#171815',w=96,h=640){
    return this.label(text+bg,w,h,(c,w,h,r)=>{
      paper(c,w,h,r,bg)
      c.lineWidth=2;c.strokeStyle='#e2c4799f';c.strokeRect(5,5,w-10,h-10)
      Array.from(text).forEach((a,i)=>type(c,a,w/2,h*.035+(i+.5)*h*.93/text.length,Math.min(w*.8,h*.86/text.length),fg))
    })
  }
}

