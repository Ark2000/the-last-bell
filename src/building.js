import {ROOMS,random} from './space.js'
import {paint,line,type} from './art.js'
import {pi,half,M,warm,moon,cold,frame,plaque,clock,fluorescent,pipe,fan,stain,flaw,noticeboard,emergency,paSpeaker,roomSwitch,curtain,bin} from './fixtures.js'
import {water} from './printing.js'

const sections={
  class:[-4.24,4.24],other:[-4.24,4.24],library:[-4.1],radio:[4.14],wc:[-3.85],
  clinic:[4.14],staff:[-4.17,4.17],music:[-4.04],store:[-4.21],gate:[]
}
const amb={class:[.014,.024,.031],other:[.009,.015,.021],library:[.023,.032,.044],music:[.043,.035,.026],staff:[.045,.034,.027],radio:[.026,.026,.029],store:[.024,.028,.026],wc:[.026,.039,.046],clinic:[.025,.042,.042]}
const tints={clinic:M.blue,staff:M.green,store:M.teal,wc:M.aquaTile,library:M.teal,radio:M.old,music:M.old}
export const hallZone=(x,y)=>'walk'+Math.round(y/4)+'-'+Math.floor((x+36)/12)
const pane=paint(0xaecbc2,'glass',1.19,.12,.12)

function windowUnit(w,b,x,y,z,width,h,open=false,outside=false,frost=false){
  const glass=w.glass
  const cell=Math.max(2,Math.round(width/.95))
  frame(b,x,y,z,width+.08,h+.08,.177,.056,M.border)
  b.box(x,y-h*.5-.028,z,width+.251,.087,.363,M.concrete)
  b.box(x,y+h*.5-.447,z,width,.057,.111,M.steel)
  for(let i=0;i<cell;i++){
    const dx=x-width*.5+(i+.5)*width/cell,W=width/cell
    const side=i%2?1:-1
    const shift=open&&i===1?W*.54:0
    const zz=z+side*.036
    b.box(dx-W*.5,y,z,.046,h,.116,M.steel)
    b.box(dx,y+h*.5-.206,z,W-.053,.37,.024,outside?M.outerGlass:M.glass)
    frame(b,dx+shift,y-.226,zz,W-.011,h-.472,.058,.031,M.aluminum)
    if(frost)b.box(dx+shift,y-.226,zz,W-.055,h-.513,.018,M.glassDark)
    else glass.box(dx+shift,y-.226,zz,W-.046,h-.494,.012,pane)
    b.box(dx+shift+(W*.5-.037)*side,y-.37,zz-.02,.046,.13,.08,M.iron)
  }
  if(outside){
    b.box(x,y-.286,z-.134,width,.028,.033,M.iron)
    b.box(x,y-.486,z-.134,width,.028,.033,M.iron)
  }
}

