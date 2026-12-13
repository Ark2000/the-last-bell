import {paint,paper,seal,type,line} from './art.js'
import {printed,sheet} from './printing.js'
import {pi,half,M,cold,moon,warm,clock,fan,frame,fluorescent,bookPile,plaque,paSpeaker,noticeboard,documentAt,bin,loose,stool,cupboard,books,boxes,curtain,pipe,emergency,stain} from './fixtures.js'
import {studentChair} from './classroom.js'
import {umbrella} from './visitor.js'
import {random} from './space.js'
const lampGold=paint(0xffca73,'flat',1,.37,3.1)
const ivory=paint(0xe6e2ce,'rubber',.21,.38)
const body=paint(0xd1ccb3,'metal',.6,.53)
const bakelite=paint(0x232623,'rubber',.78,.31)
const mahogany=paint(0x573329,'wood',1.07,.36)
const darkWood=paint(0x342622,'wood',.872,.35)
const brass=paint(0xc69e65,'metal',.27,.32)
const cols=[M.oak,M.wood,M.old,M.teal,M.border,M.door,M.red,M.walnut]
const sum=(w,l)=>w.space.block(...l)
const block=(w,x,y,z,W,H,D)=>w.space.block(x,y+H*.5,z,W,H,D)
function shelf(w,b,x,y,z,W,H,D,ry,fn,m=M.old,n=5){
  b.at(x,y,z,ry,()=>{
    for(let s of [-1,1])b.box(s*(W*.5-.029),H*.5,0,.058,H,D,m)
    for(let i=0;i<=n;i++)b.box(0,.072+(H-.114)*i/n,0,W,.044,D+.014,m)
    b.box(0,H*.5,-D/2+.016,W,H,.036,m)
    for(let i=0;i<n;i++)fn(.095+(H-.114)*i/n,i)
  })
  block(w,x,y,z,Math.abs(Math.sin(ry))>.55?D:W,H,Math.abs(Math.sin(ry))>.55?W:D)
}
function bookcase(w,b,x,y,z,ry=0,n=5,W=1.683){
  shelf(w,b,x,y,z,W,2.136,.436,ry,(h,i)=>{
    const r=w.r
    if(i===0||r()<.3){
      boxes(b,-W*.18,h,.039,W*.444,.287,.321)
      if(r()<.5)bookPile(b,W*.248,h,-.02,5,.074)
    }else{
      books(b,0,h,.07,W*.874,r,0,.336)
      if(r()<.67)b.box(W*.269,h+.128,.176,.089,.28,.07,M.red,-.103)
    }
  },M.old,n)
}
function records(b,x,y,z,r,ry=0){
  b.at(x,y,z,ry,()=>{
    b.box(0,.079,0,.561,.158,.263,M.border)
    b.box(0,.215,-.088,.576,.438,.025,M.dark)
    for(let i=0;i<6;i++){
      const dx=(i-2.5)*.084,h=r.range(.286,.359)
      b.box(dx,h/2+.014,.031,.071,h,.252,r.pick([M.red,M.iron,M.border,M.door,M.cream,M.teal]))
      b.box(dx,.215,.159,.049,.133,.007,M.paper)
      b.box(dx,.172,.165,.025,.007,.006,M.black)
    }
  })
}
function phone(b,x,y,z,ry=0){
  b.at(x,y,z,ry,()=>{
    b.box(0,.066,0,.276,.102,.227,body,0,.155)
    b.box(0,.084,-.069,.278,.087,.095,M.cream)
    b.box(0,.173,-.073,.316,.052,.064,M.white)
    for(let s of [-1,1])b.box(.134*s,.158,-.073,.069,.071,.087,body)
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)b.box((j-1)*.046,.137-i*.006,.001+i*.031,.036,.022,.024,bakelite)
    b.cable([[-.132,.153,-.11],[-.184,.11,-.131],[-.184,.03,-.002],[-.137,.033,.138],[-.107,.044,.101]],.006,M.black)
  })
}
function lamp(w,b,id,x,y,z,ry=0){
  b.at(x,y,z,ry,()=>{
    b.cyl(0,.024,0,.156,.049,M.dark,16,.124)
    b.cyl(0,.286,0,.017,.52,M.brass,10)
    b.rod([0,.522,0],[.168,.673,.055],.015,M.brass)
    b.box(.181,.648,.051,.406,.116,.182,M.border,0,.25)
    b.box(.181,.59,.048,.385,.053,.164,lampGold,0,.25)
    b.cyl(.085,.056,0,.025,.042,M.brass)
  })
  const l=w.renderer.lamp(id,x+Math.cos(ry)*.19,y+.527,z-Math.sin(ry)*.19+.086,warm,2.45,{kind:'desk',shadow:true})
  w.renderer.halo(l.pos.x,l.pos.y,l.pos.z,.97,.88,0xffb560,.283,l)
  return l
}
function computer(w,b,x,y,z,ry=0,active=false){
  const screen=active?paint(0x83b79d,'wire',.136,.36,.21):paint(0x15211f,'glass',.31,.19,.045)
  b.at(x,y,z,ry,()=>{
    b.box(0,.081,0,.458,.161,.396,body)
    b.box(.056,.108,.207,.263,.022,.021,M.dark)
    b.box(.167,.051,.209,.048,.021,.018,M.cream)
    b.box(-.173,.052,.209,.019,.014,.014,active?M.greenLight:M.dark)
    b.box(0,.197,0,.259,.066,.237,M.aluminum)
    b.box(0,.406,-.044,.343,.295,.328,body)
    b.box(0,.403,.074,.427,.392,.179,M.cream)
    b.box(0,.425,.162,.379,.32,.021,M.iron)
    b.box(0,.428,.174,.356,.295,.026,screen)
    b.box(.066,.243,.169,.091,.023,.019,body)
    b.box(.151,.239,.176,.023,.012,.011,active?M.greenLight:M.brass)
    for(let i=0;i<11;i++)b.box(.176,.404,-.216+i*.021,.016,.183,.007,M.steel)
    b.box(0,.018,.353,.465,.036,.176,M.tube)
    for(let j=0;j<5;j++)for(let i=0;i<14;i++)b.box(-.202+i*.031,.043,.294+j*.028,.026,.024,.024,(i===0||i===13)?body:ivory)
    b.ball(.302,.038,.353,.04,.027,.061,ivory)
    b.cable([[.311,.036,.302],[.343,.02,.102],[.287,.014,-.176],[.171,.055,-.186]],.004,M.black,4)
  })
}
function coffee(b,x,y,z,color=M.cream){
  b.cyl(x,y+.062,z,.046,.124,color,12)
  b.cyl(x,y+.128,z,.039,.006,M.walnut,12)
  b.ring(x+.056,y+.066,z,.029,.007,color,10,half)
}
function drawer(w,b,zone,x,y,z,width,id,depth=.46,ry=0){
  const box=w.batch(zone)
  box.at(x,y,z,ry,()=>{
    box.box(0,0,0,width,.218,.042,M.old)
    box.box(0,.015,.037,.134,.029,.038,brass)
    box.box(0,-.05,.025,.035,.042,.023,M.iron)
    box.box(0,-.086,-depth*.5,width-.031,.029,depth,M.wood)
    for(let s of [-1,1])box.box(s*(width*.5-.026),.008,-depth*.5,.026,.178,depth,M.oak)
    box.box(0,0,-depth,width,.193,.019,M.oak)
    box.box(0,-.031,-depth*.406,width*.75,.043,depth*.65,M.paper)
    box.flat(0,-.006,-depth*.406,width*.68,depth*.61,sheet(w.art,3))
  })
  const mesh=box.finish({static:false})
  const d={id,mesh,open:false,progress:0,dx:Math.sin(ry)*depth*.892,dz:Math.cos(ry)*depth*.892}
  w.drawers.push(d)
  d.use=w.space.interact(id,x+Math.sin(ry)*.045,y,z+Math.cos(ry)*.045,width*.48,{range:1.95,drawer:d})
  return d
}
function workdesk(w,b,id,x,y,z,ry,variant=0){
  const r=w.r
  b.at(x,y,z,ry,()=>{
    b.box(0,.767,0,2.181,.078,.961,M.oak)
    b.box(0,.731,0,2.221,.059,.967,M.old)
    b.box(-.01,.388,-.396,2.115,.679,.064,M.old)
    for(const s of [-1,1]){
      b.box(s*.833,.375,0,.433,.697,.822,M.old)
      b.box(s*.833,.071,0,.451,.111,.845,M.trim)
      for(let j=0;j<3;j++){
        b.box(s*.833,.168+.204*j,.431,.416,.184,.034,M.wood)
        b.box(s*.833,.17+.204*j,.467,.12,.027,.047,M.brass)
      }
    }
    const name=['二乙　導師','教務主任','生輔組長','二甲　導師','校護','圖書館員'][variant]
    const board=w.art.sign(name,'#35271b','#f4daa0',266,77,'Ming',.12)
    plaque(b,0,.898,.402,0,.564,.141,board,M.wood)
    if(variant===0){
      b.box(0,.586,.187,.967,.245,.409,M.trim)
      b.box(-.45,.62,.428,.071,.258,.056,M.iron)
      b.box(.45,.62,.428,.071,.258,.056,M.iron)
      records(b,-.707,.807,-.235,r)
      bookPile(b,.861,.808,.006,7,.033)
      loose(w,b,-.124,.811,.061,-.05,1)
      b.box(.057,.837,.066,.021,.02,.207,M.red,.21)
    }else{
      computer(w,b,-.297,.807,-.079,.069,variant===2||variant===4)
      bookPile(b,.707,.807,-.146,r.int(2,8),-.135)
      coffee(b,.893,.807,.266)
      if(variant===2||variant===3)records(b,-.835,.807,-.166,r)
    }
  })
  block(w,x,y,z,2.164,.808,.966)
}
function staff(w,r,b){
  const {x,y,id}=r,rr=w.r
  const a=w.art
  const dx=x-2.757
  workdesk(w,b,id,dx,y,-5.634,0,0)
  lamp(w,b,id,dx+.445,y+.808,-5.836,-.498)
  phone(b,dx-.723,y+.812,-5.419,.114)
  w.space.interact('phone',dx-.724,y+1.031,-5.373,.211)
  const lock=drawer(w,b,id,dx,y+.583,-5.162,.813,'lock')
  w.clues.push({s:w.renderer.halo(dx,y+.59,-5.017,.252,.252,0xffcd6d,.54),use:lock.use})
  const card=w.art.sign('二年乙班','#bba676','#38291c',281,84,'Ming',.137)
  plaque(b,dx,y+1.451,-6.083,0,.888,.251,card,M.old)
  b.cyl(dx,y+1.093,-6.076,.033,.566,M.wood)
  for(const [u,z,ry,k] of [[2.463,-5.634,0,1],[-2.357,-2.156,pi,2],[2.197,-2.156,pi,3]]){
    workdesk(w,b,id,x+u,y,z,ry,k)
    const cz=z+(ry?-.921:.921),cx=x+u+.153
    studentChair(b,cx,y,cz,ry-half+.098,rr)
    block(w,cx,y,cz,.388,.831,.39)
  }
  drawer(w,b,id,x+2.463,y+.591,-5.138,.855,'drawer:secretary')
  lamp(w,b,id,x+1.657,y+.808,-5.131,.646)
  for(let i=0;i<3;i++)bookcase(w,b,x-3.895+i*2.07,y,-8.141,0,5,1.892)
  cupboard(b,x+3.073,y,-8.055,3.33,2.142,.583,0,M.door,6)
  block(w,x+3.073,y,-8.055,3.372,2.155,.621)
  for(let i=0;i<4;i++)boxes(b,x+2.09+i*.702,y+2.166,-8.078,.61,.426,.502,rr.range(-.088,.101))
  fan(w,b,id,x,y+3.852,-4.143,1.75)
  fluorescent(w,b,id,x-2.683,y+3.466,-4.225,0,2.91,{color:[1,.672,.371],tint:0xffe3b2,halo:0xffc989})
  fluorescent(w,b,id,x+2.593,y+3.466,-4.225,0,1.74,{color:warm,tint:0xffd8a1,base:.233})
  w.renderer.lamp(id,x+.716,2.618,-8.421,moon,3.79,{kind:'window'})
  noticeboard(w,b,x-5.766,1.994,-3.598,half,3.281,1.789,['schedule','exam','rules','storm'],'教 務 處')
  clock(b,a,x-5.79,2.848,-6.053,half,.274)
  paSpeaker(b,x+5.724,2.83,-2.874,-half)
  b.face(x+5.906,1.837,-4.566,1.31,1.643,printed(a,'storm'),-half)
  bin(b,x-4.241,y,-5.689,.191)
  for(let i=0;i<8;i++)loose(w,b,x+rr.range(-4,4),.001*i,rr.range(-6.51,-2.43),rr()*6,i%6)
}
function library(w,r,b){
  const {x,y,id}=r
  for(let i=0;i<5;i++)bookcase(w,b,x-4.172+i*2.077,y,-8.145,0,5,1.99)
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    const xx=x+.212+j*2.18,zz=-5.861+1.741*i
    bookcase(w,b,xx,y,zz,half,5,1.71)
    if(i===1)plaque(b,xx,y+1.794,zz+.882,0,.364,.247,w.art.sign(['文史','地理','自然'][j],'#254942','#d8d0a9',142,87,'Ming',.084))
  }
  b.box(x-2.786,y+.776,-4.639,1.436,.095,2.847,M.wood)
  b.box(x-2.786,y+.676,-4.639,1.346,.131,2.76,M.old)
  for(let sx of [-1,1])for(let sz of [-1,1])b.box(x-2.786+sx*.595,y+.331,-4.639+sz*1.281,.107,.666,.108,M.old)
  block(w,x-2.786,y,-4.639,1.436,.803,2.861)
  documentAt(w,b,'news',x-2.829,y+.825,-3.588,-.078)
  lamp(w,b,id,x-2.358,y+.825,-4.123,2.76)
  bookPile(b,x-3.195,y+.828,-4.051,6,-.129)
  bookPile(b,x-2.744,y+.825,-5.248,8,.084)
  for(let i=0;i<2;i++){
    studentChair(b,x-3.872,y,-4.119-i*1.196,pi+.17,w.r)
    block(w,x-3.872,y,-4.119-i*1.196,.449,.821,.402)
  }
  workdesk(w,b,id,x+2.618,y,-1.021,pi,5)
  drawer(w,b,id,x+2.618,y+.572,-1.541,.823,'drawer:books',.424,pi)
  noticeboard(w,b,x-5.765,y+1.911,-2.271,half,2.511,1.693,['book','schedule'],'新 書 介 紹')
  plaque(b,x-5.77,y+2.674,-5.627,half,1.723,.466,w.art.sign('保持安靜','#cbbd9c','#79362e',294,79))
  fluorescent(w,b,id,x-3.172,y+3.456,-5.059,half,1.83,{base:.342,unstable:true})
  fluorescent(w,b,id,x+2.526,y+3.465,-3.731,half,3.771)
  w.renderer.lamp(id,x+1.167,y+2.173,-8.547,moon,2.435,{kind:'window'})
  fan(w,b,id,x-1.447,y+3.768,-2.554,.161)
}
function tank(b,x,y,z,color){
  b.cyl(x,y+.181,z,.142,.362,color,14)
  b.cyl(x,y+.365,z,.15,.028,M.aluminum,14)
  b.cyl(x,y+.05,z,.144,.044,M.steel,14)
  b.box(x,y+.189,z+.147,.137,.139,.014,M.paper)
  b.box(x,y+.237,z+.158,.109,.028,.018,M.red)
}
function storage(w,r,b){
  const {x,y,id}=r,rr=w.r,a=w.art
  for(let side of [-1,1])for(let j=0;j<3;j++){
    const xx=x+side*5.243,zz=-2.366-2.376*j
    shelf(w,b,xx,0,zz,2.226,2.462,.685,-side*half,(h,i)=>{
      for(let u=0;u<3;u++){
        const s=(u-1)*.652
        if(rr()<.72)boxes(b,s,h,-.014,rr.range(.48,.617),rr.range(.26,.483),.497,rr.range(-.07,.07))
        else tank(b,s,h,.123,rr.pick(cols))
      }
    },M.steel,4)
    for(let i=0;i<2;i++)boxes(b,xx,2.471,zz-.526+i*1.014,.713,.466,.493,half+.08)
  }
  for(let i=0;i<4;i++){
    const xx=x+2.793+(i%2)*1.077,zz=-2.863-(i>>1)*1.138,H=i===1?1.972:1.198
    boxes(b,xx,0,zz,1.019,.595,.992,.031*i)
    boxes(b,xx,.601,zz,.944,.596,.91,-.052*i)
    if(H>1.4)boxes(b,xx,1.198,zz,.852,.772,.926,.118)
    block(w,xx,0,zz,1.053,H,1.06)
  }
  b.box(x-2.16,.419,-4.955,1.896,.846,1.487,M.old)
  b.box(x-2.16,.885,-4.955,1.916,.09,1.515,M.oak)
  for(let s of [-1,1])b.box(x-2.16+s*.719,.54,-4.955,.117,1.07,1.585,M.steel)
  block(w,x-2.16,0,-4.955,1.913,.953,1.599)
  for(let i=0;i<4;i++)tank(b,x-2.873+i*.361,.936,-5.253,rr.pick(cols))
  b.box(x-2.35,1.043,-4.691,.808,.212,.459,M.red)
  b.box(x-2.35,1.174,-4.691,.833,.051,.482,M.dark)
  b.box(x-2.35,1.233,-4.691,.266,.058,.054,M.black)
  // Porcelain fuses and an open steel distribution cabinet.
  const u=x+.366
  b.box(u,1.727,-8.68,1.726,1.906,.372,M.iron)
  b.box(u,1.727,-8.477,1.59,1.791,.073,M.steel)
  frame(b,u,1.727,-8.465,1.772,1.961,.131,.079,M.teal)
  b.box(u,1.636,-8.422,1.286,1.19,.081,M.black)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const px=u+(i-1.5)*.287,py=1.638+(j-1.5)*.279
    b.box(px,py,-8.374,.24,.228,.056,M.iron)
    b.rod([px,py,-8.35],[px,py,-8.29],.095,M.cream,12,.069)
    b.box(px,py,-8.293,.157,.046,.064,M.brass,0,0,(i+j)*half)
  }
  for(let i=-1;i<=1;i++){
    b.rod([u+i*.324,2.376,-8.438],[u+i*.324,2.376,-8.304],.059,i<0?M.redLight:M.black,12,.048)
    pipe(b,u+i*.268,2.698,-8.651,1.176,.046)
  }
  b.at(u-.872,1.735,-8.409,-1.393,()=>{
    b.box(-.818,0,0,1.637,1.811,.073,M.teal)
    b.face(-.842,.036,.042,.684,.879,printed(a,'storm'))
  })
  plaque(b,u,2.868,-8.526,0,1.675,.344,a.sign('緊急電源','#d5c579','#4b251b',346,83,'Ming',.112))
  block(w,u,0,-8.674,1.788,2.715,.564)
  block(w,u-.984,0,-7.714,.274,2.672,1.498)
  w.clue('power',u,1.672,-8.277,.813,{range:2.652})
  const powerLamp=w.renderer.lamp(id,u,2.429,-7.981,[1,.079,.026],1.5,{kind:'power'})
  w.renderer.halo(u,2.415,-8.244,.769,.442,0xff4b23,.66,powerLamp)
  b.box(u+2.223,1.621,-8.754,1.32,1.426,.194,M.door)
  b.box(u+2.223,1.621,-8.642,1.116,1.283,.053,M.steel)
  b.face(u+2.223,1.933,-8.611,.871,.271,a.sign('禁止靠近','#e9ce96','#952c23',215,74))
  b.cable([[u-.37,.69,-8.681],[u-.5,.037,-8.36],[u-1.92,.038,-6.356],[u-.44,.038,-4.457],[x+2.32,.031,-4.63],[x+3,.058,-4.94]],.026,M.black)
  fluorescent(w,b,id,x-2.123,3.47,-2.192,0,4.775,{base:.051,unstable:true})
  fluorescent(w,b,id,x+1.687,3.468,-6.361,half,3.672,{base:.192})
  emergency(w,b,id,x-4.253,2.681,-8.714,0)
  for(let i=0;i<5;i++)loose(w,b,x+rr.range(-4.095,1.571),.002*i,-rr.range(2.513,7.526),rr()*5,i)
}



