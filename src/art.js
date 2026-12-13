import * as T from 'three'
import {random,clamp,mix} from './space.js'

export function canvas(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}
const noiseTables=new Map()
function field(n,seed){
  const k=n*1000+seed
  if(noiseTables.has(k))return noiseTables.get(k)
  const f=random(k),points=Float32Array.from({length:n*n},()=>f()-.5)
  const sample=(x,y)=>{
    x*=n;y*=n
    const a=(x|0)%n,b=(y|0)%n,c=(a+1)%n,d=(b+1)%n
    let u=x-(x|0),v=y-(y|0)
    u*=u*(3-2*u);v*=v*(3-2*v)
    return mix(mix(points[a+n*b],points[c+n*b],u),mix(points[a+n*d],points[c+n*d],u),v)
  }
  noiseTables.set(k,sample);return sample
}
const tileKinds=['plaster','paint','stone','wood','metal','ceramic','pavement','asphalt','slats','cloth','mold','rubber','glass','cork','wire','bark']
const N=512
function tile(k,seed){
  const ctx=canvas(N,N),r=random(343+seed)
  const A=field(3,seed),B=field(7,seed),C=field(19,seed),D=field(47,seed),E=field(128,seed)
  const img=ctx.getImageData(0,0,N,N),data=img.data
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i/N,y=j/N
    const a=A(x,y),b=B(x,y),c=C(x,y),d=D(x,y),e=E(x,y),f=r()-.5
    const g=.42*a+.27*b+.18*c+.09*d+.04*e
    let m=220+g*62+f*18,red=0,blue=0
    if(k==='plaster'||k==='paint'||k==='mold'){
      const flake=clamp((g+d*.08-.198)*18)
      const chalk=k==='paint'?.7:1
      m=221+g*70+f*27*chalk+e*19+d*13+(b+c)*8
      m-=clamp((-g-.073)*10)*31*chalk
      m-=flake*(47+f*95)
      if(k==='mold')m=218+g*115+f*39+e*20-clamp((-g-.045)*8)*70
      red=flake*10;blue=-flake*21+g*10
    }else if(k==='stone'){
      m=205+g*38+f*34+e*14
      if(i%256<2||j%256<2)m*=.5
    }else if(k==='wood'||k==='slats'){
      const v=y+a*.042+b*.018+c*.006
      const band=Math.sin(6.283*(v*56+1.3*a))*.5+.5
      const dark=Math.pow(band,6)
      m=226+g*55+c*15-dark*31+f*22+field(86,seed)(x*.08,(v+1)%1)*47
      if(k==='slats'){
        if(j%86<3)m*=.26
        else if(j%86<5)m+=25
        else m+=Math.sin((j/86|0)*32)*15
      }
      blue=-dark*11
    }else if(k==='metal'||k==='rubber'){
      const rust=clamp((-g+f*.12-.2)*26)
      m=226+g*49+f*20+d*10-rust*71
      red=rust*(k==='metal'?44:6);blue=-rust*20
    }else if(k==='ceramic'){
      m=226+g*21+f*9+Math.sin((i/64|0)*21+(j/64|0)*42)*9
      const gap=Math.min(i%64,j%64)
      if(gap<3)m=102+f*43+g*75
      if(gap===3)m+=23
      if(i%64===63||j%64===63)m-=19
    }else if(k==='pavement'||k==='asphalt'){
      m=202+g*100+e*31+d*21+f*43+(r()>.975?-65:0)
      if(k==='pavement'&&(i%256<2||j%256<2))m*=.4
    }else if(k==='cloth'){
      m=222+(i%3+j%3-2)*9+f*22+g*32
    }else if(k==='glass'){
      m=217+g*47+f*14+b*11+(i%10<3?8:0)
    }else if(k==='cork'){
      m=220+g*52+f*52+e*37+d*16+(r()>.98?-70:0)
    }else if(k==='wire'){
      m=Math.min(i%24,j%24)<3?105+f*65:245
    }else if(k==='bark'){
      m=175+g*70+f*55+e*42+field(60,seed)((x+g*.08+1)%1,y*.12)*87
    }
    const o=(j*N+i)*4
    data[o]=m+red;data[o+1]=m;data[o+2]=m+blue;data[o+3]=255
  }
  ctx.putImageData(img,0,0)
  if(k==='stone'){
    for(let i=0;i<27000;i++){
      const x=r()*N,y=r()*N,s=r.range(.3,2.2)**1.3,c=r.pick(['#222927','#385053','#f7edcd','#fffffa','#c5b399','#505552','#f4f1d4','#32362d'])
      ctx.globalAlpha=r.range(.1,.75)
      ctx.fillStyle=c;ctx.beginPath()
      for(let j=0;j<5;j++)ctx.lineTo(x+s*Math.sin(j*1.256)*r.range(.3,1.1),y+s*Math.cos(j*1.256)*r.range(.5,1.16))
      ctx.fill()
    }
    for(let x=0;x<512;x+=256){ctx.globalAlpha=.49;ctx.fillStyle='#58554b';ctx.fillRect(x,0,1,512);ctx.fillRect(0,x,512,1)}
  }
  if(k==='wood'||k==='metal'||k==='slats'){
    for(let i=0;i<900;i++){
      ctx.fillStyle=r.pick(['#2f2013','#fff9dd','#443c36'])
      ctx.globalAlpha=r.range(.02,.26);ctx.fillRect(r()*512,r()*512,r()**4*110+.6,r.range(.15,1))
    }
  }
  if(k==='plaster'||k==='paint'||k==='mold'||k==='pavement'||k==='glass'){
    const glossy=k==='glass'
    for(let i=0;i<(glossy?4600:580);i++){
      const x=r()*N,y=r()*N,w=r.range(.28,glossy?1.75:3.5)
      ctx.globalAlpha=r.range(.025,glossy?.32:.12)
      ctx.fillStyle=glossy?'#ffffff':'#422e1b'
      ctx.fillRect(x,y,w,w*r.range(1,2.6))
      if(glossy){ctx.fillStyle='#445858';ctx.fillRect(x,y-1,w,1)}
      if(r()<.15){
        const h=r()**2*120
        const grad=ctx.createLinearGradient(x,y,x,y+h)
        grad.addColorStop(0,glossy?'#f5ffff':'#554430')
        grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(x,y,w,h)
      }
    }
  }
  return ctx.getImageData(0,0,N,N).data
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
  for(let i=0;i<w*h*.035;i++){
    c.fillStyle='rgba(94,61,31,'+r()*.17+')';c.fillRect(r()*w,r()*h,r.range(.5,2),r.range(.5,2))
  }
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
export class Art{
  constructor(){
    const colors=new Uint8Array(tileKinds.length*N*N*4)
    for(let i=0;i<tileKinds.length;i++)colors.set(tile(tileKinds[i],i+3),i*N*N*4)
    const tx=this.tiles=new T.DataArrayTexture(colors,N,N,tileKinds.length)
    tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.generateMipmaps=true;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=4;tx.needsUpdate=true
    this.ctx=canvas(S,S);this.atlas=new T.CanvasTexture(this.ctx.canvas)
    this.atlas.anisotropy=4
    this._shelves=[];this._y=0;this.cache=new Map()
  }
  label(key,w,h,draw,opts={}){
    if(this.cache.has(key)){
      const m=this.cache.get(key)
      if(this.refresh===key){
        const c=this.ctx
        c.save();c.translate(m.x,m.y);c.beginPath();c.rect(0,0,w,h);c.clip()
        draw(c,w,h,random(511));c.restore()
        this.atlas.needsUpdate=true;this.refresh=null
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
    const c=this.ctx;c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    draw(c,w,h,random(101+this.cache.size*31))
    c.restore()
    const m=paint(0xffffff,'flat',1,opts.rough??.78,opts.glow||0,opts.lamp)
    m.t=opts.cut?-3:-2;m.rect=[(x+.7)/S,1-(y+h-.7)/S,(w-1.4)/S,(h-1.4)/S];m.x=x;m.y=y
    this.cache.set(key,m);this.atlas.needsUpdate=true
    return m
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

