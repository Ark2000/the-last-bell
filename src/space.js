import {SpatialWorld,MASK_ALL} from 'web-fps-engine'
import {NavGraph} from 'web-fps-engine/ai'
import {clamp,mix,ease,random} from './prng.js'
export {clamp,mix,ease,random}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const dist3=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
export const height=4
export const ROOMS=[
  {id:'clinic',name:'保健室',en:'Infirmary',code:'101',x:-24,y:0},
  {id:'staff',name:'教職員辦公室',en:'Faculty office',code:'102',x:-12,y:0},
  {id:'gate',name:'穿堂',en:'Entrance hall',code:'103',x:0,y:0},
  {id:'music',name:'音樂教室',en:'Music room',code:'104',x:12,y:0},
  {id:'store',name:'總務處庫房',en:'Maintenance',code:'105',x:24,y:0},
  {id:'radio',name:'廣播室',en:'PA studio',code:'201',x:-24,y:4},
  {id:'library',name:'圖書室',en:'Library',code:'202',x:-12,y:4},
  {id:'class',name:'二年乙班',en:'Class 2B',code:'203',x:0,y:4},
  {id:'other',name:'二年甲班',en:'Class 2A',code:'204',x:12,y:4},
  {id:'wc',name:'洗手間',en:'Washroom',code:'205',x:24,y:4}
]
export const names=Object.fromEntries(ROOMS.map(r=>[r.id,[r.name,r.en]]))
Object.assign(names,{east:['東側樓梯','East stairs'],west:['西側樓梯','West stairs'],court:['中庭球場','Courtyard'],stage:['司令台','Assembly dais'],low:['一樓走廊','Lower gallery'],high:['二樓走廊','Upper gallery']})
export function area({x,y,z}){
  if(z>27 && Math.abs(x)<9)return 'stage'
  if(z>3.5)return 'court'
  if(z>=-.05)return y>2?'high':'low'
  if(Math.abs(x)>30)return x>0?'east':'west'
  return ROOMS[clamp(Math.floor((x+30)/12),0,4)+(y>2?5:0)].id
}
export function ground(x,z,old){
  if(Math.abs(x)>30 && z<-.60){
    const v=clamp((-z-.6)/6)
    return Math.abs(x)<33?2*v:4-2*v
  }
  if(z>3.58)return Math.abs(x)<7.9&&z>28?Math.min(.36,(z-28)*.24):0
  return old>=2?4:0
}
export const spawn=()=>({x:.862,y:4,z:-4.527,yaw:Math.PI*.5,pitch:-.08})
// A uniform broad phase is shared by movement, visibility, selection, and the listener.
// The grid itself is the engine's SpatialWorld (2 m cells, same bucket order as before); Bell keeps its own
// narrow phase so doors, slabs, glass and the step rules behave exactly as they always have.
export class Space{
  constructor(){
    this.world=new SpatialWorld({cell:2})
    this.solids=[];this.doors=[];this.uses=[];this.switches={}
    this.tick=0;this.seen=new Uint32Array(1024);this.found=new Int32Array(1024)
  }
  block(x,y,z,w,h,d,extra={}){
    const b={x,y,z,w,h,d,minX:x-w*.5,maxX:x+w*.5,minY:y-h*.5,maxY:y+h*.5,minZ:z-d*.5,maxZ:z+d*.5,...extra}
    // Collider ids are dense and match the solids index.
    b.cid=this.world.addBox({x,y,z,w,h,d,mask:MASK_ALL})
    this.solids.push(b)
    if(this.seen.length<this.solids.length){const g=new Uint32Array(this.seen.length*2);g.set(this.seen);this.seen=g}
    return b
  }
  interact(id,x,y,z,r=.25,opts={}){
    const use={id,x,y,z,r,range:2.18,...opts}
    this.uses.push(use)
    return use
  }
  door(id,x,y,z,sign,room,open=false){
    const d={id:'door:'+id,x,y:y+1.16,z,r:.78,range:2.4,sign,room,t:open?1:0,open,base:y,width:1.54}
    d.solid=this.block(x,y+1.2,z,1.54,2.4,.115,{door:d,disabled:open})
    this.doors.push(d);this.uses.push(d)
    return d
  }
  updateDoors(dt,player){
    for(const d of this.doors){
      // Reverse a closing panel if someone is in the opening. Walking up
      // to a fully closed panel must never unlock it.
      if(!d.open&&d.t>0&&Math.abs(player.y-d.base)<.4&&Math.abs(player.z-d.z)<.45&&Math.abs(player.x-d.x)<1)d.open=true
      d.t=clamp(d.t+(d.open?1:-1)*dt*1.55)
      const f=ease(d.t)
      d.solid.disabled=d.t>.96
      d.solid.minX=d.x-.77+(d.sign>0?1.54*f:0)
      d.solid.maxX=d.x+.77-(d.sign<0?1.54*f:0)
      if(d.visual)d.visual.position.x=d.sign*1.54*f
      this.world.updateAABB(d.solid.cid,d.solid.minX,d.solid.maxX,d.solid.minZ,d.solid.maxZ)
    }
  }
  blocked(x,y,z,r=.24,nav=false,ignore){
    const ids=this.found,n=this.world.query(x,z,r,MASK_ALL,ids),solids=this.solids
    for(let q=0;q<n;q++){
      const b=solids[ids[q]]
      if(b.disabled||b===ignore||b.minY>=y+1.73||b.maxY<=y+.125||(nav&&b.door))continue
      const dx=Math.max(0,x-b.maxX,b.minX-x),dz=Math.max(0,z-b.maxZ,b.minZ-z)
      if(dx*dx+dz*dz<r*r)return b
    }
    return null
  }
  move(p,dx,dz,r=.24,nav=false){
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.085))
    for(let i=0;i<steps;i++){
      const x=p.x+dx/steps,z=p.z+dz/steps
      let y=ground(x,p.z,p.y)
      if(Math.abs(y-p.y)<.21&&!this.blocked(x,y,p.z,r,nav)){p.x=x;p.y=y}
      y=ground(p.x,z,p.y)
      if(Math.abs(y-p.y)<.21&&!this.blocked(p.x,y,z,r,nav)){p.z=z;p.y=y}
    }
  }
  // Slab intersection, with a short tolerance so papers resting on a solid desk are readable.
  clear(a,b,skip=null,forSight=false){
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))*.95)+1
    const k=++this.tick,ids=this.found,seen=this.seen,solids=this.solids
    const ix=1/(dx||1e-8),iy=1/(dy||1e-8),iz=1/(dz||1e-8),len=Math.hypot(dx,dy,dz)
    for(let s=0;s<=n;s++){
      const x=a.x+dx*s/n,z=a.z+dz*s/n
      // Samples are < 1.053 m apart, so ±0.56 boxes cover the whole segment.
      const m=this.world.query(x,z,.56,MASK_ALL,ids)
      for(let q=0;q<m;q++){
        const id=ids[q]
        if(seen[id]===k)continue;seen[id]=k
        const o=solids[id]
        if(o.disabled||o===skip||o.noRay||(forSight&&o.glass))continue
        const tx=(o.minX-a.x)*ix,ux=(o.maxX-a.x)*ix,ty=(o.minY-a.y)*iy,uy=(o.maxY-a.y)*iy,tz=(o.minZ-a.z)*iz,uz=(o.maxZ-a.z)*iz
        const t=Math.max(0,Math.min(tx,ux),Math.min(ty,uy),Math.min(tz,uz)),u=Math.min(1,Math.max(tx,ux),Math.max(ty,uy),Math.max(tz,uz))
        if(t<u&&t<.998&&((1-t)*len>(forSight?.03:.22)))return false
      }
    }
    if((a.y-4)*(b.y-4)<0&&Math.abs(dy)>.3){
      const f=(4-a.y)/dy,x=a.x+dx*f,z=a.z+dz*f
      if(z<=3.5&&(Math.abs(x)<30||z>-.6))return false
    }
    return true
  }
  focus(eye,dir,available=()=>true){
    let score=1e4,hit=null
    for(const u of this.uses){
      if(u.hidden||!available(u))continue
      const door=u.solid
      let x=u.x,y=u.y,z=u.z
      if(door){x+=u.sign*ease(u.t)*.71;y=clamp(eye.y+dir.y*1.35,u.base+.38,u.base+2.14)}
      if(u.span){x=clamp(eye.x+dir.x*1.4,u.x-u.span,u.x+u.span)}
      if(u.depth)z=clamp(eye.z+dir.z*1.4,u.z-u.depth,u.z+u.depth)
      const a=x-eye.x,b=y-eye.y,c=z-eye.z,d=Math.hypot(a,b,c)
      if(d>u.range||d<.025)continue
      const len=a*dir.x+b*dir.y+c*dir.z
      if(len<.14*d)continue
      const miss=Math.sqrt(Math.max(0,d*d-len*len))
      if(miss>u.r+d*.079)continue
      const s=miss/(.29+u.r*.36)+d*.17+(door?.26:0)+(u.penalty||0)
      if(s<score&&this.clear(eye,{x,y,z},door||u.ignore)){
        hit=u;score=s
      }
    }
    return hit
  }
}

