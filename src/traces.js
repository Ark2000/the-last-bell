import * as T from 'three/webgpu'
import {
  Fn,
  instancedBufferAttribute,
  texture,
  uv,
  positionLocal,
  cameraViewMatrix,
  vec2,
  vec3,
  vec4,
  float,
  sin,
  cos,
  max,
  mix,
  step,
  smoothstep,
} from 'three/tsl'
import {canvas,type} from './art.js'
import {random} from './space.js'

// Water left by the visitor is drawn in one instanced pass. Each shoe print
// keeps its own time and orientation after the visitor disappears.
function sole(){
  const c=canvas(128,256),r=random(436)
  c.fillStyle='white'
  c.beginPath()
  c.moveTo(49,15)
  c.bezierCurveTo(19,19,18,71,33,123)
  c.bezierCurveTo(47,159,36,178,40,208)
  c.bezierCurveTo(41,240,87,248,96,213)
  c.bezierCurveTo(102,184,86,146,96,117)
  c.bezierCurveTo(121,40,91,9,49,15)
  c.fill()
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<14;j++){
    c.fillStyle='rgba(0,0,0,'+r.range(.28,.76)+')'
    c.fillRect(27,33+j*13,68,4)
  }
  c.fillRect(32,153,63,19)
  for(let i=0;i<1350;i++){
    c.fillStyle='rgba(0,0,0,'+r.range(0,.74)+')'
    c.fillRect(r()*128,r()*256,r()*9,r()*6)
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<59;i++){
    const x=r()*128,y=r()*256
    c.fillStyle='rgba(255,255,255,'+r.range(.23,.88)+')'
    c.beginPath();c.arc(x,y,r.range(.4,3.2),0,Math.PI*2);c.fill()
  }
  return new T.CanvasTexture(c.canvas)
}
export class Traces{
  constructor(w){
    const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(0.177, 0.327))
    this.N = g.instanceCount = 40
    this.position = new T.InstancedBufferAttribute(new Float32Array(this.N * 4), 4)
    this.birth = new T.InstancedBufferAttribute(new Float32Array(this.N * 2), 2)
    g.setAttribute('foot', this.position)
    g.setAttribute('born', this.birth)

    const aFoot = instancedBufferAttribute(this.position)
    const aBorn = instancedBufferAttribute(this.birth)
    const uTime = w.renderer.common.time
    const uSpot = w.renderer.common.flashlight
    const inkTex = sole()

    const worldPos = Fn(() => {
      const p = positionLocal.xy
      const fwd = vec2(sin(aFoot.w), cos(aFoot.w))
      const coord = aFoot.xz.add(fwd.mul(p.y)).add(vec2(fwd.y.negate(), fwd.x).mul(p.x))
      return vec3(coord.x, aFoot.y, coord.y)
    })

    const m = new T.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
    })
    m.positionNode = worldPos()
    m.colorNode = Fn(() => {
      const wp = worldPos()
      const vz = cameraViewMatrix.mul(vec4(wp, 1.0)).z.negate()
      const age = uTime.sub(aBorn.x)
      const a = smoothstep(0.0, 0.087, age)
        .mul(float(1.0).sub(smoothstep(15.0, 30.0, age)))
        .mul(float(1.0).sub(smoothstep(7.0, 13.0, vz)))
      const st = vec2(mix(float(1.0).sub(uv().x), uv().x, step(0.0, aBorn.y)), uv().y)
      const wet = texture(inkTex, st).a
      const edge = max(float(0.0), texture(inkTex, st.add(vec2(0.023, 0.016))).a.sub(wet.mul(0.88)))
      const col = vec3(0.012, 0.018, 0.017).add(vec3(0.136, 0.181, 0.19).mul(edge).mul(uSpot.add(0.42)))
      return vec4(col, a.mul(wet.mul(0.62).add(edge.mul(0.55))))
    })()
    this.mesh = new T.Mesh(g, m)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
    w.scene.add(this.mesh)
    this.clear()
  }
  clear(){
    this.birth.array.fill(-60);this.birth.needsUpdate=true
    this.i=0;this.mesh.visible=false;this.expires=0
  }
  mark(p,yaw,time){
    // Only horizontal, sheltered floor can retain water.
    if(p.z>3.48||Math.abs(p.x)>30&&p.z<-.45)return
    const i=this.i,s=i%2?1:-1
    const x=p.x+s*.102*Math.cos(yaw),z=p.z-s*.102*Math.sin(yaw)
    this.position.setXYZW(i,x,p.y+.009,z,yaw+s*.086)
    this.birth.setXY(i,time,s)
    this.position.needsUpdate=this.birth.needsUpdate=true
    this.i=(i+1)%this.N
    this.mesh.visible=true;this.expires=time+30
  }
}

// A student from the next class described this mark in her note. The pane
// stays blank on the first walk down the gallery.
export function handprint(w){
  const c=canvas(512,512),r=random(721)
  c.fillStyle='#d6ddce'
  c.translate(0,24)
  function smudge(x,y,w,h,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
  }
  c.save()
  c.translate(137,225);c.rotate(-.24)
  c.globalAlpha=.4
  c.filter='blur(4px)'
  smudge(3,12,48,49)
  c.filter='none';c.globalAlpha=.48
  smudge(12,18,27,40,-.16);smudge(-19,19,17,36,-.45);smudge(-2,-9,42,19)
  for(const [x,y,dx,dy] of [[-35,-20,-16,-55],[-16,-28,-8,-73],[5,-32,2,-82],[31,-23,9,-73],[38,17,32,-40]]){
    for(let j=0;j<4;j++)smudge(x+dx*j/3,y+dy*j/3,8+j*.4,11.7,Math.atan2(dx,-dy))
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<1358;i++){
    c.globalAlpha=r.range(.08,.56)
    smudge(r.range(-82,82),r.range(-123,69),r.range(.3,2.1),r.range(.3,4.1))
  }
  c.restore()
  c.globalAlpha=.58
  c.save();c.translate(334,187);c.rotate(.128)
  type(c,'等',0,0,224,'#d6ddce','Pen')
  c.restore()
  for(let i=0;i<36;i++){
    const x=r.range(82,444),y=r.range(209,278)
    const h=r.range(9,121)
    c.globalAlpha=r.range(.08,.31)
    c.fillRect(x,y,r.range(.6,2.1),h)
    smudge(x+1,y+h,1.77,3.54)
  }
  const tex=new T.CanvasTexture(c.canvas)
  const pane=new T.Mesh(new T.PlaneGeometry(.829,.879),new T.MeshBasicMaterial({
    map:tex,transparent:true,opacity:.63,side:T.DoubleSide,depthWrite:false
  }))
  pane.position.set(.516,5.761,.047);pane.renderOrder=3
  w.scene.add(pane);pane.visible=false
  const mark=w.space.interact('handprint',.532,5.81,.052,.313,{range:2.04,hidden:true})
  return {pane,mark}
}
