import * as T from 'three'
import {paint,seal,type,paper} from './art.js'
import {M,pi,half} from './fixtures.js'
import {random,clamp,area} from './space.js'
const silhouette=paint(0x101615,'cloth',.57,.21,.009)
const web=paint(0x192222,'cloth',.43,.183,.015)
const edge=paint(0x303331,'cloth',.43,.24,.014)
const skin=paint(0xa0a496,'plaster',.64,.73,.026)
const hair=paint(0x101213,'wood',.39,.43,.007)
const white=paint(0xc3c6b7,'cloth',.47,.8,.092)
const sailor=paint(0x283333,'cloth',.52,.91,.026)
const skirt=paint(0x182125,'cloth',.66,.72,.009)
const shoes=paint(0x131514,'rubber',.31,.25,.014)
const redThread=paint(0xa53923,'cloth',.22,.89,.135)
const tip=paint(0x7b7c72,'metal',.56,.19)
const tassel=paint(0x70695b,'cloth',.35,.73,.023)
function double(b,points,m){b.polygon(points,m);b.polygon(points,m,true)}
export function umbrella(b,R=.825,torn=false){
  const r=random(847)
  const point=(i,f,t)=>{
    const a=(i+f)*pi/5
    const wave=Math.sin(f*pi)
    const rad=R*t*(1-.048*wave*t)
    const y=R*(.531*(1-t*t)-wave*.056*t*t)
    return [Math.sin(a)*rad,y,Math.cos(a)*rad]
  }
  for(let i=0;i<10;i++){
    for(let j=0;j<4;j++){
      const f=j/4
      for(let k=0;k<5;k++){
        if(torn&&i===4&&j===2&&k>2)continue
        const v=k/5
        const points=[point(i,f,v),point(i,f+.25,v),point(i,f+.25,v+.2),point(i,f,v+.2)]
        if(!k)points.shift()
        double(b,points,i%3===0?web:silhouette)
      }
      b.rod(point(i,f,1),point(i,f+.25,1),.0055,edge,5)
    }
    for(let k=0;k<5;k++){
      const a=point(i,0,k/5),p=point(i,0,(k+1)/5)
      b.rod(a,p,.006,M.dark,5)
    }
    b.rod([0,.069,0],point(i,0,.688),.0047,tip,4)
    const end=point(i,0,1)
    b.rod(end,[end[0]*1.021,end[1]-.016,end[2]*1.02],.008,tip,5)
    if(torn&&(i===4||i===6||i===7||i===1||i===2)){
      const l=r.range(.237,.786)
      b.cable([end,[end[0],-l*.67,end[2]+.019],[end[0]+.014,-l,end[2]+.041]],.004,i===2?redThread:tassel,4)
      b.box(end[0]+.006,-l-.07,end[2]+.045,.043,.143,.007,i===2?M.paper:tassel,i*pi/5+.631,0,-.058)
    }
  }
  b.cyl(0,-.087,0,.012,1.154,M.iron,9)
  b.cyl(0,R*.529+.049,0,.018,.145,M.iron,9,.008)
  b.cyl(0,.074,0,.031,.086,tip,9)
  b.cyl(0,-.576,0,.022,.212,M.walnut,9)
  for(let i=0;i<8;i++){
    const a=i*pi/8
    b.rod([.064*(1-Math.cos(a)),-.669-.065*Math.sin(a),0],[.064*(1-Math.cos(a+pi/8)),-.669-.065*Math.sin(a+pi/8),0],.018,M.walnut,6)
  }
}
function blouse(b){
  b.cyl(0,1.186,0,.165,.411,white,16,.207)
  b.ball(0,1.391,-.009,.233,.116,.177,white,18,10)
  b.cyl(0,1.479,-.014,.079,.152,skin,12)
  b.cyl(0,1.457,0,.143,.059,sailor,15,.103)
  for(let s of [-1,1]){
    b.at(s*.205,1.35,0,0,()=>{
      b.cyl(0,-.052,0,.096,.184,white,11,.063)
      b.cyl(0,-.145,0,.096,.041,sailor,11,.084)
      b.ball(0,.022,0,.084,.084,.087,white,9,7)
    },.08,s*.236)
    b.rod([s*.105,1.47,.132],[0,1.283,.211],.022,sailor)
    b.rod([s*.064,1.246,.151],[s*.079,1.021,.124],.005,M.cream,5)
  }
  b.box(-.094,1.316,.182,.105,.034,.014,M.border,-.44)
  for(let i=0;i<4;i++)b.box(-.13+i*.021,1.318,.168+i*.009,.008,.014,.006,M.linen)
  for(let i=0;i<4;i++)b.cyl(0,1.238-i*.061,.192-i*.004,.007,.013,tip,5)
  b.cyl(0,.987,0,.195,.07,sailor,16,.178)
  b.cyl(0,.748,0,.297,.476,skirt,22,.187)
  for(let i=0;i<22;i++)b.at(0,0,0,i*pi/11,()=>{
    b.box(0,.746,.236,.067,.483,.027,i%3?skirt:sailor,.11,-.23)
  })
}
export class Figure{
  constructor(w){
    this.world=w
    this.root=new T.Group()
    w.scene.add(this.root)
    this.root.visible=false
    w.renderer.zone('visitor',[.087,.109,.112])
    const part=(x,y,z,make,parent=this.root)=>{
      const b=w.batch('visitor')
      make(b)
      const mesh=b.finish({static:false,parent})
      mesh.position.set(x,y,z)
      return mesh
    }
    this.body=part(0,0,0,blouse)
    this.head=part(0,1.488,.013,b=>{
      b.ball(0,.146,.024,.126,.17,.131,skin,14,9)
      b.ball(0,.205,0,.156,.151,.148,hair,15,9)
      b.ball(0,-.041,-.096,.186,.367,.083,hair,13,10)
      const r=random(572)
      for(let i=0;i<23;i++){
        const a=(i/22)*4.345+.945
        const x=.123*Math.sin(a),z=.125*Math.cos(a)
        const L=r.range(.139,.474)
        b.rod([x,.254,z],[1.27*x,-L,1.23*z-.026],r.range(.016,.038),hair,6,.003)
      }
      for(let i=0;i<9;i++)b.rod([-.087+i*.021,.24,.133],[-.107+i*.021,r.range(.008,.176),.151],.015,hair,5,.003)
      b.box(0,.126,.157,.116,.317,.012,M.paper,0,0,.039)
      const tag=w.art.label('無名',104,270,(c,W,H,r)=>{
        paper(c,W,H,r,'#d1cbac')
        type(c,'缺',W/2,57,66,'#63291e')
        type(c,'席',W/2,136,66,'#63291e')
        seal(c,'霧川校印',52,221,34)
      },{glow:.124})
      b.face(0,.125,.165,.115,.312,tag,0,0,.039)
      b.box(0,.271,.171,.022,.012,.006,brassColor)
    },this.body)
    this.umbrella=part(-.287,1.711,.228,b=>umbrella(b,.838,true),this.body)
    this.arm=part(.226,1.278,0,b=>{
      b.rod([.02,0,0],[.069,-.301,.064],.045,skin,9,.041)
      b.rod([.069,-.297,.061],[.058,-.641,.074],.041,skin,9,.025)
      b.ball(.057,-.673,.082,.039,.077,.025,skin,9,5)
      for(let j=0;j<5;j++)b.rod([.029+j*.013,-.695,.091],[.034+j*.012,-.777-.028*Math.sin(j*.758),.107],.007,skin,6,.004)
      b.cyl(.06,-.588,.068,.032,.023,redThread,8)
    },this.body)
    part(0,0,0,b=>{
      b.rod([-.241,1.294,0],[-.313,1.041,.047],.051,skin,9,.039)
      b.rod([-.313,1.043,.047],[-.293,1.167,.203],.039,skin,9,.026)
      b.ball(-.294,1.17,.219,.049,.066,.056,skin,9,7)
      for(let i=0;i<4;i++)b.rod([-.323,1.132+i*.019,.221],[-.263,1.148+i*.017,.254],.011,skin,7)
    },this.body)
    this.legs=[-1,1].map(s=>part(s*.113,.543,0,b=>{
      b.rod([0,.045,0],[.012*s,-.293,-.015],.067,skin,9,.036)
      b.rod([.012*s,-.283,-.015],[.018*s,-.48,0],.047,M.linen,9,.034)
      b.rod([.012*s,-.292,-.015],[.011*s,-.257,-.014],.051,M.linen,9)
      b.ball(.013*s,-.481,.044,.067,.059,.129,shoes,10,6)
      b.box(.013*s,-.516,.053,.112,.026,.196,shoes)
    }))
    this.step=0;this.tilt=0
  }
  pose(p,yaw,t,delta,speed,watching,mirror=false){
    const g=this.root
    this.world.renderer.common.visitor.value.set(p.x,p.y,p.z,mirror?-1:1)
    if(!g.visible||this.mirror!==mirror){
      this.mirror=mirror
      g.traverse(a=>{
        if(!a.isMesh)return
        a.layers.set(mirror?3:0)
        if(!mirror)a.layers.enable(2)
      })
      g.visible=true
    }
    this.step+=delta*speed*3.6
    g.position.set(p.x,p.y,p.z);g.rotation.y=yaw
    this.body.position.y=.011*Math.sin(1.93*t)+.021*Math.sin(this.step*2)
    this.body.rotation.z=.034*Math.sin(t*.73)-.056
    this.body.rotation.x=watching?.087:.174
    this.tilt+=(Number(watching)-this.tilt)*Math.min(1,delta*2.3)
    this.head.rotation.z=-.19-this.tilt*.559+Math.sin(t*2.12)*.047
    this.head.rotation.x=.311-.52*this.tilt
    this.head.rotation.y=.16*Math.sin(t*.92)
    this.arm.rotation.x=.136+Math.sin(this.step)*.127
    this.umbrella.rotation.set(-.126-.034*this.tilt,.065*t,.041+Math.sin(t*.826)*.035,'ZXY')
    this.umbrella.position.set(-.316,1.778+.016*Math.sin(t*.96),.139)
    this.legs.forEach((leg,i)=>{
      const t=this.step+pi*i
      leg.rotation.x=clamp(speed,0,1.3)*.39*Math.sin(t)
      leg.position.y=.543+Math.max(0,Math.cos(t))*.041*clamp(speed)
    })
    const zone=area(p)
    const key=zone==='high'||zone==='low'?'walk'+(p.y>2?1:0)+'-'+clamp(Math.floor((p.x+36)/12),0,5):zone
    const material=(this.world.renderer.zones.get(key)||this.world.renderer.zone('visitor')).material
    if(this.material!==material){
      this.material=material
      g.traverse(a=>{if(a.isMesh)a.material=material})
    }
  }
  hide(){this.root.visible=false;this.world.renderer.common.visitor.value.w=0}
}
const brassColor=paint(0xb89857,'metal',.28,.38)