function eyeChart(a){
  return a.label('eyes',262,398,(c,w,h,r)=>{
    paper(c,w,h,r,'#e8e5ce')
    type(c,'視 力 檢 查 表',w/2,24,22,'#223234','Ming')
    let y=49
    for(let i=0;i<8;i++){
      const n=i+1,R=31*Math.pow(.75,i)
      y+=R
      type(c,((i+1)*.15).toFixed(1),19,y,12,'#172724')
      for(let j=0;j<n;j++){
        c.strokeStyle='#1e2725';c.lineWidth=R*.362;c.beginPath()
        const a=half*r.int(0,3)
        c.arc(w/2+(j-(n-1)*.5)*(R*2.6+4),y,R*.816,a+.282,a+pi*2-.282);c.stroke()
      }
      y+=R+11
    }
    line(c,21,354,w-21,354,'#a23831',2)
    type(c,'距 離 五 公 尺',w/2,377,14,'#4d4639')
  })
}
function hospitalBed(w,b,x,z,sign){
  b.box(x,.491,z,1.214,.187,2.321,M.iron)
  b.box(x,.648,z,1.151,.189,2.299,M.linen)
  b.box(x,.778,z+.264,1.173,.113,1.771,M.drape)
  for(let i=0;i<10;i++){
    b.box(x,.831,z-.476+i*.164,1.14,.014,.046,M.drape,w.r.range(-.097,.11),.09)
  }
  b.box(x,.849,z-.506,1.183,.04,.203,M.linen)
  b.box(x,.79,z-.846,.783,.134,.414,M.linen,.056)
  b.ball(x,.824,z-.828,.44,.128,.246,M.linen)
  for(let s of [-1,1]){
    const zz=z+s*1.157,h=s===1?.844:1.037
    for(let t of [-1,1]){
      b.cyl(x+.559*t,h*.5+.055,zz,.022,h,M.aluminum)
      b.rod([x+.559*t-.028,.088,zz],[x+.559*t+.028,.088,zz],.081,M.black,9)
    }
    b.rod([x-.559,h+.049,zz],[x+.559,h+.049,zz],.021,M.aluminum)
    for(let i=-2;i<3;i++)b.cyl(x+i*.196,(h+.586)*.5,zz,.012,h-.534,M.cream)
  }
  const u=x+.857*sign
  b.cyl(u,1.104,z-.571,.014,2.149,M.aluminum)
  for(let j=0;j<3;j++)b.rod([u,.207,z-.571],[u+Math.cos(j*2.094)*.279,.054,z-.571+Math.sin(j*2.094)*.279],.018,M.steel)
  b.rod([u-.15,2.157,z-.571],[u+.164,2.157,z-.571],.011,M.steel)
  b.cyl(u+.134,1.874,z-.572,.059,.274,M.cream,10)
  b.cyl(u+.134,1.702,z-.572,.022,.071,M.white)
  b.cable([[u+.134,1.68,z-.572],[u+.132,1.218,z-.568],[x+.49*sign,.912,z-.068],[x+.243*sign,.847,z-.161]],.005,M.white)
  block(w,x,0,z,1.24,.973,2.409)
}
function clinic(w,r,b){
  const {x,id}=r,a=w.art
  for(let i=0;i<3;i++){
    const u=x-4.354+i*3.038
    hospitalBed(w,b,u,-6.631,i%2?-1:1)
    b.box(u-.616,2.955,-6.403,2.116,.067,.071,M.cream)
    const rail=u+1.439
    b.rod([rail,2.953,-8.325],[rail,2.953,-4.481],.025,M.steel)
    for(let s of [-8.326,-4.477])b.cyl(rail,3.396,s,.013,.872,M.steel)
    curtain(b,rail,1.651,-6.823,2.988,2.487,half,M.drape,i)
    block(w,rail,0,-6.823,.161,2.957,3.064)
    if(i!==1){
      b.rod([u-1.318,2.951,-4.472],[u+1.447,2.951,-4.472],.024,M.aluminum)
      const W=i===0?1.851:.926
      curtain(b,u+1.433-W/2,1.638,-4.486,W,2.463,0,M.drape,i)
      block(w,u+1.43-W/2,0,-4.486,W,2.831,.169)
    }
    plaque(b,u,2.185,-8.482,0,.447,.326,a.sign('0'+(i+1),'#407363','#f7f3d7',112,74))
  }
  const bellX=x-1.321
  b.box(bellX,1.434,-7.998,.472,.577,.231,body)
  b.box(bellX,1.436,-7.872,.397,.472,.026,M.iron)
  b.rod([bellX,1.435,-7.849],[bellX,1.435,-7.799],.117,M.cream,20)
  b.rod([bellX,1.435,-7.797],[bellX,1.435,-7.75],.087,M.redLight,20)
  b.face(bellX,1.268,-7.845,.308,.078,a.sign('呼叫鈴','#ded5ae','#91392d',137,46))
  b.cable([[bellX,1.133,-7.982],[bellX+.201,.733,-7.884],[bellX+.112,.192,-8.242],[bellX-.055,.042,-8.462]],.014,M.dark)
  w.clue('bell',bellX,1.459,-7.733,.46,{range:2.54})
  const light=w.renderer.lamp(id,bellX,1.498,-7.331,[1,.045,.017],.826,{kind:'bell'})
  w.renderer.halo(bellX,1.429,-7.699,1.846,1.386,0xff3722,.67,light)
  workdesk(w,b,id,x+2.237,0,-2.111,0,4)
  documentAt(w,b,'ledger',x+2.765,.812,-2.047,.096)
  phone(b,x+1.424,.81,-1.858,.176)
  for(let i=0;i<2;i++)cupboard(b,x+4.961,0,-7.133+2.264*i,1.95,2.207,.557,-half,M.cream,4)
  block(w,x+4.961,0,-5.983,.576,2.216,4.224)
  b.face(x+5.905,2.086,-2.47,.949,1.574,eyeChart(a),-half)
  crossSign(b,x-5.837,2.18,-1.451,half)
  noticeboard(w,b,x-5.77,1.906,-3.276,half,2.217,1.579,['health','schedule'],'衛 生 教 育')
  b.box(x-2.613,.427,-.874,4.191,.094,.522,M.wood)
  b.box(x-2.613,.797,-.62,4.191,.461,.079,M.old)
  for(let i=-1;i<=1;i++)b.box(x-2.613+i*1.95,.25,-.827,.117,.5,.459,M.iron)
  block(w,x-2.613,0,-.857,4.244,.987,.588)
  bin(b,x+.843,0,-2.259,.216)
  fluorescent(w,b,id,x+2.023,3.461,-3.471,0,4.71)
  fluorescent(w,b,id,x-1.346,3.441,-6.58,half,5.111,{base:.606,unstable:true})
  w.renderer.lamp(id,x-3.446,2.416,-8.522,moon,2.251,{kind:'window'})
  clock(b,a,x+5.819,2.858,-4.226,-half,.236)
  fan(w,b,id,x-2.978,3.876,-2.48,.76)
}
function crossSign(b,x,y,z,ry){
  b.at(x,y,z,ry,()=>{
    b.box(0,0,0,.741,.741,.052,M.white)
    b.box(0,0,.031,.499,.158,.024,M.red)
    b.box(0,0,.033,.158,.49,.026,M.red)
  })
}
function wc(w,r,b){
  const {x,y,id}=r,a=w.art
  const mirror=paint(0x677d77,'flat',1,.13,.058)
  mirror.t=-4
  // Mirror camera reflects the actual player view and has a separate apparition layer.
  b.box(x-2.027,y+1.924,-8.735,6.826,1.885,.188,M.iron)
  for(let j=0;j<4;j++){
    const xx=x-4.587+j*1.699
    b.face(xx,y+1.919,-8.627,1.622,1.768,mirror)
    frame(b,xx,y+1.916,-8.623,1.693,1.867,.069,.046,M.steel)
    b.box(xx,y+.837,-8.024,1.188,.238,.672,ivory)
    b.box(xx,y+.956,-8.042,.956,.038,.493,M.steel)
    b.box(xx,y+.979,-8.011,.857,.019,.426,body)
    b.cyl(xx,y+.995,-7.956,.048,.013,M.iron)
    b.cyl(xx,y+1.146,-8.407,.031,.328,M.aluminum)
    b.rod([xx,y+1.29,-8.402],[xx,y+1.29,-8.196],.026,M.aluminum)
    b.cyl(xx,y+1.248,-8.194,.022,.102,M.steel)
    for(let s of [-1,1])b.cyl(xx+s*.181,y+1.102,-8.386,.034,.106,M.steel)
    b.cyl(xx,y+.391,-8.124,.079,.725,body)
    b.cyl(xx,y+.158,-8.124,.091,.127,M.steel)
    if(j===1)w.space.interact('sink',xx,y+1.137,-8.135,.441)
  }
  b.box(x-2.027,y+.784,-8.203,6.851,.254,1.054,M.aquaTile)
  block(w,x-2.027,y,-8.206,6.859,1.026,1.094)
  b.box(x-2.032,y+.342,-8.403,6.811,.037,.039,M.steel)
  const ax=x+1.473,az=-6.757
  b.cyl(ax,y+.28,az,.243,.56,M.teal,14,.292)
  b.cyl(ax,y+.566,az,.31,.054,M.dark,15)
  b.cyl(ax,y+.598,az,.268,.032,M.black,15)
  b.at(ax,y+1.139,az,.14,()=>umbrella(b,.753),.234,-.211)
  block(w,ax,y,az,.749,1.281,.738)
  w.clue('umbrella',ax,y+1.032,az+.177,.732,{range:2.584})
  const keyTag=w.batch(id)
  keyTag.ring(ax-.164,y+.83,az+.311,.033,.007,M.brass,14,half)
  keyTag.rod([ax-.162,y+.814,az+.315],[ax-.146,y+.743,az+.313],.009,M.brass,7)
  keyTag.box(ax-.149,y+.704,az+.308,.096,.133,.011,M.cream,0,0,.148)
  keyTag.face(ax-.149,y+.712,az+.315,.086,.061,w.art.sign('音樂','#e0cfa2','#4c3724',89,50,'Pen',.09,false),0,0,.148)
  w.keyTag=keyTag.finish({static:false})
  for(let i=0;i<4;i++){
    const xx=x-1.73+i*1.935
    b.box(xx,y+1.209,-1.415,.098,2.236,2.481,M.teal)
    b.box(xx,y+2.351,-1.41,.126,.075,2.525,M.steel)
    block(w,xx,y,-1.41,.108,2.395,2.527)
    if(i===3)break
    const u=xx+.967
    b.box(u,y+.057,-1.126,.618,.103,1.046,M.white)
    b.box(u,y+.109,-1.13,.315,.017,.74,M.black)
    b.box(u,y+.158,-1.45,.43,.156,.242,M.cream)
    pipe(b,u,y+.04,-.348,1.262,.043)
    b.box(u,y+1.281,-.393,.429,.469,.201,body)
    b.box(u+.227,y+1.308,-.39,.089,.038,.073,M.aluminum)
    b.box(u,y+2.311,-2.632,1.92,.11,.102,M.steel)
    const angle=i===0?.086:i===1?1.264:.568
    b.at(xx+.095,y+1.152,-2.562,angle,()=>{
      b.box(.856,0,0,1.701,1.978,.057,M.door)
      b.box(1.588,.032,-.053,.144,.057,.056,M.brass)
      b.box(1.588,.154,-.035,.116,.057,.029,i===0?M.red:M.cream)
    })
    const len=1.72*Math.cos(angle)
    block(w,xx+.08+len/2,y,-2.561-.82*Math.sin(angle),len,2.239,.156+1.628*Math.sin(angle))
    if(!i)w.space.interact('stall',u,y+1.15,-2.789,.656,{range:1.893})
  }
  b.box(x+4.477,y+.736,-5.922,.448,1.37,4.117,M.tile)
  b.box(x+4.477,y+1.436,-5.922,.516,.065,4.226,M.aquaTile)
  block(w,x+4.477,y,-5.922,.52,1.46,4.224)
  for(let j=0;j<3;j++){
    b.box(x+4.76,y+.229,-4.613-j*1.327,.47,.456,.532,M.white)
    b.box(x+4.744,y+.832,-4.593-j*1.327,.26,.735,.498,M.cream)
  }
  plaque(b,x-5.766,y+2.241,-3.343,half,1.897,.419,a.sign('珍惜水資源','#e0dbbc','#254845',321,78))
  stain(w,b,x-5.897,y+2.834,-5.272,half,2.25)
  fluorescent(w,b,id,x-2.5,y+3.413,-6.307,0,5.749,{color:[.49,.91,1],unstable:true})
  fluorescent(w,b,id,x+2.646,y+3.424,-3.421,0,2.191,{base:.328})
  emergency(w,b,id,x+5.752,y+2.478,-3.15,-half)
}



