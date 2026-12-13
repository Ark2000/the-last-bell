import {paint} from './art.js'
import {board,pennant,chart,printed,sheet} from './printing.js'
import {pi,half,M,cold,moon,clock,fan,frame,fluorescent,bookPile,plaque,paSpeaker,noticeboard,documentAt,bin,loose,stool} from './fixtures.js'
import {random} from './space.js'

// Desks face west. The rectangular bent-tube legs and the chair are separate.
const grains=[0xb77e48,0xa97544,0xc49359,0xc08b51,0xad7748,0xb58151].map(c=>paint(c,'wood',.61,.55))
const paintwork=[0x545f52,0x6b7466,0x536458,0x808372,0x47584b].map(c=>paint(c,'metal',.34,.56))

export function studentDesk(b,x,y,z,ry,r,full=true){
  const wood=r.pick(grains),steel=r.pick(paintwork)
  b.at(x,y,z,ry,()=>{
    b.box(0,.751,0,.71,.039,.49,wood,half)
    b.box(0,.727,0,.685,.024,.465,M.oak,half)
    b.box(-.145,.771,0,.017,.002,.346,M.old)
    b.box(-.197,.779,0,.023,.018,.604,M.old)
    for(let s of [-1,1]){
      const dz=s*.293
      b.box(-.008,.659,dz,.414,.118,.029,M.old)
      for(let t of [-1,1]){
        const xx=t*.168
        b.rod([xx,.059,dz],[xx*.82,.708,dz],.0168,steel,6)
        b.cyl(xx,.045,dz,.02,.083,M.black,6)
      }
      b.box(0,.102,dz,.364,.033,.035,steel)
      b.box(0,.582,dz,.379,.034,.032,steel)
      b.box(.049,.656,s*.326,.071,.042,.018,M.steel)
      if(full){
        b.rod([.049,.657,s*.326],[.049,.627,s*.366],.008,M.tube,5)
        b.rod([.049,.622,s*.365],[.049,.657,s*.37],.008,M.tube,5)
      }
    }
    b.box(-.007,.598,0,.41,.022,.574,M.oak)
    b.box(-.198,.665,0,.024,.113,.591,M.old)
    b.box(-.158,.336,0,.033,.044,.611,steel)
    b.box(-.197,.527,0,.015,.093,.561,M.oak)
    if(r()>.47){
      b.box(.039,.638,-.096,.323,.048,.274,M.paper)
      b.box(.04,.666,-.096,.326,.009,.283,M.border)
    }
    for(let i=0;i<(full?5:1);i++)b.box(r.range(-.178,.187),.7717,r.range(-.27,.27),r.range(.018,.07),.0015,.002,r()<.6?M.old:M.paper,r.range(0,2))
  })
}
export function studentChair(b,x,y,z,ry,r){
  const wood=r.pick(grains),steel=r.pick(paintwork)
  b.at(x,y,z,ry,()=>{
    b.box(0,.441,0,.422,.032,.394,wood,half)
    b.box(0,.413,0,.356,.028,.334,M.old)
    for(let s of [-1,1]){
      b.rod([.178,.032,.166*s],[.151,.428,.147*s],.0155,steel,6)
      b.rod([-.184,.034,.176*s],[-.151,.432,.147*s],.0155,steel,6)
      b.rod([.145,.4,.162*s],[.207,.854,.162*s],.0155,steel,6)
      b.box(0,.384,.156*s,.351,.035,.035,steel)
      b.box(0,.178,.166*s,.345,.027,.026,steel)
      for(let t of [-1,1])b.cyl(.18*t,.033,.169*s,.019,.063,M.black,6)
    }
    b.box(.192,.774,0,.029,.18,.443,wood,0,0,-.116)
    b.box(.174,.679,0,.024,.028,.437,M.old)
    for(let s of [-1,1])b.box(.214,.785,s*.159,.013,.018,.018,M.brass)
    b.box(.164,.346,0,.032,.038,.348,steel)
  })
}
function deskBag(b,x,y,z,ry){
  b.at(x,y,z,ry,()=>{
    b.box(0,.232,0,.203,.39,.31,M.leather)
    b.box(0,.413,0,.19,.074,.291,M.leather,.035)
    b.box(.108,.208,0,.061,.235,.264,M.border)
    b.box(.138,.288,0,.015,.036,.255,M.black)
    b.box(.15,.222,0,.009,.052,.08,M.cream)
    for(let s of [-1,1]){
      b.rod([-.092,.379,.103*s],[-.21,.173,.103*s],.017,M.black)
      b.rod([-.21,.173,.103*s],[-.108,.061,.103*s],.017,M.black)
    }
  })
}
function teacher(w,b,r){
  const {x,y,id}=r
  b.box(x-4.945,y+.056,-4.564,1.395,.112,5.62,M.oak)
  b.box(x-4.247,y+.056,-4.564,.058,.112,5.62,M.old)
  b.box(x-4.633,y+.589,-4.24,.596,.901,1.324,M.old)
  b.box(x-4.633,y+1.08,-4.24,1.512,.086,.711,M.wood,half)
  b.box(x-4.633,y+1.164,-4.24,.125,.153,1.479,M.old)
  b.box(x-4.292,y+1.116,-4.24,.048,.169,1.511,M.trim)
  b.box(x-4.315,y+.604,-4.24,.081,.781,1.361,M.wood)
  b.box(x-4.266,y+.624,-4.24,.026,.638,1.075,M.old)
  b.box(x-4.632,y+.167,-4.24,.687,.142,1.471,M.trim)
  w.space.block(x-4.625,y+.614,-4.24,.728,1.168,1.506)
  bookPile(b,x-4.59,y+1.243,-4.717,4,.27)
  b.cyl(x-4.625,y+1.316,-3.725,.06,.149,M.cream)
  for(let i=0;i<4;i++)b.rod([x-4.62,y+1.347,-3.72],[x-4.64+.027*i,y+1.503,-3.731+.013*i],.006,i%2?M.red:M.border,5)
  stool(b,x-5.316,y+.112,-5.622,.22)
  w.space.block(x-5.316,y+.374,-5.622,.32,.48,.32)
  b.box(x-5.823,y+1.981,-4.55,.176,2.045,6.169,M.trim)
  b.at(x-5.72,y+1.983,-4.55,half,()=>{
    frame(b,0,0,0,6.165,2.046,.071,.068,M.old)
    b.face(0,0,.037,6.011,1.927,board(w.art,w.seed,id==='other'))
    b.box(0,-1.051,.106,6.169,.057,.208,M.old)
    b.box(0,-1.021,.195,6.182,.042,.037,M.wood)
    for(let i=0;i<17;i++){
      let xx=w.r.range(-2.83,2.79)
      b.box(xx,-1.016,.114,w.r.range(.037,.092),.014,.016,w.r.pick([0xe0dccc,0xe2d9cc,0xc1b799,0xe5967b,0xe1c15a]),w.r.range(-.37,.37))
    }
    b.box(-1.72,-1.006,.117,.213,.051,.086,M.dark)
    b.box(-1.72,-.972,.117,.211,.021,.084,M.honey)
    for(let s of [-1,1])b.box(s*2.531,1.075,.027,.052,.112,.131,M.iron)
  })
  const a=w.art
  b.face(x-5.902,y+3.411,-4.565,.878,.567,pennant(a),half)
  for(let s of [-1,1]){
    const text=s<0?'勤樸':'誠正'
    for(let j=0;j<2;j++){
      const dz=-4.55-s*(1.32+.912*j)
      b.at(x-5.831,y+3.389,dz,half,()=>{
        b.box(0,0,0,.689,.683,.094,M.old)
        b.face(0,0,.051,.61,.609,a.sign(text[s===1?j:1-j],'#b2a179','#642d21',128,128,'Ming',.03,false))
      })
    }
  }
  clock(b,a,x-5.814,y+2.875,-7.977,half,.282)
  paSpeaker(b,x-5.772,y+2.878,-1.046,half)
  b.box(x-5.77,y+3.226,-2.654,.041,.024,2.956,M.iron)
  bin(b,x-5.271,y,-1.15,.207)
  const msg=a.vertical('請隨手關燈','#e2d6aa','#314d41',96,403)
  b.face(x-5.897,y+1.971,-.865,.234,.997,msg,half)
  w.space.interact(id==='class'?'board':'readOther',x-5.606,y+1.889,-4.55,.874,{range:3.55,depth:2.78})
}
function classRear(w,b,r){
  const x=r.x,y=r.y,a=w.art
  noticeboard(w,b,x+5.804,y+1.993,-4.582,-half,4.31,1.738,['rules','exam','schedule','clean','storm'],'學 習 園 地')
  b.at(x+5.791,y+1.894,-1.553,-half,()=>{
    b.box(0,0,0,1.126,1.498,.078,M.old)
    b.face(0,.019,.042,1.037,1.396,r.id==='class'?chart(a):printed(a,'exam'))
    for(let s of [-1,1])b.box(s*.414,.671,.045,.122,.044,.018,M.tape,0,0,.11*s)
  })
  if(r.id==='class'){
    w.clue('seats',x+5.706,y+1.901,-1.553,.62,{range:2.53})
    w.space.interact('exam',x+5.696,y+1.917,-5.797,.62,{range:2.42,depth:.72})
  }
  b.box(x+5.657,y+.416,-7.621,.397,.832,1.672,M.old)
  b.box(x+5.651,y+.857,-7.621,.432,.053,1.749,M.wood)
  for(let i=0;i<6;i++){
    b.box(x+5.413,y+.422,-8.306+i*.275,.096,.731,.24,M.door)
    b.box(x+5.357,y+.589,-8.31+i*.275,.026,.043,.072,M.brass)
  }
  for(let i=0;i<4;i++)bookPile(b,x+5.659,y+.891,-8.157+i*.353,w.r.int(1,5),w.r.range(0,.34))
  const sign=a.sign('讀好書　說好話　做好事','#31504a','#e8d5a1',512,72,'Ming',.055)
  plaque(b,x+5.842,y+3.268,-4.582,-half,4.361,.501,sign,M.oak)
  w.space.block(x+5.637,y+.426,-7.621,.522,.853,1.695)
}
export function classroom(w,r){
  const b=w.batch(r.id),x=r.x,y=r.y,main=r.id==='class',f=random(main?1025:1872)
  teacher(w,b,r);classRear(w,b,r)
  const lamps=[]
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    const xx=x-3.414+3.43*i,zz=j===0?-6.674:-2.359
    const amount=(main?[.19,.04,.41,7.48,.018,.039]:[.08,.07,.025,.09,.38,.064])[j*3+i]
    const base=amount<.39?.014:amount<2?.47:1
    const l=fluorescent(w,b,r.id,xx,y+3.421,zz,0,amount/base,{shadow:amount>1.9,base,unstable:(i===0&&j===1)||(!main&&j===1)})
    l.gain=base;lamps.push(l)
  }
  const light=w.renderer.lamp(r.id,x-5.033,y+3.237,-4.721,cold,1.27,{kind:'board',shadow:false})
  b.box(x-5.243,y+3.685,-4.553,.293,.096,3.165,M.iron)
  b.rod([x-5.248,y+3.62,-6.076],[x-5.248,y+3.62,-3.062],.026,paint(0xdaffeb,'flat',1,.43,2.55,light))
  for(let s of [-1,1]){
    b.rod([x-5.249,y+3.699,-4.55+s*1.263],[x-5.249,y+3.844,-4.55+s*1.263],.017,M.steel)
    fan(w,b,r.id,x+s*2.104,y+3.821,-4.583,main?.727:.271)
    w.renderer.lamp(r.id,x+s*2.783,y+2.521,-8.636,moon,main?1.87:1.26,{kind:'window'})
  }
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    if(main&&i===3&&j===2)continue
    const px=x-3.027+i*1.399+f.range(-.047,.047),pz=-7.541+1.506*j+f.range(-.064,.081),a=f.range(-.038,.034)
    studentDesk(b,px,y,pz,a,f)
    w.space.block(px,y+.385,pz,.487,.77,.705)
    const log=main&&i===2&&j===2,letter=!main&&i===3&&j===2
    let cz=pz+f.range(-.077,.073),cx=px+f.range(.483,.67),angle=a+f.range(-.14,.125)
    if(log){cz=pz+.831;cx=px+.13;angle=-.98}
    if(i===5&&j===4){cz-=.373;angle+=.37}
    if(!main&&j===4&&i===2){cx+=.252;angle-=.58}
    if(!main&&i===2&&j===1){
      b.at(cx,y+.259,cz,0,()=>studentChair(b,0,0,0,.057,f),0,half)
    }else studentChair(b,cx,y,cz,angle,f)
    w.space.block(cx,y+.421,cz,.374,.842,.404)
    if(log||letter){
      documentAt(w,b,main?'log':'letter',px,y+.772,pz,half+(main?.075:-.033))
      if(main){
        w.renderer.lamp(r.id,px+.183,y+1.966,pz-.012,[1,.82,.514],.846,{kind:'clue',shadow:false})
        w.startDesk={x:px,y,z:pz}
      }
      continue
    }
    if(f()>.735)bookPile(b,px-.052,y+.773,pz+.084,f.int(1,3),a+half)
    else if(f()>.82)loose(w,b,px,y+.774,pz,half+f.range(-.33,.278),f.int(0,5))
    if(f()>.827)deskBag(b,px,y,pz-.421,0)
    if(f()>.876){
      b.cyl(px-.096,y+.886,pz-.218,.036,.227,M.teal,10)
      b.cyl(px-.096,y+1.001,pz-.218,.034,.021,M.steel,10)
    }
  }
  // A conspicuously empty row at the rear.
  for(let i=0;i<3;i++){
    const xx=x+4.959,zz=-6.53+i*1.342
    if(!main&&i===2)continue
    studentDesk(b,xx,y,zz,-.055,f,false)
    w.space.block(xx,y+.385,zz,.48,.766,.713)
    if(i!==2){studentChair(b,xx+.462,y,zz,.042,f);w.space.block(xx+.462,y+.41,zz,.36,.82,.39)}
    else {
      const tag=w.art.sign('３２','#e0d4a7','#442517',98,68,'Pen')
      b.flat(xx+.051,y+.782,zz,.177,.116,tag,half)
      b.flat(xx-.061,y+.779,zz,.234,.072,M.paper,half)
      b.rod([xx+.165,y+.778,zz-.147],[xx+.148,y+.778,zz-.026],.006,M.honey,6)
      b.rod([xx+.148,y+.778,zz-.026],[xx+.146,y+.778,zz-.012],.006,M.black,6,.0018)
      w.clue('missing',xx,y+.862,zz,.368)
      const ink=w.art.sign('許雨晴','#ddcfae','#383834',188,56,'Pen',.063,false)
      const restored=w.batch('class')
      restored.flat(xx-.061,y+.783,zz,.224,.069,ink,half)
      restored.face(5.745,y+1.388,-1.161,.171,.074,ink,-half,0,-.032)
      w.restored=restored.finish({static:false})
      const chair=w.batch('class')
      studentChair(chair,xx+.495,y,zz,.046,random(121))
      w.lastChair=chair.finish({static:false})
      w.chairBlock=w.space.block(xx+.495,y+.421,zz,.384,.842,.401,{disabled:true})
      w.lastChair.visible=w.restored.visible=false
    }
  }
  for(let i=0;i<8;i++)loose(w,b,x+f.range(-3.8,4.9),y+.001+i*.00046,f.range(-8.1,-.52),f()*5.6,f.int(0,5))
  b.finish({cull:31})
}