function slidingDoor(w,b,r,x,idx){
  const y=r.y,zone=r.id,dir=x<r.x?1:-1
  const d=w.space.door(zone+idx,x,y,.026,dir,zone,zone==='other'&&idx===0||zone==='clinic'&&idx===0)
  const door=w.batch(zone)
  const doorMat=zone==='radio'?M.old:zone==='store'?M.steel:M.door
  const cy=y+1.205
  door.box(x,cy-.667,.024,1.533,1.064,.085,doorMat)
  door.box(x,cy+.035,.024,1.533,.354,.087,doorMat)
  for(let j=0;j<2;j++){
    const dx=x+(.5-j)*.68
    for(let s of [-1,1]){
      frame(door,dx,y+.58,.023+s*.04,.646,.895,.037,.041,doorMat)
      door.box(dx,y+.58,.024+s*.041,.535,.777,.01,M.teal)
    }
  }
  for(let s of [-1,1]){
    door.box(x+s*.723,cy,.024,.104,2.38,.096,doorMat)
    door.box(x,y+2.326,.024,1.54,.131,.108,doorMat)
    door.box(x,y+.069,.024,1.536,.12,.119,M.iron)
    door.box(x,y+1.303,.024+s*.049,1.51,.086,.024,M.old)
    const hx=x-dir*.61
    door.box(hx,y+1.047,.024+s*.055,.094,.272,.027,M.dark)
    door.box(hx,y+1.047,.024+s*.073,.068,.241,.014,M.brass)
    door.box(hx,y+1.047,.024+s*.08,.037,.192,.012,M.black)
    door.box(hx,y+.829,.024+s*.067,.069,.072,.017,M.steel)
    door.box(hx,y+.829,.024+s*.078,.015,.044,.013,M.black)
    door.box(x+s*.331,y+1.797,.024,.637,.921,.028,zone==='radio'?M.glassDark:M.glass)
  }
  door.box(x,y+1.814,.024,.056,1.012,.087,doorMat)
  door.box(x,y+2.128,.024,1.4,.037,.094,doorMat)
  if(['music','radio','store'].includes(zone)){
    const label=w.art.sign(zone==='store'?'非請勿入':'隨手關門','#e5d9b6','#7a2f23',198,67,'Pen')
    door.face(x,y+1.61,.066,.58,.195,label,0,0,-.027)
  }
  d.visual=door.finish({static:false})
  d.visual.position.x=d.sign*1.54*d.t
  for(let s of [-1,1])b.box(x+s*.819,y+1.219,0,.094,2.446,.253,M.border)
  b.box(x,y+2.453,0,1.715,.125,.246,M.border)
  b.box(x,y+.015,0,1.664,.032,.241,M.aluminum)
  for(let s of [-1,1])b.box(x,y+.031,s*.053,1.582,.016,.024,M.steel)
  b.box(x,y+2.939,0,1.58,.841,.089,M.glassDark)
  for(let i=-1;i<=1;i++)b.box(x+.422*i,y+2.942,0,.038,.877,.156,M.border)
  b.box(x,y+3.389,0,1.673,.109,.204,M.border)
  b.box(x,y+3.658,0,1.65,.45,.19,M.chalkWall)
  w.space.block(x,y+3.226,0,1.703,1.4,.196)
  for(let s of [-1,1])w.space.block(x+s*.805,y+1.225,0,.073,2.45,.23)
  if(idx===0){
    const sign=w.art.sign(r.name,'#19463b','#eee6c6',420,109,'Ming',.095)
    plaque(b,x,y+2.796,.145,0,1.35,.355,sign,M.cream)
    const sx=x+dir*.998
    b.box(sx,y+3.07,.551,.068,.052,.986,M.dark)
    b.box(sx,y+2.824,.596,.076,.394,.915,M.cream)
    for(let s of [-1,1])b.face(sx+s*.039,y+2.824,.596,.88,.347,sign,s*half)
    const code=w.art.sign(r.code,'#ded9c5','#183f36',128,73)
    b.face(x+dir*1.148,y+1.765,.137,.291,.166,code)
    roomSwitch(w,b,zone,x-dir*1.059,y+1.36,-.116,pi)
  }
  return d
}

