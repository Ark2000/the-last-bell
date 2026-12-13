import * as T from 'three/webgpu'
import {
  Fn,
  attribute,
  instancedBufferAttribute,
  uv,
  positionLocal,
  cameraPosition,
  cameraViewMatrix,
  vec3,
  vec4,
  float,
  abs,
  max,
  mod,
  sin,
  cos,
  length,
  smoothstep,
  mix,
  step,
} from 'three/tsl'
import {busStop} from './farewell.js'
import {paint,type,line,canvas} from './art.js'
import {random,clamp} from './space.js'
import {V} from './geometry.js'
import {M,cold,moon,warm,frame,half,pi,pipe,fluorescent,documentAt,plaque,paSpeaker,stain} from './fixtures.js'
const road=paint(0x58615c,'asphalt',3.76,.47)
const court=paint(0x556e65,'asphalt',2.88,.43)
const key=paint(0x855446,'pavement',2.88,.39)
const chalk=paint(0xccc7ac,'paint',1.66,.27)
const wall=paint(0x696c5f,'mold',3.22,.71)
const pale=paint(0x99a397,'mold',2.95,.68)
const bark=paint(0x473e33,'bark',.82,.93)
const fence=paint(0x424942,'metal',.76,.54)
const cable=paint(0x161813)
const orange=paint(0xd45c27,'metal',.61)
const windowGlass=paint(0x1a3337,'glass',1.19,.27,.15)
const amberGlass=paint(0xffbc63,'glass',1.62,.37,.64)
const poolGlass=paint(0x87ccb2,'glass',.84,.33,.91)
const moss=paint(0x434c33,'mold',1.63)
const concrete=paint(0xb0a991,'pavement',3,.36)
function hoop(w,b,s){
  const x=15.85*s
  b.at(x,0,18,0,()=>{
    b.cyl(0,.081,0,.304,.162,M.iron)
    b.cyl(0,1.469,0,.114,2.93,M.teal,12)
    b.rod([0,2.856,0],[-s*.671,3.409,0],.109,M.teal)
    b.rod([-.624*s,3.421,0],[-s*2.479,3.421,0],.094,M.teal)
    for(let v of [-1,1])b.rod([0,2.283,0],[-2.453*s,3.148,.576*v],.029,M.steel)
    b.box(-2.53*s,3.402,0,.084,1.161,1.802,M.white)
    const rx=-2.576*s
    frame(b,rx,3.402,0,1.746,1.121,.013,.052,M.border,half)
    frame(b,rx-.006*s,3.266,0,.608,.462,.021,.042,M.red,half)
    b.box(-2.655*s,3.026,0,.168,.057,.196,orange)
    b.ring(-2.952*s,3.05,0,.23,.017,orange,24)
    for(let i=0;i<12;i++){
      const a=i*pi/6
      for(let v of [-1,1]){
        const b0=a+v*.72
        b.rod([-2.952*s+Math.sin(a)*.226,3.038,Math.cos(a)*.226],[-2.952*s+Math.sin(b0)*.132,2.637,Math.cos(b0)*.132],.0038,M.cream,4)
      }
    }
  })
  w.space.block(x,1.364,18,.352,2.728,.352)
}
function paintedArc(b,x,z,r,a0=0,arc=pi*2,segments=60,dy=.016){
  const dt=arc/segments
  for(let i=0;i<segments;i++){
    const a=a0+(i+.5)*dt
    b.flat(x+Math.cos(a)*r,dy,z+Math.sin(a)*r,.058,r*dt*1.082,chalk,-a)
  }
}
function playingField(w,b){
  b.box(0,-.156,19.01,72,.304,31.06,road)
  b.box(0,-.081,18,29.66,.162,16.68,court)
  b.flat(0,.011,18,.046,15.058,chalk)
  paintedArc(b,0,18,1.8)
  for(let s of [-1,1]){
    b.flat(s*11.096,.008,18,5.76,4.89,key)
    b.flat(0,.009,18+s*7.5,28.04,.057,chalk)
    b.flat(14*s,.013,18,.055,15.05,chalk)
    b.flat(8.2*s,.012,18,.049,4.951,chalk)
    for(let v of [-1,1]){
      b.flat(11.1*s,.012,18+v*2.45,5.8,.053,chalk)
      b.flat(12.485*s,.011,18+v*6.58,3.02,.056,chalk)
      for(let j=0;j<4;j++)b.flat(s*(9.97+j*.766),.016,18+v*2.55,.046,.184,chalk)
    }
    paintedArc(b,s*8.2,18,1.8)
    paintedArc(b,s*12.426,18,6.797,s>0?pi-.42*pi:-.42*pi,.84*pi,41)
    hoop(w,b,s)
    // A covered storm drain along the classroom gallery.
    for(let i=0;i<60;i++){
      const x=s*(.297+i*.59)
      b.box(x,.004,3.79,.565,.021,.293,M.iron)
      for(let j=0;j<5;j++)b.box(x+(j-2)*.108,.017,3.79,.038,.008,.219,M.black)
    }
  }
  for(let j=0;j<38;j++){
    const x=w.r.range(-28,28),z=w.r.range(5,28)
    b.flat(x,.023,z,w.r.range(.025,.082),w.r.range(.073,.162),w.r.pick([M.old,M.border,moss]),w.r()*6)
  }
  const ball=paint(0x99613c,'rubber',.4,.83)
  b.ball(10.74,.143,22.44,.133,.133,.133,ball,16,12)
  b.ring(10.74,.143,22.44,.132,.005,M.black,24,.6)
  b.ring(10.74,.143,22.44,.132,.005,M.black,24,.65,half)
}
function dais(w){
  const b=w.batch('stage'),a=w.art
  w.renderer.zone('stage',[.046,.061,.067])
  b.box(0,.138,31.961,15.87,.435,5.07,M.concrete)
  b.box(0,.344,31.951,15.87,.032,5.012,M.gal)
  for(let i=0;i<3;i++){
    b.box(0,.057+i*.117,28.23+i*.492,15.864,.115,.493,M.concrete)
    b.box(0,.119+i*.117,28.052+i*.492,15.874,.012,.041,M.steel)
  }
  for(let s of [-1,1]){
    w.space.block(s*7.944,.153,31.931,.135,.606,4.966)
    b.box(s*6.779,2.342,31.217,.569,4.047,.629,pale)
    b.box(s*6.779,.944,31.217,.646,1.244,.694,M.teal)
    w.space.block(s*6.779,2.332,31.217,.647,4.049,.698)
    b.box(s*6.781,3.75,30.891,.95,.996,.281,M.dark)
    b.box(s*6.781,3.75,30.704,.89,.94,.128,M.black)
    for(let i=0;i<12;i++)b.box(s*6.781,3.347+i*.071,30.622,.872,.028,.046,M.iron)
    w.space.block(s*7.827,1.61,33.947,.244,3.26,.452)
    b.box(s*7.824,2.346,33.947,.319,4.674,.455,M.concrete)
  }
  b.box(0,4.581,31.764,16.77,.391,5.331,wall)
  b.box(0,4.394,29.214,16.921,.38,.324,M.teal)
  b.box(0,4.12,29.28,16.759,.32,.273,pale)
  b.box(0,2.226,34.124,15.6,4.091,.282,pale)
  b.box(0,1.056,33.97,15.61,1.407,.075,M.teal)
  plaque(b,0,3.055,33.901,pi,7.44,1.052,a.sign('縣立霧川高級中學','#21423a','#e6d6b1',672,103,'Ming',.165),M.old)
  for(let s of [-1,1])plaque(b,s*5.089,2.291,33.847,pi,.446,3.116,a.vertical(s===1?'敦品勵學懷抱理想':'服務人群造福鄉里','#81312a','#e6c895'))
  const lamp=fluorescent(w,b,'stage',1.47,3.946,31.451,0,6.79,{unstable:true})
  w.renderer.link('court',lamp,.87)
  const lx=1.436
  b.box(lx,.91,30.759,1.405,1.07,.587,M.old)
  b.box(lx,1.456,30.759,1.673,.084,.827,M.wood)
  b.box(lx,.505,30.759,1.563,.259,.719,M.trim)
  b.box(lx,.993,30.452,.988,.562,.04,M.walnut)
  w.space.block(lx,.942,30.75,1.63,1.175,.795)
  b.cyl(lx-.506,1.545,30.752,.117,.092,M.dark)
  b.rod([lx-.506,1.562,30.752],[lx-.506,1.916,30.744],.014,M.steel)
  b.rod([lx-.506,1.916,30.744],[lx-.392,2.018,30.835],.013,M.steel)
  b.rod([lx-.392,2.018,30.835],[lx-.285,2.074,30.954],.038,M.black,10,.048)
  documentAt(w,b,'list',lx+.058,1.498,30.66,pi-.08)
  w.space.block(0,2.126,34.122,15.78,4.261,.29)
  // Flagstaff, halyard and a frayed rope swinging below the eyelet.
  b.box(-2.814,.166,27.825,1.292,.33,1.111,M.concrete)
  b.box(-2.814,.474,27.825,.926,.287,.844,pale)
  b.cyl(-2.814,5.88,27.825,.096,10.57,M.aluminum,14,.055)
  b.ball(-2.814,11.203,27.825,.104,.122,.105,M.brass)
  b.rod([-2.865,11.1,27.825],[-3.166,11.1,27.825],.017,M.steel)
  b.cable([[-3.153,11.079,27.826],[-3.204,8.26,27.864],[-3.093,3.15,27.917],[-2.91,1.688,27.827],[-2.93,1.237,27.842]],.012,M.cream)
  w.space.block(-2.814,.57,27.825,1.292,1.17,1.111)
  b.finish()
}
function facade(w,b,x,y,z,ry,floors,lit=1){
  b.at(x,y,z,ry,()=>{
    b.box(0,floors*1.943,-2,11.999,floors*3.892,3.9,wall)
    for(let f=0;f<floors;f++){
      const yy=f*3.86
      b.box(0,yy+3.72,.514,12.014,.4,1.665,M.concrete)
      b.box(0,yy+3.662,1.352,12.019,.407,.142,M.border)
      b.box(0,yy+.482,1.008,12,.95,.229,M.teal)
      b.box(0,yy+.986,1.008,12,.099,.327,M.concrete)
      for(const u of [-4.5,-1.5,1.5,4.5]){
        const g=w.r()<.18*lit?w.r.pick([amberGlass,poolGlass]):windowGlass
        b.box(u,yy+2.175,.028,2.618,1.996,.093,g)
        frame(b,u,yy+2.171,.083,2.668,2.051,.095,.073,M.iron)
        for(let i=-1;i<=1;i++)b.box(u+i*.642,yy+2.17,.14,.045,2.024,.082,M.dark)
        b.box(u,yy+2.703,.136,2.672,.061,.073,M.iron)
        if(w.r()<.24){
          b.box(u,yy+1.474,.514,.932,.562,.698,M.cream)
          b.box(u,yy+1.474,.87,.8,.449,.041,M.iron)
          for(let j=0;j<6;j++)b.box(u,yy+1.294+j*.072,.903,.791,.031,.051,M.cream)
        }
      }
      for(let u of [-5.82,0,5.82])b.box(u,yy+1.854,.998,.404,3.762,.626,pale)
      b.box(4.961,yy+2.426,1.023,.08,.172,.12,M.redLight)
    }
  })
}
function lantern(w,b,x,z,rot=0,orange=true){
  const l=w.renderer.lamp('court',x+1.126*Math.cos(rot),5.682,z-1.126*Math.sin(rot),orange?warm:moon,orange?16.9:21.3,{shadow:true,kind:'lamp'})
  b.at(x,0,z,rot,()=>{
    b.cyl(0,.391,0,.152,.796,M.iron)
    b.cyl(0,2.775,0,.081,5.55,M.steel,11,.049)
    b.rod([0,5.537,0],[.438,5.827,0],.046,M.steel)
    b.rod([.438,5.827,0],[1.197,5.827,0],.046,M.steel)
    b.box(1.147,5.816,0,.676,.14,.37,M.dark)
    b.box(1.147,5.724,0,.592,.078,.332,paint(orange?0xffc571:0xbcf6ff,'glass',1,.36,4.5,l))
  })
  w.renderer.halo(l.pos.x,l.pos.y,l.pos.z,4.526,3.651,orange?0xffb355:0x81d6ff,.66,l)
  w.space.block(x,2.795,z,.241,5.59,.241)
}
function foliage(art){
  return art.label('camphor',512,512,(c,w,h,r)=>{
    for(let i=0;i<275;i++){
      let angle=r()*6.283,radius=Math.sqrt(r())*212
      const x=256+radius*Math.cos(angle),y=256+radius*Math.sin(angle)
      c.fillStyle=r.pick(['#193128','#273e30','#3c5839','#1b2b21','#27442f','#294331'])
      for(let j=0;j<19;j++){
        c.beginPath()
        c.ellipse(x+r.range(-23,23),y+r.range(-26,26),r.range(2,8),r.range(6,21),r.range(-1.27,1.27),0,pi*2)
        c.fill()
      }
    }
  },{cut:true})
}
function tree(b,x,y,z,h,r,leaves){
  const dx=r.range(-.8,.8)
  b.rod([x,y,z],[x+dx,y+h*.56,z],h*.048,bark,8,h*.021)
  for(let i=0;i<7;i++){
    let a=i*2.35,d=h*r.range(.128,.366),v=r.range(.61,.91)
    const xx=x+dx+d*Math.cos(a),zz=z+d*Math.sin(a),yy=y+h*v
    b.rod([x+dx*.76,y+h*.407,z],[xx,yy,zz],h*.02,bark,7,h*.005)
    for(let j=0;j<3;j++)b.face(xx,yy,zz,h*.531,h*.426,leaves,a+j*2.1,r.range(-.55,.58),r.range(-.61,.48))
  }
}
function mountain(w,b){
  const r=random(4229),N=187
  for(let band=0;band<3;band++){
    const rad=63+band*11,base=band*5.21
    let prev
    const m=paint([0x0c181a,0x183438,0x1e353a][band],'flat',1,1,.036+band*.051)
    for(let i=0;i<=N;i++){
      const a=i/N*2*pi
      const h=base+9+2.71*Math.sin(8*a+band*2)+5.233*Math.cos(5*a+band*.92)+r.range(-1.4,1.1)
      const p=[rad*Math.cos(a),h,rad*Math.sin(a)+8]
      if(prev)b.polygon([[prev[0],-2,prev[2]],[p[0],-2,p[2]],p,prev],m)
      prev=p
    }
  }
}
function perimeter(w,b){
  const r=w.r,a=w.art,leaves=foliage(a)
  for(let s of [-1,1]){
    b.box(35.8*s,1.191,19.166,.374,2.42,31.893,wall)
    b.box(35.8*s,2.477,19.166,.574,.185,31.893,M.border)
    w.space.block(35.8*s,1.243,19.071,.444,2.512,32.35)
    for(let j=0;j<8;j++)b.box(s*35.617,1.304,4.1+j*4.23,.539,2.644,.557,pale)
    for(let j=0;j<5;j++){
      const x=s*(26+r.range(.2,4)),z=6.997+j*5.761
      b.cyl(x,.258,z,1.171,.518,wall,14)
      b.cyl(x,.518,z,1.068,.029,moss,14)
      tree(b,x,.5,z,r.range(5.642,9.98),r,leaves)
      w.space.block(x,.318,z,2.251,.638,2.281)
    }
    for(let i=0;i<3;i++)facade(w,b,43*s,0,5.521+i*12,-s*half,3,i===1?1.4:.17)
    for(let i=0;i<2;i++)facade(w,b,s*(14.45+i*12),0,38.28,pi,3,i===0?.62:.95)
    b.box(s*21.87,1.48,34.513,27.98,2.975,.297,wall)
    b.box(s*21.87,3.056,34.513,27.98,.174,.44,M.concrete)
    for(let j=0;j<7;j++){
      b.box(s*(9.578+j*4.123),1.579,34.439,.427,3.159,.519,pale)
    }
    b.box(s*21.899,1.728,34.31,28,.071,.161,M.steel)
  }
  w.space.block(0,1.655,34.491,72,3.31,.298)
  b.box(0,-.291,-31.033,116,.501,44.149,road)
  b.box(0,1.227,-21.672,102,2.47,.239,wall)
  b.box(0,2.447,-21.657,102,.184,.421,M.teal)
  for(let i=-10;i<11;i++){
    b.box(i*4,1.287,-21.654,.384,2.603,.54,pale)
    if(i%2)tree(b,i*4,.002,-22.89,r.range(7.21,15.39),r,leaves)
    if(i%3===0&&i!==0)tree(b,i*3.7,0,-16.92,r.range(6.8,10.8),r,leaves)
  }
  for(let i=-3;i<4;i++){
    const tx=i*12+4.41,tz=-17.5
    b.cyl(tx,4.798,tz,.164,9.644,M.concrete,11,.097)
    for(let j=0;j<3;j++)b.box(tx,7.356+j*.851,tz,.132,.126,2.03,M.old)
    for(let j=0;j<4;j++){
      const t=tz+(j%2?1:-1)*.714,y=7.41+Math.floor(j/2)*1.697
      b.cable([[tx-12,y,t],[tx-9,y-.54,t],[tx-6,y-.71,t],[tx-3,y-.49,t],[tx,y,t]],.018,cable)
    }
    b.rod([tx,5.53,tz],[tx,5.85,tz+1.276],.042,M.steel)
    b.box(tx,5.843,tz+1.436,.263,.132,.562,M.dark)
    b.box(tx,5.741,tz+1.436,.224,.075,.514,paint(0xffb35a,'flat',1,.22,4.7))
    w.renderer.halo(tx,5.673,tz+1.438,3.371,2.697,0xff964d,.85)
  }
  for(let i=0;i<6;i++)facade(w,b,i*12-30,-.028,-35.114,0,r.int(2,5),.66)
  // The two sides of the covered walkway below the eaves.
  for(let s of [-1,1])for(let i=0;i<3;i++){
    const x=20.21*s,z=10.363+i*8
    b.box(x,.469,z,.624,.093,2.424,M.old)
    b.box(x+s*.271,.821,z,.055,.506,2.409,M.wood,0,0,-s*.064)
    for(let t of [-1,1]){
      b.box(x,.244,z+t*.843,.484,.488,.191,M.concrete)
      b.box(x+s*.259,.665,z+t*.848,.043,.657,.056,M.iron)
    }
    w.space.block(x,.508,z,.636,1.016,2.398)
  }
}
export function grounds(w){
  w.renderer.zone('court',[.063,.107,.145])
  const b=w.batch('court')
  playingField(w,b)
  dais(w)
  lantern(w,b,-19.78,7.374,.09,true)
  lantern(w,b,19.134,27.819,pi,false)
  lantern(w,b,18.228,8.37,pi,true)
  lantern(w,b,-19.539,28.089,0,false)
  w.renderer.lamp('court',0,8.18,18.641,moon,9.42,{kind:'sky'})
  w.renderer.lamp('court',2.441,5.021,-15.26,warm,14.83,{kind:'street'})
  perimeter(w,b)
  busStop(w,b)
  mountain(w,b)
  b.finish({static:true})
  weather(w)
}
function weather(w){
  const r=random(2412),rain=7200,count=rain+98
  const drops=new Float32Array(count*6),speeds=new Float32Array(count*2),tails=new Float32Array(count*2)
  for(let i=0;i<rain;i++){
    const x=r.range(-37.52,37.52),y=r.range(0,22),z=i<5050?r.range(3.56,35.887):r.range(-24.561,-9.126)
    drops.set([x,y,z,x,y,z],i*6)
    tails[i*2+1]=r.range(.129,.436)
    speeds[i*2]=speeds[i*2+1]=r.range(8,14)
  }
  // Small, intermittent leaks at beam joints. Each drop accelerates away
  // from the eave, then breaks up at the edge of the covered walkway.
  for(let i=rain;i<count;i++){
    const x=r.int(-6,5)*6+3+r.pick([-1,1])*r.range(.32,.82)
    const y=i%2?4:0,z=r.range(2.68,3.001)
    drops.set([x,y,z,x,y,z],i*6)
    tails[i*2+1]=r.range(.077,.21)
    speeds[i*2]=speeds[i*2+1]=-r.range(1.276,5.88)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(drops, 3))
  g.setAttribute('speed', new T.BufferAttribute(speeds, 1))
  g.setAttribute('tail', new T.BufferAttribute(tails, 1))

  const aSpeed = attribute('speed', 'float')
  const aTail = attribute('tail', 'float')
  const uTime = w.renderer.common.time
  const uStorm = w.renderer.common.lightning

  const rainPos = Fn(() => {
    const p0 = positionLocal
    const fallY = mod(p0.y.sub(aSpeed.mul(uTime)), 22.0).add(aTail)
    const fallPos = vec3(p0.x.sub(fallY.mul(0.079)), fallY, p0.z)
    const dripA = mod(uTime.add(abs(p0.x).mul(7.3)), max(float(0.001), aSpeed.negate()))
    const dripY = p0.y.add(max(float(0.0), float(1.0).sub(dripA.mul(dripA).mul(1.424))).mul(3.535)).add(aTail.mul(dripA.mul(1.2).min(1.0)))
    const dripPos = vec3(p0.x, dripY, p0.z)
    return mix(dripPos, fallPos, step(0.0, aSpeed))
  })

  const rainMat = new T.LineBasicNodeMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    fog: false,
  })
  rainMat.positionNode = rainPos()
  rainMat.colorNode = Fn(() => {
    const p = rainPos()
    const isFall = step(0.0, aSpeed)
    const fallAlpha = smoothstep(8.0, 14.0, aSpeed).mul(0.75).add(0.25)
    const dripA = mod(uTime.add(abs(positionLocal.x).mul(7.3)), max(float(0.001), aSpeed.negate()))
    const dripAlpha = float(1.0).sub(smoothstep(0.804, 0.844, dripA)).mul(1.37)
    const baseA = mix(dripAlpha, fallAlpha, isFall)
    const vz = cameraViewMatrix.mul(vec4(p, 1.0)).z.negate()
    const f = baseA.mul(float(1.0).sub(smoothstep(1.0, 28.0, vz))).mul(smoothstep(0.13, 0.56, vz)).toVar()
    const shelter1 = abs(p.x).lessThan(8.5).and(p.z.greaterThan(29.3)).and(p.y.lessThan(4.51))
    const shelter2 = abs(p.x.sub(0.17)).lessThan(1.57).and(abs(p.z.add(17.35)).lessThan(0.84)).and(p.y.lessThan(2.454))
    const mask = mix(float(1.0), float(0.0), shelter1.or(shelter2).toFloat())
    return vec4(0.53, 0.77, 0.85, f.mul(mask).mul(uStorm.mul(0.31).add(0.219)))
  })()
  const lines = new T.LineSegments(g, rainMat)
  lines.frustumCulled = false
  w.scene.add(lines)

  // Floating school dust motes (WebGPU-native billboarded InstancedMesh, zero 1px point bug!)
  const dustCount = 510
  const particles = new Float32Array(dustCount * 3)
  for (let i = 0; i < particles.length; i++) particles[i] = r.range(-4, 4)
  const dustBaseAttr = new T.InstancedBufferAttribute(particles, 3)
  const dustBase = instancedBufferAttribute(dustBaseAttr)
  const uFlash = w.renderer.common.flashlight

  const dustPos = Fn(() => {
    const p0 = dustBase.add(vec3(sin(uTime.mul(0.23).add(dustBase.y)).mul(0.15), uTime.mul(-0.055), cos(uTime.mul(0.38).add(dustBase.z)).mul(0.11)))
    const rel = mod(p0.sub(cameraPosition).add(4.0), 8.0).sub(4.0)
    return rel.add(cameraPosition)
  })
  const dustM = new T.SpriteNodeMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    fog: false,
  })
  dustM.positionNode = dustPos()
  dustM.scaleNode = float(0.012)
  dustM.colorNode = Fn(() => {
    const p = dustPos()
    const vz = cameraViewMatrix.mul(vec4(p, 1.0)).z.negate()
    const a = float(1.0).sub(smoothstep(0.87, 3.8, vz)).mul(smoothstep(0.1, 0.78, vz))
    const disc = float(1.0).sub(smoothstep(0.05, 0.5, length(uv().sub(0.5))))
    return vec4(0.84, 0.86, 0.73, a.mul(uFlash.mul(0.29).add(0.11)).mul(disc))
  })()
  const dust = new T.InstancedMesh(new T.PlaneGeometry(1, 1), dustM, dustCount)
  dust.count = dustCount
  dust.frustumCulled = false
  const idM = new T.Matrix4()
  for (let i = 0; i < dustCount; i++) dust.setMatrixAt(i, idM)
  dust.instanceMatrix.needsUpdate = true
  w.scene.add(dust)
}

