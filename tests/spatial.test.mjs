import test from 'node:test'
import assert from 'node:assert/strict'
import {schoolFixture,gameFixture} from './fixture.js'
import {inspect} from './worldcheck.js'
import {Space,Navigation,area,spawn,dist3,names} from '../src/space.js'
import {interactions,fresh} from '../src/run.js'

const world=schoolFixture()
const space=world.space

test('the school, props and actor have finite geometry and fit the light atlas',()=>{
  let triangles=0
  world.scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    triangles+=(g.index?.count||g.attributes.position.count)/3
    for(const [k,a] of Object.entries(g.attributes)){
      assert(a.array.every(Number.isFinite),'bad geometry attribute '+k)
    }
  })
  assert(triangles>175000)
  assert(world.renderer.shadowCount<=36)
  for(const z of world.renderer.zones.values())assert(z.lamps.length<=10)
})
test('the actual generated floor plan connects all rooms and interactive locations',()=>{
  const g=gameFixture(world,5)
  world.update(g,.05)
  const scan=inspect(world)
  assert.equal(scan.spawnBlocked,false)
  assert.deepEqual(scan.bad,[])
  assert.deepEqual(new Set(scan.areas),new Set(Object.keys(names)))
  assert(scan.known>18000)
  assert(Object.keys(scan.uses).length>=47)
  for(const [id,[points]] of Object.entries(scan.uses))assert(points>0,'no unobstructed interaction with '+id)
  for(const [id,nodes] of scan.route)assert(nodes>0,'no path to '+id)
})
test('both switchbacks work in both directions, without a jump between floors',()=>{
  world.reset(fresh(3))
  const nav=new Navigation(space)
  for(const s of [-1,1])for(const reverse of [false,true]){
    let low={x:31.5*s,y:0,z:1.14},high={x:34.5*s,y:4,z:1.14}
    const path=nav.route(reverse?high:low,reverse?low:high)
    assert(path.length>30)
    const p={...(reverse?high:low)}
    assert(path.some(n=>n.z< -6.61&&n.y===2))
    assert(path.some(n=>area(n)===(s<0?'west':'east')))
    for(const n of path){
      assert(Math.abs(n.y-p.y)<.24)
      space.move(p,n.x-p.x,n.z-p.z,.23)
      assert(dist3(p,n)<.08,'clearance at '+JSON.stringify([n.x,n.y,n.z]))
    }
    assert.equal(p.y,reverse?0:4)
  }
})
test('the wall, balcony rail and gate hold even on a long simulation step',()=>{
  world.reset(fresh(28))
  const p={x:0,y:4,z:1.84}
  space.move(p,0,14,.23)
  assert(p.y===4&&p.z<3.31)
  const q={x:.5,y:0,z:-1.45}
  space.move(q,0,-16,.23)
  assert(q.z> -8.7&&q.z< -7.65)
  const grid=new Space()
  grid.block(0,1,0,.054,2,17)
  const e={x:-1,y:0,z:0}
  grid.move(e,20,3,.23)
  assert(e.x<-.23&&e.z>2.9)
})
test('a closed lock cannot be bypassed by leaning on the door safety sensor',()=>{
  for(const [room,stage] of [['music',5],['store',2],['radio',6]]){
    const g=gameFixture(world,stage-1)
    const d=space.doors.find(d=>d.room===room)
    const game=interactions(g)
    const p=Object.assign(g.player,{x:d.x,y:d.base,z:1.34})
    for(let i=0;i<45;i++){
      space.move(p,0,-.11,.23)
      space.updateDoors(.035,p)
      if(i%10===0)game.activate(d)
    }
    assert.equal(d.t,0)
    assert.equal(d.open,false)
    assert(p.z>d.z+.21)
    g.run.stage=stage
    game.activate(d);space.updateDoors(1,p)
    assert(d.open&&d.solid.disabled)
    space.move(p,0,-.32,.23)
    d.open=false;space.updateDoors(.06,p)
    assert(d.open,'closing door must reverse at threshold')
    space.move(p,0,-.91,.23)
    assert(p.z<-.71)
    game.activate(d);space.updateDoors(1,p)
    assert(!d.open&&!d.solid.disabled)
  }
})
test('door states and non-default positions restore together',()=>{
  const r=fresh(831)
  const d=space.doors.find(d=>d.room==='class')
  r.openDoors[d.id]=true;Object.assign(r.player,{x:d.x,z:d.z})
  world.reset(structuredClone(r))
  assert.equal(space.blocked(d.x,d.base,d.z,.23),null)
  world.reset(fresh(17))
  assert(space.blocked(d.x,d.base,d.z,.23))
  assert(!space.blocked(spawn().x,spawn().y,spawn().z))
})
test('selection respects opaque walls, windows, slabs and occlusion',()=>{
  const s=new Space(),eye={x:0,y:1.5,z:1},back={x:0,y:1.5,z:-.5},dir={x:0,y:0,z:-1}
  const d=s.interact('paper',back.x,back.y,back.z,.15)
  assert.equal(s.focus(eye,dir),d)
  const wall=s.block(0,1.35,0,2,2.6,.05)
  assert.equal(s.focus(eye,dir),null)
  assert(!s.clear(eye,back,null,true))
  wall.glass=true
  assert(s.clear(eye,back,null,true))
  assert.equal(s.focus(eye,dir),null)
  assert(!s.clear(eye,{x:0,y:5.5,z:1}))
  assert(s.clear({x:0,y:5.5,z:1},{x:0,y:1.5,z:14}))
})