function threshold(w,b,r){
  const {x,y,id}=r
  let left=x-5.99
  const entries=sections[id].map(k=>k+x)
  function fill(a,c){
    const len=c-a,cx=(a+c)/2
    if(len<.1)return
    const hasGlass=len>3.1
    const tileWall=tints[id]||M.green
    if(hasGlass){
      const width=len-.67
      b.box(cx,y+.561,0,len,1.122,.19,tileWall)
      b.box(cx,y+.576,.102,len,1.151,.024,M.green)
      b.box(cx,y+3.596,0,len,.6,.19,M.chalkWall)
      for(let s of [-1,1])b.box(cx+s*(len*.5-.158),y+2.216,0,.316,2.206,.19,M.chalkWall)
      windowUnit(w,b,cx,y+2.194,0,width,2.152,id==='class'||id==='staff',false,['radio','wc','store'].includes(id))
      w.space.block(cx,y+.58,0,len,1.16,.206)
      w.space.block(cx,y+2.54,0,len,2.8,.164,{glass:!['wc','store','radio'].includes(id)})
    }else{
      b.box(cx,y+.676,0,len,1.352,.19,tileWall)
      b.box(cx,y+.675,.102,len,1.35,.024,M.green)
      b.box(cx,y+2.61,0,len,2.53,.19,M.chalkWall)
      b.box(cx,y+1.346,0,len,.052,.238,M.border)
      w.space.block(cx,y+1.94,0,len,3.9,.19)
    }
    b.box(cx,y+.103,0,len,.206,.231,M.bottom)
  }
  for(let i=0;i<entries.length;i++){
    fill(left,entries[i]-.825);slidingDoor(w,b,r,entries[i],i);left=entries[i]+.825
  }
  fill(left,x+5.99)
}
function roomShell(w,r){
  const {x,y,id}=r,b=w.batch(id),a=w.art
  const isGate=id==='gate',tileWall=tints[id]||M.green
  const floor=id==='wc'?M.tile:['music','library'].includes(id)?paint(0x987653,'slats',.91,.56):M.floor
  b.box(x,y-.055,-4.5,12,.11,9,floor)
  b.box(x,y+3.919,-4.5,12,.15,9,M.ceiling)
  for(let k=-1;k<=1;k++){
    b.box(x+k*4,y+3.726,-4.5,.293,.258,9,M.chalkWall)
    b.box(x+k*4,y+3.621,-4.5,.326,.086,9,M.upper)
  }
  for(let s of [-1,1]){
    const xx=x+s*5.97
    b.box(xx,y+.673,-4.5,.104,1.346,9,tileWall)
    b.box(xx,y+2.6,-4.5,.104,2.52,9,id==='radio'?M.sound:M.chalkWall)
    b.box(xx,y+1.345,-4.5,.125,.06,9,M.border)
    b.box(xx,y+.096,-4.5,.17,.191,9,M.bottom)
    if(s===-1||x===24)w.space.block(xx,y+1.94,-4.5,.19,3.88,9.14)
    for(let z of [-8.77,-.22]){
      b.box(x+s*5.826,y+1.93,z,.298,3.86,.44,M.upper)
      b.box(x+s*5.826,y+.68,z,.327,1.36,.453,tileWall)
    }
    stain(w,b,x+s*5.905,y+3.17,-2.05+w.r.range(-.6,.6),-s*half,1.56)
    if(w.r()>.37)flaw(w,b,x+s*5.91,y+2.57,-7+w.r.range(-1,1),-s*half,1.9)
  }
  if(isGate){entrance(w,b,r);b.finish();return}
  const solid=['radio','wc','store'].includes(id)
  if(solid){
    b.box(x,y+.67,-9,12,1.34,.222,tileWall)
    b.box(x,y+2.605,-9,12,2.53,.222,id==='wc'?M.tile:id==='radio'?M.sound:M.upper)
    b.box(x,y+1.342,-9,12,.058,.254,M.border)
    for(let i=-1;i<=1;i++){
      b.box(x+3.8*i,y+3.03,-8.868,3.19,.58,.076,M.outerGlass)
      frame(b,x+3.8*i,y+3.03,-8.81,3.24,.66,.066,.045,M.steel)
      for(let j=-3;j<4;j++)b.box(x+3.8*i+j*.41,y+3.03,-8.798,.04,.59,.045,M.iron)
    }
  }else{
    b.box(x,y+.535,-9,12,1.07,.22,tileWall)
    b.box(x,y+3.631,-9,12,.527,.223,M.chalkWall)
    for(let i=-1;i<=1;i++){
      windowUnit(w,b,x+3.7*i,y+2.207,-9,3.357,2.252,i!==0,true)
    }
    for(const i of [-1.5,-.5,.5,1.5])b.box(x+3.7*i,y+2.19,-9,Math.abs(i)>1?.87:.33,2.39,.225,M.chalkWall)
    b.rod([x-5.57,y+3.423,-8.71],[x+5.57,y+3.423,-8.71],.022,M.dark)
    for(let i=-1;i<=1;i++){
      const l=w.r.range(.45,1.36)
      curtain(b,x+3.7*i-1.58+l*.5,y+2.214,-8.713,l,2.378,0,id==='staff'?M.shade:M.drape,i+2)
      if(i===1)curtain(b,x+4.951,y+2.214,-8.705,.867,2.369,0,M.drape,1)
    }
  }
  b.box(x,y+.08,-8.893,12,.16,.064,M.bottom)
  w.space.block(x,y+1.98,-9,12,3.96,.23)
  b.box(x,y+3.57,-8.82,11.82,.049,.063,M.tube)
  b.box(x,y+3.416,-.127,11.61,.038,.044,M.steel)
  pipe(b,x+5.67,y,-8.429,3.84,.033,M.steel)
  threshold(w,b,r)
  b.finish()
}

