import * as T from 'three'
import {paint} from './art.js'
const COLORS=new Map()
function mat(m){
  if(typeof m=='object')return m
  if(!COLORS.has(m))COLORS.set(m,paint(m))
  return COLORS.get(m)
}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const X=V(1),Y=V(0,1),Z=V(0,0,1)
const PI=Math.PI, half=PI/2
const trans=new T.Matrix4(),rot=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ'),one=V(1,1,1)
const p=V(),n=V()
const directions=[
  // normal, right, up (in right handed object coordinates)
  [[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]],
  [[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],
  [[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]]
]
const uvquad=[[0,0],[1,0],[1,1],[0,1]]
// A material id, tint and two parameters travel with each vertex. The entire
// contents of a schoolroom can then share one draw, including all its lettering.
export class Batch{
  constructor(world,zone){
    this.world=world;this.zone=zone
    this.pos=[];this.norm=[];this.uv=[];this.tint=[];this.attrs=[];this.idx=[]
    this.matrix=new T.Matrix4()
    this.offset=0
  }
  at(x,y,z,ry,callback,rx=0,rz=0){
    const old=this.matrix
    trans.compose(p.set(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz,'YXZ')),one)
    this.matrix=new T.Matrix4().multiplyMatrices(old,trans)
    callback(this);this.matrix=old
  }
  vertex(x,y,z,nx,ny,nz,u,v,m){
    p.set(x,y,z).applyMatrix4(this.matrix)
    n.set(nx,ny,nz).transformDirection(this.matrix)
    this.pos.push(p.x,p.y,p.z)
    this.norm.push(n.x,n.y,n.z)
    if(m.rect)this.uv.push(m.rect[0]+u*m.rect[2],m.rect[1]+v*m.rect[3])
    else this.uv.push(u,v)
    this.tint.push(m.rgb>>16&255,m.rgb>>8&255,m.rgb&255)
    this.attrs.push(m.t,m.rough,m.glow,m.lamp?.index??-1)
  }
  quadIndices(){
    const s=this.offset
    this.idx.push(s,s+1,s+2,s,s+2,s+3);this.offset+=4
  }
  box(x,y,z,w,h,d,material,ry=0,rx=0,rz=0){
    if(ry||rx||rz){this.at(x,y,z,ry,()=>this.box(0,0,0,w,h,d,material),rx,rz);return}
    const m=mat(material)
    const off=m.rect?0:Math.sin(x*12.6+y*14.7+z*31.17)*2
    for(let k=0;k<6;k++){
      const [a,b,c]=directions[k]
      const uScale=m.rect?1:(k===2||k===3?d:w)/m.size
      const vScale=m.rect?1:(k>=4?d:h)/m.size
      for(const [u,v] of uvquad){
        const su=u-.5,sv=v-.5
        this.vertex(x+(a[0]*.5+b[0]*su+c[0]*sv)*w,y+(a[1]*.5+b[1]*su+c[1]*sv)*h,z+(a[2]*.5+b[2]*su+c[2]*sv)*d,...a,off+u*uScale,off+v*vScale,m)
      }
      this.quadIndices()
    }
  }
  face(x,y,z,w,h,material,ry=0,rx=0,rz=0){
    const m=mat(material)
    this.at(x,y,z,ry,()=>{
      for(const [u,v] of uvquad)this.vertex((u-.5)*w,(v-.5)*h,0,0,0,1,m.rect?u:u*w/m.size,m.rect?v:v*h/m.size,m)
      this.quadIndices()
    },rx,rz)
  }
  flat(x,y,z,w,d,m,ry=0){this.face(x,y,z,w,d,m,ry,-half)}
  polygon(positions,material,flip=false){
    const m=mat(material)
    const points=positions.map(v=>V(...v))
    const norm=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize()
    if(flip)norm.negate()
    const s=this.offset
    points.forEach((v,i)=>{
      const [u,t]=uvquad[i%4]
      this.vertex(v.x,v.y,v.z,norm.x,norm.y,norm.z,u,t,m)
      if(i>1)this.idx.push(s,s+i-(flip?0:1),s+i-(flip?1:0))
      this.offset++
    })
  }
  // Cylinders, tapered tubes and bevelled rims with a stable local frame.
  rod(a,b,r,material,sides=8,r2=r,cap=true){
    const m=mat(material)
    const ab=V(...b).sub(V(...a)),h=ab.length()
    if(h<.00001)return
    ab.divideScalar(h)
    const i=V().crossVectors(ab,Math.abs(ab.y)>.91?Z:Y).normalize()
    const j=V().crossVectors(ab,i)
    const slope=(r-r2)/h
    const radial=(k)=>i.clone().multiplyScalar(Math.cos(2*PI*k/sides)).addScaledVector(j,Math.sin(2*PI*k/sides))
    const start=this.offset
    for(let k=0;k<=sides;k++){
      const v=radial(k),no=v.clone().addScaledVector(ab,slope).normalize()
      this.vertex(a[0]+v.x*r,a[1]+v.y*r,a[2]+v.z*r,no.x,no.y,no.z,k/sides,0,m)
      this.vertex(b[0]+v.x*r2,b[1]+v.y*r2,b[2]+v.z*r2,no.x,no.y,no.z,k/sides,m.rect?1:h/m.size,m)
      const u=start+2*k
      if(k<sides)this.idx.push(u,u+2,u+3,u,u+3,u+1)
    }
    this.offset+=2*sides+2
    if(cap)for(let t=0;t<2;t++){
      const center=t?b:a,rad=t?r2:r,s=this.offset,sign=t?1:-1
      if(rad<.0001)continue
      for(let k=0;k<sides;k++){
        const v=radial(k*sign)
        this.vertex(center[0]+v.x*rad,center[1]+v.y*rad,center[2]+v.z*rad,ab.x*sign,ab.y*sign,ab.z*sign,.5+.5*v.x,.5+.5*v.y,m)
        if(k>=2)this.idx.push(s,s+k-1,s+k)
        this.offset++
      }
    }
  }
  cyl(x,y,z,r,h,m,sides=12,r2=r){this.rod([x,y-h*.5,z],[x,y+h*.5,z],r,m,sides,r2)}
  ring(x,y,z,r,thick,m,seg=20,rx=0,rz=0){
    this.at(x,y,z,0,()=>{
      for(let k=0;k<seg;k++)this.rod([Math.cos(k*2*PI/seg)*r,0,Math.sin(k*2*PI/seg)*r],[Math.cos((k+1)*2*PI/seg)*r,0,Math.sin((k+1)*2*PI/seg)*r],thick,m,5,thick,false)
    },rx,rz)
  }
  ball(x,y,z,rx,ry,rz,material,sides=10,rings=7){
    const m=mat(material)
    for(let j=0;j<=rings;j++){
      const a=(j/rings-.5)*PI
      for(let i=0;i<=sides;i++){
        const b=i/sides*PI*2,nx=Math.cos(a)*Math.sin(b),ny=Math.sin(a),nz=Math.cos(a)*Math.cos(b)
        this.vertex(x+rx*nx,y+ry*ny,z+rz*nz,nx/rx,ny/ry,nz/rz,i/sides,j/rings,m)
        const u=this.offset++
        if(j<rings&&i<sides)this.idx.push(u,u+1,u+sides+2,u,u+sides+2,u+sides+1)
      }
    }
  }
  cable(points,r,m,sides=5){
    for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,m,sides,r,false)
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('shade',new T.Uint8BufferAttribute(this.tint,3,true))
    g.setAttribute('style',new T.Float32BufferAttribute(this.attrs,4))
    g.setIndex(this.idx);g.computeBoundingSphere()
    return g
  }
  finish(opts={}){
    if(!this.offset)return
    const g=this.geometry(),mesh=this.world.renderer.mesh(g,this.zone,opts)
    if(opts.parent)opts.parent.add(mesh)
    else this.world.scene.add(mesh)
    this.pos=this.norm=this.uv=this.tint=this.attrs=this.idx=null
    return mesh
  }
}

