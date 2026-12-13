import test from 'node:test'
import assert from 'node:assert/strict'
import {schoolFixture,gameFixture} from './fixture.js'
import {dist3} from '../src/space.js'
const world=schoolFixture()
function onGallery(stage=3,seed=947){
  const g=gameFixture(world,stage,seed)
  Object.assign(g.player,{x:0,y:4,z:1.657})
  g.director.region='high';g.director.next=999
  return g
}
function tick(g,seconds){
  const dt=1/30
  for(let i=0;i<seconds*30;i++){g.time+=dt;g.director.update(dt);g.world.update(g,dt)}
}
test('a close flashlight confrontation can end a sighting without a chase',()=>{
  const g=onGallery(3)
  const e=g.director.entity
  g.dir.set(-1,0,0);g.run.flash=true
  assert(e.appear('watch',{x:-11,y:4,z:g.player.z}))
  tick(g,.33)
  assert(e.everSeen&&e.gaze>0&&world.figure.root.visible)
  tick(g,1.22)
  assert(!e.active&&!world.figure.root.visible)
  assert(g.director.truce>10&&g.director.encounters===1)
  assert.equal(g.run.catches,0)
})
test('sound investigation follows the last stimulus and leaves a finite wet trail',()=>{
  const g=onGallery(),d=g.director,e=d.entity
  g.dir.set(1,0,0)
  e.appear('watch',{x:-16.7,y:4,z:1.629})
  const stimulus={x:-8.41,y:4,z:1.42}
  d.hear(stimulus,2)
  assert.equal(e.state,'watch')
  d.hear(stimulus,15)
  assert.equal(e.state,'search')
  const remembered={...stimulus}
  stimulus.x=7;g.player.x=4.893
  assert.deepEqual(e.goal,remembered)
  assert.deepEqual(e.memory,remembered)
  const from=dist3(e.p,remembered);tick(g,4)
  assert(dist3(e.p,remembered)<from-2)
  assert(world.traces.mesh.visible&&world.traces.i>0)
  e.vanish(false);tick(g,31)
  assert(!world.traces.mesh.visible)
})
test('the late presence can pursue an exposed player and release them without losing clues',()=>{
  const g=onGallery(7),d=g.director,e=d.entity
  g.run.found=['log','memo','tape']
  g.dir.set(0,0,-1);g.run.flash=false
  e.appear('watch',{x:-3.44,y:4,z:g.player.z})
  tick(g,5)
  assert(d.history.some(t=>t.id==='hunt'))
  assert.equal(g.run.catches,1)
  assert.equal(g.run.stage,7)
  assert.deepEqual(g.run.found,['log','memo','tape'])
  assert(!e.active&&d.truce>50)
})
test('a locked opaque door breaks sight, and the presence cannot unlock the room',()=>{
  const g=onGallery(1),d=g.director,e=d.entity
  const door=world.space.doors.find(x=>x.room==='radio')
  g.player.x=door.x;g.player.z=1.6;g.dir.set(0,0,-1);g.run.flash=true
  e.appear('watch',{x:door.x,y:4,z:-.89})
  tick(g,.5)
  assert(e.active&&!e.visible&&e.gaze===0)
  e.atDoor();assert(!door.open)
  g.run.stage=6;e.atDoor();assert(door.open)
  tick(g,.8);assert(e.visible)
})
test('tampering has a cooldown and never closes a door on top of the player',()=>{
  const g=onGallery(5),d=g.director
  const door=world.space.doors.find(x=>x.room==='class')
  Object.assign(g.player,{x:door.x,y:4,z:.132})
  door.open=true
  d.interfere(g.player)
  const history=d.history.length
  for(let i=0;i<100;i++)d.interfere(g.player)
  assert.equal(d.history.length,history)
  assert(door.open)
})
test('wet footsteps approach one section of the gallery independently of the visitor',()=>{
  const g=onGallery(4)
  g.director.wetSteps()
  assert.equal(world.traces.i,8)
  assert.equal(g.calls.filter(a=>a[0]==='step').length,8)
  assert(!g.director.entity.active)
  const x=world.traces.position
  assert(Math.abs(x.getX(7))<Math.abs(x.getX(0)))
})
test('darkness, repeated corridors, travel, progress and recovery influence tension',()=>{
  const g=onGallery(3),d=g.director
  g.run.switches.high=false
  tick(g,20)
  const dark=d.darkness
  assert(d.dark&&dark>18)
  g.run.flash=true;tick(g,7)
  assert(!d.dark&&d.darkness<dark)
  for(let i=0;i<9;i++){
    g.player.z=i%2?1.797:-1.081
    tick(g,.1)
  }
  assert(d.repeated>4&&d.next<12)
  const before=d.tension
  d.relief=10;tick(g,3)
  assert(d.tension<before)
  g.run.stage=9;g.run.choice='broadcast';d.milestone(9);tick(g,40)
  assert(d.tension<.03&&!d.entity.active)
})
test('the washroom apparition exists only on the reflection layer',()=>{
  const g=onGallery(5)
  Object.assign(g.player,{x:24,y:4,z:-6})
  g.director.milestone(5);tick(g,.2)
  assert.equal(g.director.entity.state,'mirror')
  let parts=0
  world.figure.root.traverse(o=>{if(o.isMesh){parts++;assert(o.layers.isEnabled(3));assert(!o.layers.isEnabled(0))}})
  assert(parts>4)
  g.player.z=1.42;tick(g,.2)
  assert(!g.director.entity.active&&!world.figure.root.visible)
})
test('same seed and actions reproduce event choices, different seeds diverge',()=>{
  function sample(seed){
    const g=onGallery(4,seed),d=g.director
    d.next=.2;d.truce=0;g.dir.set(0,0,1)
    for(let i=0;i<9;i++){
      if(i%2)d.hear(g.player,16)
      tick(g,16)
    }
    return d.history.map(e=>e.id)
  }
  const a=sample(98)
  assert.deepEqual(sample(98),a)
  assert.notDeepEqual(sample(731),a)
})