function entrance(w,b,r){
  const a=w.art
  b.box(0,3.37,-8.931,12,1.19,.228,M.upper)
  for(const s of [-1,1]){
    b.box(s*4.51,1.435,-8.89,3.01,2.87,.256,M.green)
    b.box(s*3,1.55,-8.613,.53,3.1,.68,M.concrete)
    b.box(s*3,2.98,-8.61,.64,.258,.78,M.cream)
    b.box(s*5.425,1.911,-.268,1.16,3.82,.531,M.chalkWall)
    b.box(s*5.425,.655,-.259,1.178,1.31,.609,M.green)
    w.space.block(s*5.49,1.92,-.28,1.161,3.84,.56)
    const gate=w.batch('gate')
    for(let j=0;j<=16;j++){
      gate.box(s*j*.172,1.32,0,.038,2.62,.047,M.iron)
      gate.cyl(s*j*.172,2.648,0,.051,.149,M.dark,5,.001)
    }
    for(const y of [.167,.518,2.18,2.49])gate.box(s*1.389,y,0,2.778,.083,.065,M.iron)
    gate.box(s*1.376,.343,0,2.754,.37,.058,M.border)
    gate.box(s*.052,1.31,0,.096,2.594,.105,M.dark)
    gate.box(s*.187,1.206,.112,.037,.365,.048,M.brass)
    for(let h of [1.047,1.37])gate.box(s*.186,h,.067,.039,.046,.147,M.brass)
    const m=gate.finish({static:false})
    // Each gate leaf pivots from its own stone jamb.
    m.geometry.translate(-s*2.75,0,0);m.position.set(s*2.75,0,-8.6)
    w.gate.push({m,s})
  }
  const chain=w.batch('gate')
  for(let i=0;i<15;i++)chain.ring((i-7)*.046,1.177+.057*Math.sin(i*.33),-8.39,.033,.0065,M.steel,7,i%2?.78:1.9,.21)
  chain.box(.021,1.057,-8.365,.161,.17,.084,M.brass)
  w.chain=chain.finish({static:false})
  w.space.block(0,1.91,-8.71,11.92,3.82,.27)
  w.space.interact('gate',0,1.23,-8.381,.54,{span:2.55,range:2.78})
  const school=a.sign('縣立霧川高級中學','#28453b','#ebd5a5',670,100,'Ming',.135)
  plaque(b,0,3.17,-8.706,0,5.127,.738,school)
  const exit=a.sign('緊急出口','#1c6c46','#eeffe7',312,90,'Ming',.38)
  plaque(b,0,3.24,-.215,0,1.57,.445,exit,M.cream)
  b.box(0,3.272,-.316,1.69,.511,.156,M.dark)
  for(let s of [-1,1])b.cyl(s*.725,3.641,-.31,.015,.397,M.dark)
  noticeboard(w,b,-5.782,1.714,-4.852,half,3.4,1.6,['storm','rules','exam'])
  noticeboard(w,b,5.764,1.714,-4.852,-half,3.4,1.6,['clean','schedule'])
  const msg=a.vertical('進德修業家校同心')
  const msg2=a.vertical('敬師樂群勤學篤行')
  for(let s of [-1,1]){
    plaque(b,s*4.248,1.625,-8.709,0,.326,2.41,s>0?msg:msg2)
    b.box(s*4.25,3.26,-4.4,.326,.284,8.5,M.chalkWall)
    for(const z of [-1.07,-6.96]){
      b.box(s*4.25,1.83,z,.511,3.66,.541,M.upper)
      b.box(s*4.25,.68,z,.522,1.36,.555,M.green)
      b.box(s*4.25,.128,z,.555,.256,.573,M.bottom)
      w.space.block(s*4.25,1.91,z,.554,3.82,.579)
    }
  }
  fluorescent(w,b,'gate',0,3.388,-1.49,0,4.6,{unstable:true})
  fluorescent(w,b,'gate',0,3.388,-6.572,0,2.5,{color:moon})
  paSpeaker(b,2.55,2.86,-8.31)
  emergency(w,b,'gate',-2.987,1.845,-8.211,0)
}

