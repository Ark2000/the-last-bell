import {paint,type,line,paper} from './art.js'
import {printed,dial,sheet,water,crack,scenePaper} from './printing.js'
import {random} from './space.js'

export const pi=Math.PI,half=pi/2
export const M={
  chalkWall:paint(0xddd8bb,'plaster',2.45),upper:paint(0xbdbca7,'mold',2.8),ceiling:paint(0xacae9c,'plaster',2.8),
  green:paint(0x699584,'paint',2.15,.58),teal:paint(0x467a6f,'paint',1.7,.53),border:paint(0x285349,'paint',1),
  blue:paint(0x739394,'paint',2),bottom:paint(0x35423d,'stone',1.6,.55),
  floor:paint(0xb0afa0,'stone',1.35,.54),gal:paint(0xa4a79b,'stone',1.48,.47),concrete:paint(0x85877e,'pavement',2.1,.74),
  wood:paint(0xac7240,'wood',.79,.63),oak:paint(0x93623a,'wood',1.1,.66),old:paint(0x775435,'wood',1.3,.74),trim:paint(0x59371f,'wood',.7,.63),
  honey:paint(0xc39156,'wood',.73,.56),walnut:paint(0x58382a,'wood',.82,.55),door:paint(0x5c7361,'wood',1.24,.64),
  aluminum:paint(0x95978b,'metal',.42,.4),steel:paint(0x666e68,'metal',.74,.45),dark:paint(0x303733,'metal',.69,.59),
  brass:paint(0xa48452,'metal',.42,.34),iron:paint(0x424d45,'metal',.33,.44),black:paint(0x141918,'rubber',.38,.75),
  tube:paint(0x74776a,'metal',.23,.41),cream:paint(0xe1dbc1,'metal',.57,.51),white:paint(0xd9dacb,'paint',.78,.55),
  rust:paint(0x995e42,'metal',.57),wire:0x242926,blackboard:0x254d3d,
  glass:paint(0x688383,'glass',.7,.16,.06),glassDark:paint(0x3c514f,'glass',1.2,.26,.025),
  outerGlass:paint(0x3d5a5c,'glass',1.27,.14,.15),shade:paint(0x93594a,'cloth',1.3),
  linen:paint(0xddddbe,'cloth',.5,.92),drape:paint(0x96b4a5,'cloth',1.15,.94),
  tile:paint(0xaebeb2,'ceramic',1.36,.43),aquaTile:paint(0x83ada3,'ceramic',1.24,.56),
  sound:paint(0x877658,'cork',1,.86),card:paint(0xbe9d70,'cork',.68,.85),
  brown:paint(0x896541,'cork',1.1),leather:paint(0x34483c,'rubber',.55,.52),
  red:paint(0x944233,'metal',.33),paper:paint(0xddd4b7,'plaster',.48),
  redLight:paint(0xff3c1a,'flat',1,.4,2.6),amber:paint(0xff9d3d,'flat',1,.5,2.6),
  coldLight:paint(0xc6ffe9,'flat',1,.35,2.6),greenLight:paint(0x49ff94,'flat',1,.55,1.8),
  tape:paint(0xc6b081,'paint',.54,.67)
}
export const cold=[.62,1,.853], moon=[.29,.59,.83],warm=[1,.487,.164]
export function frame(b,x,y,z,w,h,d,t,m,ry=0){
  b.at(x,y,z,ry,()=>{
    for(let s of [-1,1]){
      b.box(0,(h-t)*s*.5,0,w,t,d,m)
      b.box((w-t)*s*.5,0,0,t,h-t*2,d,m)
    }
  })
}
export function plaque(b,x,y,z,ry,w,h,m,base=M.old){
  b.at(x,y,z,ry,()=>{
    b.box(0,0,0,w+.03,h+.03,.035,base)
    b.face(0,0,.018,w,h,m)
    for(let s of [-1,1])b.box((w/2-.025)*s,0,.022,.012,.012,.008,M.steel)
  })
}
export function clock(b,art,x,y,z,ry=0,r=.24){
  b.at(x,y,z,ry,()=>{
    b.rod([0,0,-.045],[0,0,.045],r,M.dark,32)
    b.rod([0,0,.045],[0,0,.054],r*.938,M.white,32)
    b.face(0,0,.056,r*1.82,r*1.82,dial(art))
    b.ring(0,0,.061,r*.92,r*.035,M.steel,32,half)
  })
}
export function paSpeaker(b,x,y,z,ry=0){
  b.at(x,y,z,ry,()=>{
    b.box(0,0,0,.44,.57,.204,M.walnut)
    b.box(0,0,.103,.373,.505,.027,M.black)
    for(let i=0;i<13;i++)b.box(0,i*.036-.212,.128,.377,.019,.024,M.old,0,-.32)
    b.box(0,-.222,.148,.145,.039,.016,M.brass)
    b.cable([[0,.25,0],[.03,.45,-.04],[.08,.57,-.04]],.012,M.black)
  })
}
export function fluorescent(w,b,zone,x,y,z,ry=0,power=5.7,opts={}){
  const world=w.renderer
  const l=world.lamp(zone,x,y-.095,z,opts.color||cold,power,{shadow:power>3,kind:'tube',...opts})
  const m=paint(opts.tint||0xe1fff6,'flat',1,.43,3.8,l)
  b.at(x,y,z,ry,()=>{
    b.box(0,.088,0,1.52,.092,.238,M.cream)
    b.box(0,.028,0,1.56,.036,.33,M.aluminum)
    for(const s of [-1,1]){
      b.box(.728*s,-.018,0,.062,.104,.285,M.cream)
      b.box(.717*s,-.032,0,.018,.057,.234,M.dark)
      b.box(0,.01,s*.158,1.52,.055,.018,M.white)
      if(opts.hang!==false)b.cyl(.58*s,.251,0,.011,.31,M.steel,6)
      b.rod([-.709,-.047,s*.088],[.709,-.047,s*.088],.022,m,10)
      b.box(.3*s,.14,0,.06,.035,.18,M.steel)
    }
    b.box(.609,-.046,0,.034,.035,.03,M.brass)
  })
  world.halo(x,y-.073,z,3.5,1.35,opts.halo||0x97ecce,.25,l)
  return l
}
export function emergency(w,b,zone,x,y,z,ry,light=true){
  const l=light?w.renderer.lamp(zone,x,y,z,[1,.061,.021],.54,{kind:'exit',shadow:false}):null
  b.at(x,y,z,ry,()=>{
    b.box(0,0,0,.25,.39,.091,M.cream)
    b.box(0,-.05,.047,.206,.217,.014,M.red)
    b.rod([0,.094,.048],[0,.094,.154],.086,light?paint(0xff381c,'flat',1,.24,3,l):M.red,16,.071)
    b.rod([0,-.052,.066],[0,-.052,.092],.05,M.cream,16)
    b.rod([0,-.052,.092],[0,-.052,.11],.033,M.red,16)
    b.cyl(0,.53,-.025,.011,.72,M.steel)
  })
  if(light)w.renderer.halo(x+Math.sin(ry)*.17,y+.097,z+Math.cos(ry)*.17,.82,.83,0xff2816,.72,l)
  return l
}
export function fan(w,b,zone,x,y,z,speed=.72){
  b.cyl(x,y-.05,z,.138,.11,M.cream)
  b.cyl(x,y-.29,z,.025,.49,M.tube)
  b.cyl(x,y-.48,z,.085,.155,M.steel,14,.039)
  b.cyl(x,y-.591,z,.169,.143,M.cream,18,.132)
  b.cyl(x,y-.681,z,.075,.045,M.iron)
  const rotor=w.batch(zone)
  for(let j=0;j<3;j++)rotor.at(0,0,0,j*2*pi/3,()=>{
    rotor.box(.163,0,0,.212,.026,.073,M.tube)
    rotor.box(.52,.015,0,.688,.022,.159,M.cream,0,.14)
    rotor.box(.855,.014,0,.034,.023,.121,M.cream,0,.14)
    rotor.box(.26,.003,0,.061,.031,.07,M.brass)
  })
  const mesh=rotor.finish({static:false})
  mesh.position.set(x,y-.621,z)
  w.fans.push({mesh,zone,speed,phase:w.r()*6.28})
}
export function pipe(b,x,y,z,h,r=.041,m=M.aluminum){
  b.cyl(x,y+h/2,z,r,h,m,9)
  for(let t=.32;t<h;t+=1.57){
    b.cyl(x,y+t,z,r*1.22,.072,m,10)
    b.cyl(x,y+t+.035,z,r*1.28,.021,M.dark,10)
  }
}
export function cupboard(b,x,y,z,w,h,d,ry=0,m=M.teal,pair=2){
  b.at(x,y,z,ry,()=>{
    b.box(0,h/2,0,w,h,d,M.iron)
    b.box(0,h+.015,0,w+.026,.03,d+.025,M.tube)
    for(let i=0;i<pair;i++){
      const dx=-w/2+(i+.5)*w/pair
      b.box(dx,h*.51,d/2+.017,w/pair-.022,h-.073,.035,m)
      b.box(dx,h-.22,d/2+.037,w/pair*.44,.088,.009,M.cream)
      b.box(dx,h-.22,d/2+.043,w/pair*.36,.059,.006,M.paper)
      for(let j=0;j<5;j++){
        b.box(dx,.25+j*.044,d/2+.036,w/pair*.54,.014,.018,M.dark)
        b.box(dx,.264+j*.044,d/2+.041,w/pair*.54,.011,.024,M.steel)
      }
      const hx=dx+w/pair*(i%2?.31:-.31)
      b.box(hx,h*.55,d/2+.051,.043,.15,.028,M.steel)
      b.box(hx,h*.55,d/2+.075,.021,.09,.023,M.brass)
    }
  })
}
export function boxes(b,x,y,z,w,h,d,ry=0,open=false){
  b.at(x,y,z,ry,()=>{
    b.box(0,h/2,0,w,h,d,M.card)
    if(open){
      b.box(0,h+.001,0,w*.92,.01,d*.91,M.old)
      for(let s of [-1,1])b.box(s*w*.57,h+.12,0,w*.46,.012,d,M.card,0,0,s*1.14)
    }else b.box(0,h+.003,0,w*.16,.008,d+.002,M.tape)
    b.box(0,h*.73,d*.5,w*.16,h*.55,.008,M.tape)
    b.box(w*.17,h*.41,d*.5+.003,w*.23,h*.22,.011,M.paper)
    for(let j=0;j<3;j++)b.box(w*.174,h*(.36+j*.047),d*.5+.01,w*.16,.006,.004,M.dark)
  })
}
export function books(b,x,y,z,len,r,ry=0,h=.29){
  const colors=[0x5f4938,0x737863,0x355053,0x683b33,0x9a8466,0xb8ad8c,0x3a565e,0x304239,0x79513e,0x775449,0xa16d45,0xb4ab8c,0x393b38]
  b.at(x,y,z,ry,()=>{
    let offset=0
    while(offset<len-.052){
      const thick=r.range(.029,.084),hh=h*r.range(.74,1.05),d=.211+r.range(-.03,.025),u=-len/2+offset+thick*.5
      b.box(u,y*0+hh/2,0,thick,hh,d,r.pick(colors))
      b.box(u,hh*.27,d/2+.003,thick*.87,.045,.007,M.paper)
      if(r()<.53)b.box(u,hh*.87,d/2+.002,thick*.85,.01,.004,M.brass)
      offset+=thick+.003
    }
  })
}
export function bookPile(b,x,y,z,n=3,ry=0){
  b.at(x,y,z,ry,()=>{
    for(let i=0;i<n;i++){
      b.at(0,i*.034,0,Math.sin(i*13.3)*.09,()=>{
        b.box(0,.014,0,.255,.029,.19,M.paper)
        b.box(0,.031,0,.266,.006,.195,[M.border,M.card,M.red,M.glassDark][i%4])
        b.box(0,.017,.096,.264,.032,.011,[M.border,M.card,M.red,M.glassDark][i%4])
      })
    }
  })
}
export function noticeboard(w,b,x,y,z,ry,width=2.85,h=1.5,ids=['exam','rules','storm'],caption='公 佈 欄'){
  const a=w.art
  b.at(x,y,z,ry,()=>{
    b.box(0,0,0,width,h,.086,M.sound)
    frame(b,0,0,.04,width+.068,h+.061,.081,.057,M.old)
    b.face(0,h*.377,.048,width*.45,h*.163,a.sign(caption,'#3b564c','#e0d9b2',300,66))
    const n=Math.max(ids.length,Math.floor(width/.61))
    for(let i=0;i<n;i++){
      const px=-width/2+width*(i+.5)/n,pz=.048+(i%2)*.005,py=-.085-h*.04+w.r.range(-.025,.025)
      b.face(px,py,pz,width/n*.85,h*.64,i<ids.length?printed(a,ids[i]):sheet(a,i%6),0,0,w.r.range(-.072,.061))
      b.box(px,py+h*.29,pz+.014,.024,.024,.022,i%2?M.red:M.brass)
    }
  })
}
export function roomSwitch(w,b,zone,x,y,z,ry){
  b.at(x,y,z,ry,()=>{
    b.box(0,0,0,.116,.171,.047,M.cream)
    b.box(0,0,.023,.071,.083,.022,M.dark)
    b.box(0,.005,.044,.06,.072,.023,M.white,0,.2)
    b.box(0,.024,.059,.024,.006,.005,M.amber)
    for(let s of [-1,1])b.box(0,s*.069,.025,.012,.009,.006,M.steel)
  })
  w.space.interact('switch:'+zone,x,y,z,.165,{range:1.86})
}
export function loose(w,b,x,y,z,ry,kind=0){
  b.flat(x,y+.006,z,.235,.306,sheet(w.art,kind%6),ry)
}
export function documentAt(w,b,id,x,y,z,ry=0){
  b.at(x,y,z,ry,()=>{
    const mat=scenePaper(w.art,id)
    const book=['log','ledger','list'].includes(id)
    if(book){
      b.box(0,.012,0,.506,.024,.341,M.border)
      for(let s of [-1,1])b.box(s*.122,.026,0,.238,.022,.325,M.paper)
      b.flat(-.124,.039,0,.23,.318,sheet(w.art,id==='ledger'?1:4))
      b.flat(.124,.039,0,.23,.318,mat)
      b.box(0,.039,0,.005,.009,.32,M.trim)
      b.rod([.117,.049,-.07],[.17,.049,.089],.006,M.red,8)
      b.rod([.117,.049,-.07],[.111,.049,-.095],.006,M.brass,8,0)
    }else{
      b.box(0,.004,0,.287,.009,.359,M.paper)
      b.flat(0,.01,0,.285,.358,mat)
    }
  })
  w.clue(id,x,y+.046,z,.345)
}
export function curtain(b,x,y,z,width,h,ry,m=M.drape,fold=0){
  b.at(x,y,z,ry,()=>{
    const count=Math.ceil(width/.107)
    for(let i=0;i<count;i++){
      const dx=-width*.5+width*(i+.5)/count
      const f=Math.sin(i*1.26+fold),off=Math.sin(i*.34+fold)*.017
      b.box(dx,off*.5,f*.051,width/count*1.27,h+off,.03,m,-Math.cos(i*1.26+fold)*.61,0,Math.sin(i*.3+fold)*.007)
      b.box(dx,h*.5-.07,f*.051+.012,width/count*1.27,.024,.024,M.linen)
    }
  })
}
export function stain(w,b,x,y,z,ry,size=1.8){
  b.face(x,y,z,size,size*.85,water(w.art,w.r.int(0,2)),ry)
}
export function flaw(w,b,x,y,z,ry,h=1.3){b.face(x,y,z,h*.56,h,crack(w.art),ry)}
export function bin(b,x,y,z,r=.15){
  b.cyl(x,y+.197,z,r*.76,.394,M.border,13,r)
  b.cyl(x,y+.397,z,r*1.06,.033,M.iron,13)
  b.cyl(x,y+.416,z,r*.92,.008,M.black,13)
  b.box(x-.02,y+.419,z+.028,.128,.063,.051,M.paper,.36,.13,-.24)
}
export function stool(b,x,y,z,yaw=0,m=M.oak){
  b.at(x,y,z,yaw,()=>{
    b.cyl(0,.447,0,.164,.046,m,16)
    for(let i=0;i<3;i++)b.at(0,0,0,i*2*pi/3,()=>{
      b.rod([.13,0,0],[.086,.43,0],.018,M.steel,6)
    })
    b.ring(0,.157,0,.124,.01,M.iron,10)
  })
}

