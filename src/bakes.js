// Procedural bakes: pure functions over typed arrays (no DOM canvas, no three).
// `wfe build` bundles this module into the inert #wfe-bake block; BakeHost runs the jobs in a Blob worker
// pool (results cached in IndexedDB per build) and falls back to stepping the very same generators on the
// main thread in 8 ms slices when workers are unavailable (sandboxed iframes, strict embedders).
import {random,clamp,mix} from './prng.js'

export const TILE_KINDS=['plaster','paint','stone','wood','metal','ceramic','pavement','asphalt','slats','cloth','mold','rubber','glass','cork','wire','bark']
export const TILE_N=512
const N=TILE_N

// Value noise tables, memoised per worker (each tile asks for its own seed).
const noiseTables=new Map()
function field(n,seed){
  const k=n*1000+seed
  const hit=noiseTables.get(k)
  if(hit)return hit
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

const hex=s=>{const v=parseInt(s.slice(1,7),16);return [(v>>16)&255,(v>>8)&255,v&255]}

// --- A tiny source-over rasteriser on an opaque RGBA8 surface (what the 2D canvas used to do). ---
function blend(d,o,c,a){
  if(a<=0)return
  if(a>1)a=1
  d[o]+=(c[0]-d[o])*a
  d[o+1]+=(c[1]-d[o+1])*a
  d[o+2]+=(c[2]-d[o+2])*a
}
// Axis-aligned rectangle with exact fractional edge coverage (canvas fillRect anti-aliasing).
function rect(d,x,y,w,h,c,alpha,fade){
  if(w<=0||h<=0||alpha<=0)return
  const x1=x+w,y1=y+h
  const i0=Math.max(0,Math.floor(x)),i1=Math.min(N-1,Math.ceil(x1)-1)
  const j0=Math.max(0,Math.floor(y)),j1=Math.min(N-1,Math.ceil(y1)-1)
  for(let j=j0;j<=j1;j++){
    const cy=Math.min(j+1,y1)-Math.max(j,y)
    if(cy<=0)continue
    // A vertical linear gradient to transparent: colour constant, alpha falls off (premultiplied lerp).
    const g=fade?1-clamp((j+.5-y)/h):1
    const row=j*N
    for(let i=i0;i<=i1;i++){
      const cx=Math.min(i+1,x1)-Math.max(i,x)
      if(cx>0)blend(d,(row+i)*4,c,alpha*cx*cy*g)
    }
  }
}
// Small filled polygon, 2×2 supersampled (the stone speckles are only a few pixels across).
function poly(d,xs,ys,n,c,alpha){
  let minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9
  for(let k=0;k<n;k++){minX=Math.min(minX,xs[k]);maxX=Math.max(maxX,xs[k]);minY=Math.min(minY,ys[k]);maxY=Math.max(maxY,ys[k])}
  const i0=Math.max(0,Math.floor(minX)),i1=Math.min(N-1,Math.floor(maxX))
  const j0=Math.max(0,Math.floor(minY)),j1=Math.min(N-1,Math.floor(maxY))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    let hits=0
    for(let s=0;s<4;s++){
      const px=i+.25+.5*(s&1),py=j+.25+.5*(s>>1)
      // Non-zero winding, like CanvasRenderingContext2D.fill().
      let wn=0
      for(let k=0,l=n-1;k<n;l=k++){
        const ax=xs[l],ay=ys[l],bx=xs[k],by=ys[k]
        if(ay<=py){if(by>py&&(bx-ax)*(py-ay)-(px-ax)*(by-ay)>0)wn++}
        else if(by<=py&&(bx-ax)*(py-ay)-(px-ax)*(by-ay)<0)wn--
      }
      if(wn!==0)hits++
    }
    if(hits)blend(d,(j*N+i)*4,c,alpha*hits*.25)
  }
}