function staircase(w,sign){
  const zone=sign>0?'east':'west',b=w.batch(zone),center=33*sign
  w.renderer.zone(zone,[.052,.079,.086])
  const a=w.art
  for(let s of [-1,1]){
    const xx=(33+s*3)*sign
    b.box(xx,4.061,-4.545,.199,8.324,9.09,M.upper)
    w.space.block(xx,4,-4.56,.202,8,9.12)
    if(s>0){
      for(let y of [0,4])b.box(xx,1.422+y,-4.515,.219,1.277,8.976,M.teal)
    }
  }
  b.box(center,1.908,-7.804,5.91,.184,2.407,M.gal)
  b.box(center,4.021,-9,6.1,8.175,.223,M.upper)
  b.box(center,2.636,-8.884,5.92,1.269,.031,M.green)
  b.box(center,7.924,-4.51,5.986,.152,9.04,M.ceiling)
  w.space.block(center,4,-9,6,8,.244)
  w.space.block(center,4,-3.557,.199,8,6.413)
  b.box(center,2.057,-3.556,.141,4.114,6.105,M.upper)
  for(let pass=0;pass<2;pass++){
    const x=(31.5+3*pass)*sign
    for(let i=0;i<12;i++){
      const z=-.85-.5*i,h=pass?4-i/6:(i+1)/6
      b.box(x,h-.092,z,2.923,.184,.506,M.gal)
      b.box(x,h+.003,z+(pass?-.215:.215),2.876,.009,.049,M.dark)
      b.box(x,h-.267,z,2.893,.221,.502,M.upper)
    }
    const at=t=>pass?4-t/3:t/3
    const xrail=x+(pass?-1:1)*sign*1.322
    b.rod([xrail,at(0)+.987,-.6],[xrail,at(6)+.987,-6.6],.043,M.old,10)
    for(let j=0;j<=12;j++){
      const off=j*.5
      b.cyl(xrail,at(off)+.49,-.6-off,.017,.992,M.steel,6)
    }
    b.box(x,pass?-.105:3.894,-.313,2.978,.21,.631,M.floor)
    b.box(x,pass?3.894:-.105,-.313,2.978,.21,.631,M.floor)
    const wrong=pass?0:4
    b.box(x,wrong+.537,-.593,2.901,1.074,.189,M.green)
    b.box(x,wrong+1.119,-.591,2.932,.106,.24,M.concrete)
    w.space.block(x,wrong+.6,-.579,2.936,1.2,.192)
    plaque(b,x,wrong+.663,-.474,0,.685,.395,a.sign((wrong?'二':'一')+'樓','#284c40','#ddd8bb',179,95,'Ming',.15))
    const arrow=pass?'往一樓':'往二樓'
    plaque(b,x,pass?6.95:3.04,-.05,0,1.539,.365,a.sign(arrow,'#174c42','#dce8d0',288,80,'Ming',.21))
    for(let s of [-1,1])b.cyl(x+s*.65,pass?7.492:3.492,-.085,.012,.89,M.steel,7)
    const y=pass?4:0
    w.space.interact('stairs:'+zone+pass,x,y+1.07,-.695,.45,{range:2,passive:true})
  }
  // Solid stair side wall follows the rise, leaving a view across the open well.
  b.box(center,4.41,-.404,.25,1.08,.324,M.teal)
  b.box(center,4.994,-.414,.309,.089,.356,M.oak)
  const landing=a.sign(sign>0?'東側樓梯':'西側樓梯','#d3decc','#1c3932',300,91)
  plaque(b,center,3.602,-8.837,0,1.574,.462,landing)
  b.box(center,5.686,-8.836,4.74,1.818,.1,M.outerGlass)
  frame(b,center,5.686,-8.746,4.779,1.916,.107,.074,M.border)
  for(let i=-3;i<=3;i++)b.box(center+i*.606,5.681,-8.754,.055,1.882,.083,M.steel)
  fluorescent(w,b,zone,center,5.008,-7.481,0,4.01,{unstable:sign<0,hang:false})
  for(let s of [-1,1])b.cyl(center+s*.58,6.451,-7.481,.014,2.722,M.steel)
  emergency(w,b,zone,center+sign*2.01,3.598,-8.804,0)
  stain(w,b,center-1.62,6.926,-8.878,0,2.52)
  flaw(w,b,center+.982,3.941,-8.875,0,1.362)
  b.finish()
}

