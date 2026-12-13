import {area,Navigation,spawn,dist3,distance,ground} from '../src/space.js'
export function inspect(school){
  const space=school.space
  const nav=new Navigation(space)
  const start=spawn(),s=nav.snap(start)
  const pending=[s],known=new Set([s.k]),nodes=[]
  while(pending.length){
    const cur=pending.pop()
    nodes.push(cur)
    for(const n of nav.neighbors(cur)){
      if(known.has(n.k))continue
      known.add(n.k);pending.push(n)
    }
  }
  const uses={}
  for(const target of space.uses){
    if(target.passive||target.hidden)continue
    const at=[]
    for(const p of nodes){
      if(Math.abs(p.y-(target.y-.98))>1.76||distance(p,target)>target.range||distance(p,target)<.5)continue
      const eye={...p,y:p.y+1.55}
      if(dist3(eye,target)>=target.range)continue
      const len=dist3(eye,target)
      const dir={x:(target.x-eye.x)/len,y:(target.y-eye.y)/len,z:(target.z-eye.z)/len}
      if(space.focus(eye,dir,x=>!x.passive)?.id===target.id)at.push(p)
    }
    const best=at.reduce((a,p)=>Math.abs(distance(p,target)-1.19)<Math.abs(distance(a,target)-1.19)?p:a,at[0]||target)
    uses[target.id]=[at.length,[best.x.toFixed(1),best.y.toFixed(1),best.z.toFixed(1)]]
  }
  const route=[]
  let player=start
  for(let id of ['log','board','seats','lock','power','bell','umbrella','chimes','deck','list','deck','gate']){
    const [x,y,z]=uses[id][1].map(Number)
    const n=nav.route(player,{x,y,z})
    route.push([id,n.length,n.reduce((t,p,i)=>t+(i>0?dist3(p,n[i-1]):0),0).toFixed(1)])
    player={x,y,z}
  }
  return {uses,route,known:known.size,areas:[...new Set(nodes.map(area))],spawnBlocked:!!space.blocked(start.x,start.y,start.z),bad:before(school)}
}
function before(w){
  const failed=[]
  for(const d of w.space.doors){
    if(!d.open&& !w.space.blocked(d.x,d.base,d.z))failed.push(d.id)
    if(d.open&&w.space.blocked(d.x,d.base,d.z))failed.push(d.id)
  }
  return failed
}