function sheetMusic(a){
  return a.label('sheetMusic',403,287,(c,w,h,r)=>{
    paper(c,w,h,r,'#e6d9b8')
    type(c,'校　歌',w*.5,26,24,'#2c2c23','Ming')
    for(let i=0;i<3;i++){
      const y=55+i*73
      for(let j=0;j<5;j++)line(c,17,y+j*7,w-17,y+j*7,'#535041',1.4)
      for(let j=0;j<15;j++){
        const x=28+24*j,height=r.int(1,9)*3.5
        c.fillStyle='#25271c';c.beginPath();c.ellipse(x,y+height,4.3,3,-.35,0,2*pi);c.fill()
        line(c,x+3,y+height,x+3,y+height-22,'#292b1d',1.3)
        if(j%4===0)line(c,x-7,y,x-7,y+28,'#333429',1.5)
      }
      type(c,['青 山 蒼 蒼　溪 水 悠 悠','莘 莘 學 子　共 聚 一 堂','晨 鐘 暮 鼓　永 繫 心 頭'][i],w*.5,y+48,14,'#373426')
    }
  })
}
function music(w,r,b){
  const {x,id}=r,a=w.art,rr=w.r
  const px=x-1.664,pz=-6.925
  b.at(px,0,pz,0,()=>{
    b.box(0,.722,-.232,2.35,1.428,.439,darkWood)
    b.box(0,1.427,-.17,2.456,.072,.623,mahogany)
    b.box(0,1.063,.045,2.115,.604,.124,mahogany)
    frame(b,0,1.104,.104,2.116,.483,.028,.059,darkWood)
    b.box(0,.729,.154,2.392,.103,.517,darkWood)
    b.box(0,.823,.011,2.342,.041,.039,brass)
    for(let s of [-1,1]){
      b.box(s*1.119,.793,.183,.119,.169,.455,mahogany)
      b.cyl(s*1.111,.393,.367,.049,.724,darkWood,10,.062)
      b.cyl(s*1.111,.112,.367,.069,.066,brass)
      b.box(s*1.111,.076,.058,.167,.101,.78,darkWood)
    }
    for(let i=0;i<52;i++){
      const u=(i-25.5)*.04
      b.box(u,.792,.235,.038,.044,.298,ivory)
      if([0,1,3,4,5].includes(i%7)&&i<51)b.box(u+.019,.829,.173,.023,.043,.171,bakelite)
    }
    for(let j=-1;j<=1;j++)b.box(j*.089,.108,.101,.042,.032,.213,brass,0,-.084)
    b.box(0,.974,.184,.831,.044,.204,M.walnut)
    b.face(0,1.201,.19,.551,.413,sheetMusic(a),0,-.111)
    b.box(0,.462,1.026,1.081,.112,.497,bakelite)
    for(let s of [-1,1])for(let k of [-1,1])b.box(s*.445,.212,1.026+k*.186,.067,.426,.067,darkWood)
  })
  block(w,px,0,pz,2.427,1.392,.897)
  block(w,px,0,pz+1.013,1.114,.564,.53)
  w.space.interact('piano',px,.883,pz+.306,.305,{span:.962,range:2.174})
  const u=x+1.478,z=-6.526
  b.box(u,.397,z,1.934,.798,.912,M.old)
  b.box(u,.806,z,2.011,.064,.956,M.oak)
  b.box(u,1.083,z,1.573,.479,.611,mahogany)
  b.box(u,1.3,z,1.657,.074,.65,M.oak)
  b.box(u,1.151,z+.314,1.324,.308,.064,M.dark)
  plaque(b,u,1.187,z+.364,0,1.135,.198,a.sign('自動打鐘機','#2a312a','#e8cd8b',303,67,'Ming',.147),M.brass)
  for(let i=0;i<7;i++){
    const xx=u+(i-3)*.14
    b.box(xx,.994,z+.35,.13,.134,.171,ivory,0,.261)
    b.box(xx,1.051,z+.422,.029,.027,.026,i===3?M.amber:M.black)
  }
  for(let s of [-1,1])b.rod([u+s*.669,1.02,z+.309],[u+s*.669,1.02,z+.4],.065,brass,16)
  block(w,u,0,z,2.023,1.332,1.032)
  w.clue('chimes',u,1.102,z+.448,.653,{range:2.408})
  lamp(w,b,id,u+.581,1.339,z-.054,2.827)
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const xx=x-2.837+i*1.362+w.r.range(-.182,.145),zz=-3.327+j*1.301
    stool(b,xx,.01,zz,rr()*.517)
    block(w,xx,0,zz,.394,.512,.395)
    if((i+j)%3!==0){
      b.cyl(xx,.058,zz-.552,.188,.047,M.dark)
      b.cyl(xx,.577,zz-.552,.013,1.059,M.steel)
      b.box(xx,1.17,zz-.556,.554,.394,.035,M.iron,0,-.322)
      if(rr()>.26)b.face(xx,1.176,zz-.533,.459,.303,sheetMusic(a),0,-.322)
      b.box(xx,.978,zz-.439,.562,.039,.138,M.dark)
      block(w,xx,0,zz-.554,.347,1.114,.225)
    }
  }
  cupboard(b,x+5.317,0,-5.581,4.624,2.224,.622,-half,M.old,6)
  block(w,x+5.317,0,-5.581,.639,2.261,4.676)
  for(let i=0;i<3;i++){
    const zz=-6.004+i*.828
    b.cyl(x-5.038,.839,zz,.257,1.238,M.oak,13,.154)
    b.cyl(x-5.038,1.487,zz,.209,.066,M.linen,13)
    b.cyl(x-5.038,.184,zz,.267,.091,M.iron,13)
    for(let j=0;j<8;j++)b.rod([x-5.038+.249*Math.cos(j*pi/4),.219,zz+.249*Math.sin(j*pi/4)],[x-5.038+.189*Math.cos(j*pi/4),1.48,zz+.189*Math.sin(j*pi/4)],.011,M.cream,5)
  }
  block(w,x-5.026,0,-5.171,.624,1.454,2.326)
  b.face(x-5.908,1.942,-2.829,.948,1.292,printed(a,'music'),half)
  paSpeaker(b,x-5.74,2.927,-7.269,half)
  fan(w,b,id,x,3.807,-3.993,.398)
  fluorescent(w,b,id,x-2.145,3.436,-4.573,half,4.267,{color:[.9,.804,.578],tint:0xfff2bc,base:.649})
  fluorescent(w,b,id,x+2.338,3.456,-3.576,half,1.513,{base:.094})
  w.renderer.lamp(id,x-2.693,2.075,-8.566,moon,3.762,{kind:'window'})
}
function deck(w,b,x,y,z,ry=0){
  b.at(x,y,z,ry,()=>{
    b.box(0,.259,0,1.658,.518,.721,bakelite)
    b.box(0,.273,.346,1.561,.452,.086,M.aluminum)
    b.box(-.356,.309,.4,.64,.247,.034,M.black)
    b.box(-.356,.328,.423,.49,.153,.031,M.glassDark)
    for(let s of [-1,1]){
      b.rod([-.356+s*.143,.333,.436],[-.356+s*.143,.333,.46],.049,ivory,14)
      b.rod([-.356+s*.143,.333,.459],[-.356+s*.143,.333,.469],.023,M.iron,7)
      b.box(.382+s*.159,.344,.401,.269,.14,.037,M.dark)
      b.box(.382+s*.159,.348,.426,.239,.117,.019,lampGold)
      for(let j=0;j<11;j++)b.box(.382+s*.159+(j-5)*.02,.374,.439,.005,.034,.005,j<8?M.black:M.red)
      b.box(.381+s*.159,.342,.443,.006,.073,.006,M.red,0,0,.22*s)
    }
    for(let i=0;i<6;i++)b.box(-.619+i*.107,.114,.43,.094,.084,.102,i===5?M.red:body)
    for(let j=0;j<3;j++)b.rod([.094+.212*j,.15,.39],[.094+.212*j,.15,.475],.065,M.dark,15)
    b.box(.686,.146,.396,.057,.028,.032,M.redLight)
  })
}
function radio(w,r,b){
  const {x,y,id}=r,a=w.art
  const u=x-.396,z=-5.151
  b.box(u,y+.786,z,6.172,.097,1.725,M.wood)
  b.box(u,y+.389,z-.592,6.117,.777,.341,M.walnut)
  for(let s of [-1,1]){
    b.box(u+s*2.636,y+.427,z,.788,.806,1.596,M.old)
    b.box(u+s*2.636,y+.403,z+.81,.743,.639,.038,M.door)
    b.box(u+s*2.636,y+.648,z+.859,.185,.038,.07,M.brass)
  }
  block(w,u,y,z,6.194,.827,1.764)
  deck(w,b,u+.656,y+.836,z+.263)
  w.clue('deck',u+.656,y+1.141,z+.774,.629,{range:2.523})
  b.at(u-1.288,y+.964,z+.037,0,()=>{
    b.box(0,0,0,1.91,.247,1.473,M.iron)
    b.box(0,.132,0,1.877,.039,1.418,M.dark)
    for(let i=0;i<12;i++){
      const xx=(i-5.5)*.141
      b.box(xx,.159,.371,.031,.013,.541,bakelite)
      b.box(xx,.187,w.r.range(.184,.573),.098,.041,.093,i%3?ivory:M.red)
      for(let j=0;j<4;j++)b.cyl(xx,.184,-.572+j*.161,.037,.064,[M.red,M.iron,body,M.brass][j],10)
      b.box(xx,.166,.032,.06,.022,.03,i%4?M.amber:M.greenLight)
    }
    for(let s of [-1,1])b.box(s*.956,0,0,.076,.288,1.497,mahogany)
  },.126)
  b.cyl(u+1.754,y+.882,z+.577,.173,.126,M.black,16)
  b.cable([[u+1.754,y+.942,z+.577],[u+1.724,y+1.251,z+.562],[u+1.64,y+1.393,z+.579],[u+1.62,y+1.456,z+.737]],.021,M.steel)
  b.rod([u+1.62,y+1.455,z+.714],[u+1.62,y+1.497,z+.958],.045,M.black,12,.073)
  b.ball(u+1.62,y+1.493,z+.956,.077,.077,.082,M.steel)
  w.space.interact('mic',u+1.62,y+1.49,z+.926,.164)
  documentAt(w,b,'erase',u+2.465,y+.837,z+.345,.073)
  for(let s of [-1,1]){
    const xx=u+s*2.579
    b.box(xx,y+1.333,z-.331,.654,.987,.575,darkWood)
    for(let j=0;j<2;j++){
      b.rod([xx,y+1.148+j*.453,z-.043],[xx,y+1.148+j*.453,z+.011],j?.146:.224,M.black,24)
      b.rod([xx,y+1.148+j*.453,z+.015],[xx,y+1.148+j*.453,z+.045],j?.061:.108,M.iron,16)
    }
  }
  // An old two-track reel machine behind the desk.
  b.box(x,y+1.107,-8.18,5.934,2.146,.685,M.old)
  for(let i=-2;i<=2;i++){
    const xx=x+i*1.112
    b.box(xx,y+1.272,-7.776,1.028,1.468,.214,M.iron)
    for(let s of [-1,1]){
      const hx=xx+s*.242
      b.rod([hx,y+1.633,-7.669],[hx,y+1.633,-7.619],.217,M.aluminum,24)
      for(let j=0;j<5;j++){
        const ax=hx+.121*Math.cos(j*1.2566),yy=y+1.633+.121*Math.sin(j*1.2566)
        b.rod([ax,yy,-7.62],[ax,yy,-7.61],.059,M.dark,9)
      }
      b.rod([hx,y+1.633,-7.61],[hx,y+1.633,-7.577],.035,M.cream,9)
      b.box(hx,y+.887,-7.629,.306,.138,.098,lampGold)
    }
    for(let j=0;j<6;j++)b.box(xx-.341+j*.136,y+1.139,-7.646,.068,.079,.119,j===0?M.red:body)
  }
  block(w,x,y,-8.135,5.931,2.181,1.046)
  for(let i=0;i<3;i++){
    shelf(w,b,x-5.403,y,-2.047-i*2.173,2.123,2.556,.51,half,(h,j)=>{
      for(let z=-1;z<=1;z++)records(b,z*.609,h,0,w.r)
    },M.iron,5)
  }
  const onAir=a.sign('播 音 中','#a12417','#ffefc4',335,99,'Ming',1.43)
  plaque(b,x,y+2.674,-8.344,0,2.196,.506,onAir,M.dark)
  w.renderer.lamp(id,x,y+2.672,-7.989,[1,.065,.025],2.269,{kind:'air'})
  w.renderer.halo(x,y+2.67,-8.18,2.893,1.48,0xff4632,.364)
  noticeboard(w,b,x+5.792,y+1.921,-4.447,-half,2.924,1.71,['radio','schedule'],'值 勤 表')
  clock(b,a,x+5.791,y+2.687,-6.547,-half,.227)
  studentChair(b,x-2.427,y,-3.451,-half+.268,w.r)
  block(w,x-2.427,y,-3.451,.41,.865,.456)
  lamp(w,b,id,x+1.082,y+.848,z-.514,2.385)
  fluorescent(w,b,id,x-.396,y+3.442,-3.723,0,4.047,{base:.287,unstable:true})
  fluorescent(w,b,id,x+3.716,y+3.449,-6.764,half,2.125,{base:.041})
  w.renderer.lamp(id,x-1.345,y+1.643,z+.719,[.22,.728,.566],.749,{kind:'console'})
  paSpeaker(b,x-5.761,y+3.003,-6.788,half)
}
export function interiors(w,r){
  const b=w.batch(r.id)
  const build=({staff,store:storage,clinic,radio,library,music,wc})[r.id]
  build(w,r,b)
  b.finish({cull:32})
}