// One 512×512 material tile (identical recipe and PRNG sequence to the former canvas painter).
export function* tile({kind,seed}){
  const k=kind,r=random(343+seed),data=new Uint8ClampedArray(N*N*4)
  const A=field(3,seed),B=field(7,seed),C=field(19,seed),D=field(47,seed),E=field(128,seed)
  const W86=field(86,seed),B60=field(60,seed)
  for(let j=0;j<N;j++){
    for(let i=0;i<N;i++){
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
        m=226+g*55+c*15-dark*31+f*22+W86(x*.08,(v+1)%1)*47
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
        m=175+g*70+f*55+e*42+B60((x+g*.08+1)%1,y*.12)*87
      }
      const o=(j*N+i)*4
      data[o]=m+red;data[o+1]=m;data[o+2]=m+blue;data[o+3]=255
    }
    if((j&31)===31)yield
  }
  if(k==='stone'){
    const cols=['#222927','#385053','#f7edcd','#fffffa','#c5b399','#505552','#f4f1d4','#32362d'].map(hex)
    const xs=new Float64Array(5),ys=new Float64Array(5)
    for(let i=0;i<27000;i++){
      const x=r()*N,y=r()*N,s=r.range(.3,2.2)**1.3,c=r.pick(cols)
      const alpha=r.range(.1,.75)
      for(let j=0;j<5;j++){
        xs[j]=x+s*Math.sin(j*1.256)*r.range(.3,1.1)
        ys[j]=y+s*Math.cos(j*1.256)*r.range(.5,1.16)
      }
      poly(data,xs,ys,5,c,alpha)
      if((i&2047)===2047)yield
    }
    const grout=hex('#58554b')
    for(let x=0;x<512;x+=256){rect(data,x,0,1,512,grout,.49);rect(data,0,x,512,1,grout,.49)}
  }
  if(k==='wood'||k==='metal'||k==='slats'){
    const cols=['#2f2013','#fff9dd','#443c36'].map(hex)
    for(let i=0;i<900;i++){
      const c=r.pick(cols),alpha=r.range(.02,.26)
      const x=r()*512,y=r()*512,w=r()**4*110+.6,h=r.range(.15,1)
      rect(data,x,y,w,h,c,alpha)
    }
  }
  if(k==='plaster'||k==='paint'||k==='mold'||k==='pavement'||k==='glass'){
    const glossy=k==='glass'
    const spot=hex(glossy?'#ffffff':'#422e1b'),rim=hex('#445858'),drip=hex(glossy?'#f5ffff':'#554430')
    for(let i=0;i<(glossy?4600:580);i++){
      const x=r()*N,y=r()*N,w=r.range(.28,glossy?1.75:3.5)
      const alpha=r.range(.025,glossy?.32:.12)
      rect(data,x,y,w,w*r.range(1,2.6),spot,alpha)
      if(glossy)rect(data,x,y-1,w,1,rim,alpha)
      if(r()<.15){
        const h=r()**2*120
        rect(data,x,y,w,h,drip,alpha,true)
      }
    }
  }
  return new Uint8Array(data.buffer)
}

// Separable box blur pass (zero outside, like a canvas filter on a transparent layer).
function boxPass(src,dst,w,h,rad,horizontal){
  const win=2*rad+1,inv=1/win
  if(horizontal){
    for(let y=0;y<h;y++){
      const row=y*w
      let acc=0
      for(let x=0;x<=Math.min(rad,w-1);x++)acc+=src[row+x]
      for(let x=0;x<w;x++){
        dst[row+x]=acc*inv
        const add=x+rad+1,sub=x-rad
        if(add<w)acc+=src[row+add]
        if(sub>=0)acc-=src[row+sub]
      }
    }
  }else{
    for(let x=0;x<w;x++){
      let acc=0
      for(let y=0;y<=Math.min(rad,h-1);y++)acc+=src[y*w+x]
      for(let y=0;y<h;y++){
        dst[y*w+x]=acc*inv
        const add=y+rad+1,sub=y-rad
        if(add<h)acc+=src[add*w+x]
        if(sub>=0)acc-=src[sub*w+x]
      }
    }
  }
}
// Three box passes ≈ the Gaussian of CSS `blur(σpx)`.
function boxes(sigma){
  const n=3,ideal=Math.sqrt(12*sigma*sigma/n+1)
  let wl=Math.floor(ideal);if(wl%2===0)wl--
  const wu=wl+2,m=Math.round((12*sigma*sigma-n*wl*wl-4*n*wl-3*n)/(-4*wl-4))
  return [0,1,2].map(i=>((i<m?wl:wu)-1)>>1)
}
function* gaussian(src,w,h,sigma){
  let a=Float32Array.from(src),b=new Float32Array(src.length)
  for(const rad of boxes(sigma)){
    boxPass(a,b,w,h,rad,true);yield
    boxPass(b,a,w,h,rad,false);yield
  }
  return a
}

// Contact occlusion under furniture for both floors, packed one above the other (single channel).
// rects: Float32Array of [floorIndex, x, z, w, d, alpha] in world units.
export function* contact({rects,size=2048,span=[74,46],origin=[37,10]}){
  const W=size,H=size>>1,sx=W/span[0],sy=H/span[1]
  const out=new Uint8Array(W*W)
  for(let floor=0;floor<2;floor++){
    const cov=new Float32Array(W*H)
    for(let q=0;q<rects.length;q+=6){
      if(rects[q]!==floor)continue
      const x=(rects[q+1]+origin[0])*sx,y=(rects[q+2]+origin[1])*sy,w=rects[q+3]*sx,h=rects[q+4]*sy,a=rects[q+5]
      const x1=x+w,y1=y+h
      const i0=Math.max(0,Math.floor(x)),i1=Math.min(W-1,Math.ceil(x1)-1)
      const j0=Math.max(0,Math.floor(y)),j1=Math.min(H-1,Math.ceil(y1)-1)
      for(let j=j0;j<=j1;j++){
        const cy=Math.min(j+1,y1)-Math.max(j,y)
        for(let i=i0;i<=i1;i++){
          const s=a*cy*(Math.min(i+1,x1)-Math.max(i,x)),o=j*W+i
          cov[o]+=s*(1-cov[o])
        }
      }
    }
    yield
    const wide=yield* gaussian(cov,W,H,12)
    const near=yield* gaussian(cov,W,H,3)
    const base=floor*W*H
    for(let o=0;o<W*H;o++){
      const v=(1-.71*wide[o])*(1-.64*near[o])*255
      out[base+o]=v<0?0:v>255?255:v+.5
    }
    yield
  }
  return out
}

export default {tile,contact}