function runGallery(w,y){
  const lights=[]
  for(let seg=0;seg<6;seg++){
    const cx=-30+seg*12,id=hallZone(cx,y)
    w.renderer.zone(id,[.028,.052,.072])
    const b=w.batch(id)
    b.box(cx,y-.112,1.761,12,.224,3.522,M.gal)
    b.box(cx,y+3.899,1.774,12,.199,3.591,M.upper)
    b.box(cx,y+3.61,3.272,12,.457,.409,M.concrete)
    b.box(cx,y+3.729,.214,12,.228,.43,M.chalkWall)
    for(let i=0;i<4;i++)b.box(cx,y+3.692,.629+i*.084,12,.049,.046,i===1?M.steel:M.iron)
    for(const z of [.248,3.023])b.box(cx,y+.001,z,12,.011,.085,M.bottom)
    for(let s of [-1,1]){
      const x=cx+s*3
      b.box(x,y+3.658,1.742,.231,.287,3.471,M.chalkWall)
      b.box(x,y+3.56,.784,.272,.075,.471,M.steel)
      b.box(x,y+1.944,3.244,.403,3.888,.478,M.chalkWall)
      b.box(x,y+.654,3.252,.416,1.308,.489,M.green)
      b.box(x,y+1.329,3.252,.431,.061,.496,M.border)
      b.box(x,y+.123,3.248,.452,.236,.523,M.bottom)
      w.space.block(x,y+1.89,3.24,.44,3.78,.523)
      if(s===-1)pipe(b,x+.288,y,3.361,3.732,.057,M.steel)
      if(y>1){
        const xx=x+3
        if(xx<36){
          b.box(xx,y+.424,3.337,5.61,.844,.204,M.green)
          b.box(xx,y+.862,3.336,5.65,.115,.292,M.concrete)
          b.rod([xx-2.793,y+1.079,3.322],[xx+2.793,y+1.079,3.322],.038,M.aluminum,9)
          for(let t=-2;t<=2;t++)b.cyl(xx+t*1.21,y+.972,3.328,.02,.213,M.steel,6)
        }
      }
    }
    if(y>1&&seg===0)b.box(-34.51,y+.471,3.34,2.989,.935,.2,M.green)
    if(y>1&&seg===5)b.box(34.51,y+.471,3.34,2.989,.935,.2,M.green)
    b.box(cx,y-.19,3.482,12,.338,.193,M.concrete)
    const l=fluorescent(w,b,id,cx,y+3.473,1.721,0,[6.3,1.84,5.1,2.36,6.58,3.51][(seg+(y?0:1))%6],{unstable:(y?seg%3===1:seg%2===0),hall:true})
    lights.push(l)
    if(seg>0&&seg<5){
      const otherX=cx+(seg%2?3.818:-3.818)
      const color=seg===1||seg===4?[1,.136,.033]:moon
      w.renderer.lamp(id,otherX,y+2.646,3.158,color,.71,{kind:'spill'})
    }
    if((seg===1||seg===4)&&y>0||seg===2&&!y){
      emergency(w,b,id,cx,y+1.675,.229,0)
      paSpeaker(b,cx,y+2.891,.212)
    }
    if(seg===1||seg===3||seg===4){
      const x=cx+3.57
      const sign=w.art.sign(seg===1?'← 西側樓梯':'東側樓梯 →','#134d3f','#ccf5d9',323,79,'Ming',.31)
      for(let s of [-1,1])b.face(x+.06*s,y+2.943,1.824,1.396,.358,sign,half*s)
      b.box(x,y+2.946,1.824,.113,.397,1.441,M.cream)
      for(let s of [-1,1])b.cyl(x,y+3.428,1.824+.556*s,.011,.578,M.steel,6)
    }
    if(seg===0||seg===5){
      const xx=seg?-35.977*-1:-35.977
      b.box(xx,y+1.939,1.711,.232,3.878,3.585,M.upper)
      b.box(xx,y+.676,1.711,.263,1.352,3.6,M.green)
      w.space.block(xx,y+1.925,1.707,.26,3.85,3.642)
      const dir=seg?-half:half
      plaque(b,xx+(seg?-.149:.149),y+2.162,1.834,dir,1.64,.542,w.art.sign(y?'二樓　樓梯':'一樓　樓梯','#2d5749','#e9e8d2',320,93,'Ming',.11))
      stain(w,b,xx+(seg?-.12:.12),y+3.07,1.234,dir,1.738)
      bin(b,xx+(seg?-.402:.402),y,2.807,.2)
    }
    b.finish()
  }
  if(y)w.space.block(0,y+.53,3.359,72,1.08,.261)
  for(let i=0;i<6;i++){
    const id=hallZone(-30+12*i,y)
    for(let j of [i-1,i+1])if(lights[j])w.renderer.link(id,lights[j])
    for(const r of ROOMS.filter(v=>v.y===y&&Math.abs(v.x-(-30+12*i))<7)){
      const lamp=w.renderer.zone(r.id).lamps.find(o=>o.lamp.kind==='tube')
      if(lamp)w.renderer.link(id,lamp.lamp,.41)
    }
  }
  w.renderer.link('east',lights[5],.82)
  w.renderer.link('west',lights[0],.82)
}
export function building(w,contents){
  for(const r of ROOMS)w.renderer.zone(r.id,amb[r.id])
  for(const r of ROOMS){
    roomShell(w,r)
    if(r.id!=='gate')contents(w,r)
  }
  staircase(w,-1);staircase(w,1)
  runGallery(w,0);runGallery(w,4)
  w.glass.finish({glass:true,static:false,beam:false})
}

