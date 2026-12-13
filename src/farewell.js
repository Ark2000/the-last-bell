import {paint, paper, type} from './art.js'
import {M, pi, plaque, frame} from './fixtures.js'

const black=paint(0x111920,'cloth',.62,.17)
const blue=paint(0x335661,'cloth',.48,.23)
const violet=paint(0x162329,'cloth',.73,.28)
const raincoat=paint(0xb6ac70,'cloth',.51,.19)
const fold=paint(0x797850,'cloth',.36,.27)
const foil=paint(0xb7ac8c,'metal',.24,.39)
const lampWhite=paint(0xffedb6,'flat',1,.22,3.12)
const green=paint(0x346355,'paint',1.52,.49)
const strip=paint(0xc89c47,'paint',1.47,.48)
const asphalt=paint(0x757971,'pavement',1.77,.61)

function closedUmbrella(b,ochre){
  const dark=ochre?fold:violet,light=ochre?raincoat:black
  const handle=ochre?M.iron:M.walnut
  b.cyl(0,.461,0,.012,.901,M.aluminum,10)
  b.cyl(0,.037,0,.009,.071,M.dark,10,.014)
  b.cyl(0,.404,0,.021,.643,light,16,.088)
  b.cyl(0,.733,0,.087,.051,dark,16,.021)
  for(let i=0;i<13;i++)b.at(0,0,0,i*2*pi/13,()=>{
    const a=[-.012,.091,.016],left=[-.026,.705,.073],edge=[.007,.706+Math.cos(i)*.026,.114],right=[.02,.691,.071]
    for(const rev of [false,true]){
      b.polygon([a,edge,left],i%3?light:dark,rev)
      b.polygon([a,right,edge],dark,rev)
    }
    b.rod(a,edge,.0016,M.steel,3)
  })
  b.cyl(0,.421,0,.065,.036,ochre?M.leather:blue,16)
  b.ball(0,.422,.066,.006,.006,.005,M.brass)
  b.cyl(0,.845,0,.021,.156,handle,10)
  for(let i=0;i<12;i++){
    const a=i*pi/12,beta=a+pi/12
    b.rod([.058*(1-Math.cos(a)),.92+.058*Math.sin(a),0],[.058*(1-Math.cos(beta)),.92+.058*Math.sin(beta),0],.019,handle,8)
  }
  b.ball(.116,.919,0,.019,.019,.019,handle)
}

// The road beyond the entry hall is visible through the ironwork long
// before the last roll call. The bench is empty until the tape is restored.
export function busStop(w,b){
  const x=.17,z=-16.908
  b.box(0,.038,-19.021,70,.161,4.713,asphalt)
  for(let i=-12;i<=12;i++){
    b.box(i*1.24,.064,-16.614,1.23,.213,.188,i%2?M.cream:M.red)
    b.flat(i*3.6,-.034,-12.124,1.638,.085,M.white)
  }
  b.flat(0,-.036,-16.16,64,.109,strip)
  b.flat(0,-.036,-9.438,64,.11,strip)
  for(let i=0;i<10;i++)b.flat(-5.638,-.03,-9.911-i*.647,2.361,.352,M.white)
  b.at(x,.12,z,0,()=>{
    for(let s of [-1,1]){
      b.box(1.38*s,1.126,-.76,.086,2.293,.086,green)
      b.box(1.38*s,.128,-.76,.177,.256,.177,M.iron)
      b.rod([1.38*s,1.799,-.756],[1.38*s,2.209,-.076],.031,green,8)
      b.box(1.38*s,2.234,-.443,.075,.114,1.521,green)
      b.box(.946*s,.215,-.416,.1,.423,.446,green)
      b.box(.946*s,.621,-.624,.094,.743,.067,green,0,-.096)
    }
    b.box(0,2.311,-.451,3.266,.112,1.619,M.green)
    b.box(0,2.216,.343,3.292,.202,.113,green)
    b.box(0,2.151,-.185,1.231,.12,.183,M.iron)
    b.box(0,2.072,-.19,1.157,.042,.129,lampWhite)
    for(let i=0;i<5;i++)b.box(0,.452,-.208-i*.096,2.438,.062,.087,M.oak)
    for(let i=0;i<3;i++)b.box(0,.624+.144*i,-.61-i*.021,2.438,.108,.063,M.old,0,-.113)
    b.box(0,1.496,-.79,2.764,1.372,.11,M.door)
    const sign=w.art.sign('霧川高中　校車候車處','#1c4338','#f1e6c4',512,83,'Ming',.07)
    plaque(b,0,1.818,-.718,0,2.412,.385,sign,M.iron)
    const timetable=w.art.label('行車時刻',536,225,(c,W,H,r)=>{
      paper(c,W,H,r,'#dfd7b6')
      type(c,'霧 川 客 運　／　行 車 時 刻 表',W*.5,27,25,'#5e2820')
      for(let j=0;j<4;j++){
        const y=57+39*j
        c.fillStyle='#6c796e';c.fillRect(11,y,W-22,1.9)
        type(c,['平　日','星期六','例假日','加　班'][j],61,y+17,21,'#293d37')
        type(c,['06:30    07:05    16:30    17:10    21:45','06:30    07:05    12:00    18:10    21:10','07:05    12:00    17:00    18:45    20:20','暑期輔導另行公告　　逾時不候'][j],310,y+17,19,'#343227')
      }
    })
    plaque(b,-.512,1.297,-.698,0,1.162,.488,timetable)
    b.box(.745,1.321,-.701,.942,.469,.023,M.card)
    frame(b,.745,1.32,-.676,.948,.471,.017,.02,M.oak)
    for(let i=0;i<4;i++)b.face(.429+i*.195,1.313+Math.sin(i)*.052,-.682+i*.002,.181,.254,i===2?M.tape:M.paper,0,0,.053*i-.083)
    b.cyl(-1.928,1.231,-.345,.041,2.431,M.steel)
    b.cyl(-1.928,.079,-.345,.196,.184,M.iron,12,.135)
    b.rod([-1.928,2.211,-.403],[-1.928,2.211,-.269],.345,M.cream,32)
    b.ring(-1.928,2.211,-.25,.318,.021,M.red,32,pi/2)
    b.face(-1.928,2.228,-.247,.463,.206,w.art.sign('招呼站','#e0ddc0','#a63429',216,92,'Ming',.128,false))
    b.box(-1.924,1.486,-.291,.462,.655,.063,M.white)
    plaque(b,-1.924,1.489,-.242,0,.388,.587,w.art.vertical('往霧川車站','#184539','#fbf6db',90,265),M.iron)
  })
  w.stopLamp=w.renderer.lamp('court',x,2.024,z-.071,[1,.676,.321],5.562,{kind:'stop',shadow:true})
  w.renderer.halo(x,2.117,z-.199,2.356,.932,0xffbf77,.36,w.stopLamp)
  const pair=w.batch('court')
  // Their handles meet even though the bases are a step apart.
  pair.at(x-.247,.125,z+.086,-.06,()=>closedUmbrella(pair,false),-.215,-.13)
  pair.at(x+.277,.125,z+.087,pi+.054,()=>closedUmbrella(pair,true),.224,-.193)
  const note=w.art.sign('３２','#d1c7a8','#892921',89,56,'Pen',.082,false)
  pair.box(x-.175,.748,z+.077,.116,.084,.004,M.paper,0,0,.079)
  pair.face(x-.175,.748,z+.08,.113,.079,note,0,0,.079)
  pair.rod([x-.166,.796,z+.023],[x-.131,.898,z-.087],.004,M.red)
  w.pair=pair.finish({static:false})
  w.pair.visible=false
}