// Grid samples are linked at the back of both switchback stairs. The two floors
// share coordinates but do not share graph nodes except on the landing.
// Nodes are discovered lazily and registered in the engine's NavGraph (ids, neighbour ids, costs), so
// engine tools (nearest, route, Senses) see the explored graph. Bell's own route keeps its snapping and the
// stair-aware heuristic, on typed-array scratch with generation stamps: no Map/Set per query.
export class Navigation extends NavGraph{
  constructor(space){
    super()
    this.space=space;this.grid=new Map()
    this.step=.4
    this.cap=0;this.stamp=0;this.heapN=new Int32Array(1024);this.heapW=new Float64Array(1024)
    this.grow(1024)
  }
  grow(n){
    if(n<=this.cap)return
    const cap=Math.max(n,this.cap*2),old=this
    const re=(T,src)=>{const a=new T(cap);if(src)a.set(src);return a}
    this.cost=re(Float64Array,old.cost);this.costStamp=re(Uint32Array,old.costStamp)
    this.parent=re(Int32Array,old.parent);this.parentStamp=re(Uint32Array,old.parentStamp)
    this.doneStamp=re(Uint32Array,old.doneStamp)
    this.cap=cap
  }
  node(i,j,f){
    const x=i*this.step,z=j*this.step
    if(Math.abs(x)>35.85||z< -8.9||z>34.3||(f&&z>3.45))return null
    const stair=Math.abs(x)>30&&z<-.6
    if(stair)f=Math.abs(x)<33?0:1
    const k=100000*f+(i+100)*300+j+30
    const hit=this.grid.get(k)
    if(hit!==undefined)return hit
    const y=ground(x,z,f*4)
    let node=null
    if(!this.space.blocked(x,y,z,.237,true)){
      const id=this.addNode(x,y,z)
      node=this.nodes[id];node.i=i;node.j=j;node.f=f;node.k=k;node.links=null
      this.grow(id+1)
    }
    this.grid.set(k,node)
    return node
  }
  snap(p){
    let best=null,dMin=Infinity
    for(let n=0;n<7;n++){
      for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
        if(Math.abs(i)!==n&&Math.abs(j)!==n)continue
        const node=this.node(Math.round(p.x/this.step)+i,Math.round(p.z/this.step)+j,p.y>=2?1:0)
        if(!node||Math.abs(node.y-p.y)>.62)continue
        const d=dist3(node,p)
        if(d<dMin){best=node;dMin=d}
      }
      if(best&&n>0)return best
    }
    return best
  }
  neighbors(a){
    if(a.links)return a.links
    const links=[]
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(!i&&!j)continue
      const b=this.node(a.i+i,a.j+j,a.f)
      if(!b||Math.abs(a.y-b.y)>.23)continue
      if(this.space.blocked((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,.239,true))continue
      if(i&&j&&(!this.node(a.i+i,a.j,a.f)||!this.node(a.i,a.j+j,a.f)))continue
      links.push(b)
    }
    for(const b of links){a.neighbors.push(b.id);a.costs.push(dist3(a,b))}
    return a.links=links
  }
  route(p,q,canEnter=()=>true){
    const a=this.snap(p),b=this.snap(q)
    if(!a||!b)return []
    // Scratch arrays are re-read through `this`: neighbors() can discover nodes and grow them mid-search.
    const st=++this.stamp
    let heapN=this.heapN,heapW=this.heapW,size=0,done=0
    const push=(id,weight)=>{
      if(size===heapN.length){
        const n=new Int32Array(size*2),w=new Float64Array(size*2);n.set(heapN);w.set(heapW)
        heapN=this.heapN=n;heapW=this.heapW=w
      }
      let i=size++
      while(i>0&&heapW[(i-1)>>1]>weight){heapN[i]=heapN[(i-1)>>1];heapW[i]=heapW[(i-1)>>1];i=(i-1)>>1}
      heapN[i]=id;heapW[i]=weight
    }
    const pop=()=>{
      const first=heapN[0],tailN=heapN[size-1],tailW=heapW[size-1]
      size--
      if(size){
        let i=0
        while(2*i+1<size){
          let j=2*i+1
          if(j+1<size&&heapW[j+1]<heapW[j])j++
          if(heapW[j]>=tailW)break
          heapN[i]=heapN[j];heapW[i]=heapW[j];i=j
        }
        heapN[i]=tailN;heapW[i]=tailW
      }
      return first
    }
    const nodes=this.nodes
    this.cost[a.id]=0;this.costStamp[a.id]=st
    push(a.id,0)
    while(size&&done<24000){
      const cur=nodes[pop()]
      if(cur.id===b.id){
        const path=[b]
        const parent=this.parent,parentStamp=this.parentStamp
        for(let id=b.id;parentStamp[id]===st;id=parent[id])path.push(nodes[parent[id]])
        return path.reverse()
      }
      if(this.doneStamp[cur.id]===st)continue
      this.doneStamp[cur.id]=st;done++
      const links=this.neighbors(cur)
      for(let l=0;l<links.length;l++){
        const next=links[l],id=next.id
        // neighbors() may have discovered nodes and grown the scratch arrays.
        if(this.doneStamp[id]===st||!canEnter(next))continue
        const w=this.cost[cur.id]+dist3(cur,next)
        if(this.costStamp[id]===st&&w>=this.cost[id])continue
        this.parent[id]=cur.id;this.parentStamp[id]=st;this.cost[id]=w;this.costStamp[id]=st
        let h=dist3(next,b)
        if(Math.abs(next.y-b.y)>3.7){
          const xx=(next.x+b.x>=0?1:-1)*33
          h=Math.hypot(next.x-xx,next.z)+Math.hypot(b.x-xx,b.z)+12
        }
        push(id,w+h*1.045)
      }
    }
    return []
  }
}
