import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {schoolFixture,gameFixture} from './fixture.js'
import {combination,duties,documents,roster,melody,trace,wired,rotateWire,tasks,hintText,lines,circuit} from '../src/story.js'
import {fresh,interactions,seekTarget,pathIds,store,recall,saveKey,loadRun,defaultOptions,loadOptions} from '../src/run.js'

test('seeded room clues, numeric solutions, captions and notebook agree',()=>{
  const locks=new Set(),bells=new Set(),positions=new Set()
  for(let seed=0;seed<2048;seed++){
    const answer=combination(seed),students=duties(seed),s=documents(seed)
    const sequence=melody(seed)
    assert.match(answer,/^\d{4}$/)
    assert.equal(s.board.body[0].includes(roster[students[0]-1]),true)
    assert(s.board.body[0].indexOf(roster[students[0]-1])<s.board.body[0].indexOf(roster[students[1]-1]))
    assert(students.every(i=>i>0&&i<32))
    assert.equal(sequence.length,6)
    assert(sequence.every(n=>n>=1&&n<=7))
    assert.equal(hintText(5,seed,2,0).replace(/\D/g,''),sequence.join(''))
    assert.equal(hintText(1,seed,2,1).replace(/\D/g,''),answer)
    locks.add(answer);bells.add(sequence.join(''));positions.add(seekTarget(seed))
  }
  assert.equal(locks.size,4);assert.equal(bells.size,4);assert.equal(positions.size,18)
  assert.equal(pathIds.length,tasks.length)
  for(let i=0;i<tasks.length;i++)for(let j=0;j<=1;j++){
    assert(tasks[i][j].length>4);assert(hintText(i,74,1,j).length>4)
  }
  const docs=documents(618)
  assert.equal(Object.keys(docs).length,12)
  for(const d of Object.values(docs))assert(d.title.every(Boolean)&&d.body.every(Boolean))
  assert.equal(roster[16],'陳柏安')
  assert.match(docs.list.body[0],/３２　許雨晴/)
})
test('4096 random emergency panels start unsolved and can be solved by rotation alone',()=>{
  const layouts=new Set()
  for(let seed=0;seed<4096;seed++){
    const r=fresh(seed)
    const tiles=r.wires
    assert(!trace(tiles).solved)
    layouts.add(tiles.join(','))
    for(let i=0;i<16;i++){
      let count=0
      while(tiles[i]!==wired[i]&&count++<4)tiles[i]=rotateWire(tiles[i])
      assert.equal(tiles[i],wired[i])
    }
    const t=trace(tiles)
    assert(t.pa&&t.bell&&!t.danger&&t.solved)
    const assist=circuit(seed)
    for(const i of [4,0,1,2,6,7,8,9,13,14,10,11,15])assist[i]=wired[i]
    assert(trace(assist).solved)
  }
  assert(layouts.size>4080)
  const shorted=trace(Array(16).fill(15))
  assert(shorted.danger&&shorted.pa&&shorted.bell&&!shorted.solved)
})
test('all 17 recordings have paired subtitles and embedded audio inputs',()=>{
  const script=JSON.parse(readFileSync('tools/voices.json','utf8'))
  const audio=readdirSync('assets').filter(f=>f.endsWith('.mp3')).map(n=>n.slice(0,-4)).sort()
  assert.equal(audio.length,17)
  assert.deepEqual(Object.keys(script).sort(),audio)
  assert.deepEqual(Object.keys(lines).sort(),audio)
  for(const id of audio){
    const file=readFileSync('assets/'+id+'.mp3')
    assert(file.length>4000);assert(lines[id].length===2&&lines[id].every(Boolean))
    assert(file.slice(0,3).toString()==='ID3'||file[0]===0xff)
  }
})
test('partial or stale preferences cannot break rendering, navigation or subtitles',()=>{
  for(const raw of [null,17,{},'broken',{lang:2,grain:'yes',volume:NaN,quality:'fast'}]){
    assert.deepEqual(loadOptions(raw),defaultOptions)
  }
  assert.deepEqual(loadOptions({lang:1,volume:0,bob:false,brightness:0,sensitivity:100,quality:'low',obsolete:true}),
    {...defaultOptions,lang:1,volume:0,bob:false,brightness:.7,sensitivity:2.65,quality:'low'})
})
test('a browser storage denial never prevents starting or completing the game',()=>{
  const desc=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('disabled')}})
    assert.equal(recall(),null);assert.equal(store(saveKey,fresh()),false)
    const values=new Map()
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}})
    const a=fresh(22);a.stage=4;a.flags.knock=true;a.switches.class=false;a.openDoors['door:music0']=false
    assert(store(saveKey,a));assert.deepEqual(a,recall())
    values.set(saveKey,'incomplete JSON');assert.equal(recall(),null)
  }finally{
    delete globalThis.localStorage
    if(desc)Object.defineProperty(globalThis,'localStorage',desc)
  }
})
const world=schoolFixture()
test('the optional desk decision restores the chair off-camera and changes the last patrol',()=>{
  const g=gameFixture(world,8,351),I=interactions(g)
  const seat=g.space.uses.find(u=>u.id==='missing')
  const chair=world.chairBlock
  Object.assign(g.player,{x:4.136,y:4,z:seat.z})
  g.director.entity.appear('watch',{x:-8,y:4,z:1.477})
  I.activate(seat);assert(g.calls.some(a=>a[0]==='panel'&&a[1]==='restore'))
  assert(!g.run.flags.named&&g.director.entity.active)
  assert(I.solve('restore','write'))
  assert(!g.director.entity.active&&g.director.truce>300)
  g.dir.set(1,0,0);world.update(g,.05)
  assert(world.restored.visible&&chair.disabled)
  Object.assign(g.player,{x:2.782,y:4,z:seat.z})
  world.update(g,.05)
  assert(chair.disabled)
  g.dir.set(-1,0,0);world.update(g,.05)
  assert(world.lastChair.visible&&!chair.disabled&&g.run.flags.chair)
  const s=loadRun(JSON.parse(JSON.stringify(g.run)))
  world.reset(s)
  assert(world.restored.visible&&world.lastChair.visible&&!chair.disabled)
  world.reset(fresh(1))
  assert(!world.restored.visible&&!world.lastChair.visible&&chair.disabled)
  assert(world.keyTag.visible)
})
test('checkpoint restore preserves clues and repairs unreadable or obsolete fields',()=>{
  const r=fresh(14)
  r.heard.push({id:'roll',place:'radio'});r.found=['memo','ledger','memo'];r.openDoors['door:store0']=true
  r.stage=5;r.flags.knock=true;r.turns=10;r.wires[4]=rotateWire(r.wires[4])
  const a=loadRun(JSON.parse(JSON.stringify(r)))
  assert.deepEqual(a.heard,r.heard);assert.deepEqual(a.found,['memo','ledger'])
  assert.deepEqual(a.wires,r.wires);assert.deepEqual(a.flags,r.flags)
  assert.equal(a.turns,r.turns);assert.deepEqual(a.openDoors,r.openDoors)
  r.wires.fill(0);r.player.x=999;r.heard.push({id:'old',place:'other'})
  const b=loadRun(r)
  assert.deepEqual(b.wires,fresh(14).wires)
  assert.deepEqual(b.player,fresh(14).player);assert.equal(b.heard.length,1)
  assert.equal(loadRun({...r,stage:17}),null);assert.equal(loadRun(null),null)
})
for(const choice of ['broadcast','erase'])test('progression and wrong submissions through '+choice,()=>{
  const g=gameFixture(world,0,4518),r=g.run,I=interactions(g)
  function use(id){const u=g.space.uses.find(t=>t.id===id);assert(u);I.activate(u)}
  use('gate');use('bell');use('umbrella');use('list');use('deck')
  assert(!g.leaving);assert.equal(r.stage,0)
  use('log');use('log');assert.equal(r.stage,1);assert.deepEqual(r.found,['log'])
  use('board');use('seats');use('lock')
  assert.equal(I.solve('lock','0000'),false);assert.equal(r.stage,1)
  assert(I.solve('lock',combination(r.seed)));assert.equal(r.stage,2)
  use('power');assert.equal(I.solve('power'),false)
  r.wires=wired.slice();assert(I.solve('power'));assert.equal(r.stage,3)
  use('bell');assert.equal(r.stage,4)
  use('umbrella');assert.equal(r.stage,5);assert.equal(g.director.entity.state,'mirror')
  use('chimes')
  assert.equal(I.solve('chimes','777777'),false);assert(I.solve('chimes',melody(r.seed).join('')))
  assert.equal(r.stage,6);use('deck')
  assert.equal(I.solve('deck',0),false)
  assert(I.solve('deck',seekTarget(r.seed)+1));assert.equal(r.stage,7)
  use('list');assert.equal(r.stage,8)
  assert.equal(I.solve('decision',''),false)
  use('gate');assert(!g.leaving);use('deck')
  assert(I.solve('decision',choice));assert.equal(r.stage,9);assert.equal(r.choice,choice)
  use('gate');assert(g.leaving)
  assert.equal(r.tries,5)
  assert(['memo','card','tape','list'].every(k=>r.found.includes(k)))
  assert(!g.director.entity.active)
  world.update(g,.05)
  assert.equal(world.pair.visible,choice==='broadcast')
})

