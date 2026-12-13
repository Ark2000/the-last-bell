export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export const mix=(a,b,f)=>a+(b-a)*f
export const ease=t=>t*t*(3-2*t)
export function random(seed=1949){
  let s=seed|0
  const f=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
  f.range=(lo,hi)=>lo+(hi-lo)*f()
  f.int=(lo,hi)=>Math.floor(f.range(lo,hi+1))
  f.pick=a=>a[Math.floor(f()*a.length)]
  return f
}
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
export class Space{
  constructor(){
    this.solids=[];this.doors=[];this.uses=[];this.cells=new Map;this.switches={}
    this.tick=0
  }
  block(x,y,z,w,h,d,extra={}){
    const b={x,y,z,w,h,d,minX:x-w*.5,maxX:x+w*.5,minY:y-h*.5,maxY:y+h*.5,minZ:z-d*.5,maxZ:z+d*.5,...extra}
    this.solids.push(b)
    for(let i=Math.floor(b.minX/2);i<=Math.floor(b.maxX/2);i++)
      for(let j=Math.floor(b.minZ/2);j<=Math.floor(b.maxZ/2);j++){
        const k=i*1000+j
        if(!this.cells.has(k))this.cells.set(k,[])
        this.cells.get(k).push(b)
      }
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
    }
  }
  blocked(x,y,z,r=.24,nav=false,ignore){
    const k=++this.tick
    for(let i=Math.floor((x-r)/2);i<=Math.floor((x+r)/2);i++)for(let j=Math.floor((z-r)/2);j<=Math.floor((z+r)/2);j++){
      const cell=this.cells.get(i*1000+j);if(!cell)continue
      for(const b of cell){
        if(b.last===k)continue;b.last=k
        if(b.disabled||b===ignore||b.minY>=y+1.73||b.maxY<=y+.125||(nav&&b.door))continue
        const dx=Math.max(0,x-b.maxX,b.minX-x),dz=Math.max(0,z-b.maxZ,b.minZ-z)
        if(dx*dx+dz*dz<r*r)return b
      }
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
    const k=++this.tick
    for(let s=0;s<=n;s++){
      const x=a.x+dx*s/n,z=a.z+dz*s/n
      for(let i=Math.floor((x-.52)/2);i<=Math.floor((x+.52)/2);i++)
      for(let j=Math.floor((z-.52)/2);j<=Math.floor((z+.52)/2);j++){
        const cell=this.cells.get(i*1000+j);if(!cell)continue
        for(const o of cell){
          if(o.last===k)continue;o.last=k
          if(o.disabled||o===skip||o.noRay||(forSight&&o.glass))continue
          const ix=1/(dx||1e-8),iy=1/(dy||1e-8),iz=1/(dz||1e-8)
          const tx=(o.minX-a.x)*ix,ux=(o.maxX-a.x)*ix,ty=(o.minY-a.y)*iy,uy=(o.maxY-a.y)*iy,tz=(o.minZ-a.z)*iz,uz=(o.maxZ-a.z)*iz
          const t=Math.max(0,Math.min(tx,ux),Math.min(ty,uy),Math.min(tz,uz)),u=Math.min(1,Math.max(tx,ux),Math.max(ty,uy),Math.max(tz,uz))
          if(t<u&&t<.998&&((1-t)*Math.hypot(dx,dy,dz)>(forSight?.03:.22)))return false
        }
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
export class Navigation{
  constructor(space){
    this.space=space;this.nodes=new Map()
    this.step=.4
  }
  node(i,j,f){
    const x=i*this.step,z=j*this.step
    if(Math.abs(x)>35.85||z< -8.9||z>34.3||(f&&z>3.45))return null
    const stair=Math.abs(x)>30&&z<-.6
    if(stair)f=Math.abs(x)<33?0:1
    const k=100000*f+(i+100)*300+j+30
    if(this.nodes.has(k))return this.nodes.get(k)
    const y=ground(x,z,f*4)
    const node=this.space.blocked(x,y,z,.237,true)?null:{x,y,z,i,j,f,k}
    this.nodes.set(k,node)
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
    return a.links=links
  }
  route(p,q,canEnter=()=>true){
    const a=this.snap(p),b=this.snap(q)
    if(!a||!b)return []
    const heap=[],cost=new Map([[a.k,0]]),parent=new Map()
    function push(n,weight){
      let i=heap.length
      while(i>0&&heap[(i-1)>>1].weight>weight){
        heap[i]=heap[(i-1)>>1];i=(i-1)>>1
      }
      heap[i]={n,weight}
    }
    function pop(){
      const first=heap[0],tail=heap.pop()
      if(heap.length){
        let i=0
        while(2*i+1<heap.length){
          let j=2*i+1
          if(j+1<heap.length&&heap[j+1].weight<heap[j].weight)j++
          if(heap[j].weight>=tail.weight)break
          heap[i]=heap[j];i=j
        }
        heap[i]=tail
      }
      return first.n
    }
    push(a,0)
    const done=new Set()
    while(heap.length&&done.size<24000){
      const cur=pop()
      if(cur.k===b.k){
        const path=[b]
        while(parent.has(path[0].k))path.unshift(parent.get(path[0].k))
        return path
      }
      if(done.has(cur.k))continue
      done.add(cur.k)
      for(const next of this.neighbors(cur)){
        if(done.has(next.k)||!canEnter(next))continue
        const w=cost.get(cur.k)+dist3(cur,next)
        if(w>=(cost.get(next.k)??Infinity))continue
        parent.set(next.k,cur);cost.set(next.k,w)
        let h=dist3(next,b)
        if(Math.abs(next.y-b.y)>3.7){
          const xx=(next.x+b.x>=0?1:-1)*33
          h=Math.hypot(next.x-xx,next.z)+Math.hypot(b.x-xx,b.z)+12
        }
        push(next,w+h*1.045)
      }
    }
    return []
  }
}

