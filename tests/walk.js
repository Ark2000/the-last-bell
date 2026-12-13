import {Navigation,area,distance,dist3,spawn,clamp,ground} from '../src/space.js'
import {combination,wired,trace,melody} from '../src/story.js'
import {fresh,seekTarget} from '../src/run.js'
import {doorIsLocked} from '../src/director.js'
import {checkFrames} from './rendercheck.js'

// Browser integration driver. It uses the same motion step, ray selection,
// sliding door checks and DOM puzzle controls as the normal player.
export function QA(g){
  let nav=new Navigation(g.space),history=[],manual=false
  const log=(...s)=>history.push(s)
  const pos=()=>[g.player.x,g.player.y,g.player.z].map(v=>+v.toFixed(2))
  const check=(v,label)=>{if(!v)throw Error(label+' at '+JSON.stringify(pos())+' stage '+g.run.stage+' mode '+g.mode+' focus '+g.focus?.id)}
  const press=(key,code)=>{for(const kind of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(kind,{key,code:code||('Key'+key.toUpperCase()),bubbles:true,cancelable:true}))}
  const click=id=>{
    const b=document.querySelector('[data-act="'+id+'"]')
    check(b,'no button '+id);b.click()
  }
  const dt=1/40
  const update=(delta=dt)=>g.update(delta)
  function tick(s=1){for(let i=0;i<Math.ceil(s/dt)&&g.mode==='play';i++)update()}
  function render(){if(g.state)g.view.render(g.state);g.ui.update(.026)}
  function init(seed=5326,director=true,muted=true){
    g.testHold=true;g.noCapture=true
    if(muted)g.options.volume=0
    g.audio.setVolume()
    g.saved=fresh(seed)
    g.begin(true)
    history=[];nav=new Navigation(g.space)
    if(!director){g.director.next=1e6;g.director.truce=1e6}
    tick(.18)
    log('start',seed,pos())
    return {mode:g.mode,seed}
  }
  function aim(u){
    const p=g.player
    p.yaw=Math.atan2(p.x-u.x,p.z-u.z)
    p.pitch=clamp(Math.atan2(u.y-p.y-1.552,Math.hypot(p.x-u.x,p.z-u.z)),-1.437,1.437)
    g.eyeY=p.y+1.552
    g.state=g.orient(.016)
    g.ui.update(.016)
    return g.focus
  }
  function interact(u){
    const focus=aim(u)
    check(focus?.id===u.id,'cannot target '+u.id)
    press('e','KeyE')
  }
  function allowed(n){return n.z>=0||!g.space.doors.some(d=>d.room===area(n)&&doorIsLocked(d,g.run.stage))}
  function pathFor(u){
    const spots=[]
    const space=g.space
    for(let ix=-6;ix<=6;ix++)for(let iz=-6;iz<=6;iz++){
      const n=nav.node(Math.round(u.x/.4)+ix,Math.round(u.z/.4)+iz,u.y>=4?1:0)
      if(!n||!allowed(n)||space.blocked(n.x,n.y,n.z,.235,true))continue
      const p={x:n.x,y:n.y+1.552,z:n.z},len=dist3(p,u)
      if(len>u.range-.106||distance(n,u)<.615||Math.abs(p.y-u.y)>1.663)continue
      const vec={x:(u.x-p.x)/len,y:(u.y-p.y)/len,z:(u.z-p.z)/len}
      if(space.focus(p,vec,x=>!x.passive)?.id!==u.id)continue
      const score=distance(g.player,n)*.31+Math.abs(distance(n,u)-1.419)+.71*Math.max(0,Math.abs(vec.y)-.56)
      spots.push({n,score})
    }
    spots.sort((a,b)=>a.score-b.score)
    for(const {n} of spots.slice(0,16)){
      const route=nav.route(g.player,n,allowed)
      if(route.length)return route
    }
    return []
  }
  function move(path){
    check(path.length,'empty path')
    const base=g.run.catches
    const p=g.player
    let origArea=area(p),blocks=0
    for(let i=0;i<path.length;i++){
      const n=path[i]
      let attempts=0
      while(distance(n,p)>.074){
        if(g.run.catches>base||g.transition?.id==='lost'){tick(4.3);return false}
        check(++attempts<114,'blocked moving to '+[n.x,n.y,n.z]+' from '+[path[i-1]?.x,path[i-1]?.z])
        const nextDoor=g.space.doors.find(d=>!d.open&&Math.abs(d.base-p.y)<.31&&Math.abs(d.x-p.x)<1.12&&Math.abs(d.z-p.z)<1.46&&path.slice(i,i+4).some(f=>Math.abs(f.x-d.x)<.86&&Math.abs(f.z)<.15))
        if(nextDoor&&distance(p,nextDoor)>.48){
          g.dropKeys();interact(nextDoor);check(nextDoor.open,'door locked '+nextDoor.id)
          tick(.78);log('door',nextDoor.id)
        }
        const px=p.x,pz=p.z,dist=distance(n,p)
        p.yaw=Math.atan2(p.x-n.x,p.z-n.z);p.pitch=-.063
        g.keys.add('KeyW');update()
        if(Math.hypot(p.x-px,p.z-pz)<.001&&dist>.078)blocks++
        if(area(p)!==origArea){origArea=area(p);log('enter',origArea)}
        check(Math.abs(p.y-n.y)<.58,'wrong floor')
        check(!g.space.blocked(p.x,p.y,p.z,.224),'collision penetration')
      }
      g.dropKeys()
    }
    tick(.106)
    return true
  }
  function visit(id,activate=true){
    const u=g.space.uses.find(n=>n.id===id)
    check(u,'missing '+id)
    let prior=g.run.distance
    if(aim(u)?.id!==id){
      for(let count=0;count<5;count++){
        const path=pathFor(u)
        if(move(path))break
        log('caught',id)
      }
    }
    g.dropKeys()
    const hit=aim(u)
    check(hit?.id===id,'failed to access '+id)
    if(activate)interact(u)
    log('visit',id,g.mode,g.run.stage,pos(),+(g.run.distance-prior).toFixed(2))
    return [id,g.mode,g.run.stage,g.focus?.id,pos()]
  }
  function closeDoc(expected){
    check(g.mode==='read'&&(!expected||g.ui.reading===expected),'document '+expected)
    click('close')
    check(g.mode==='play','resume')
  }
  function solve(failFirst=false){
    const mode=g.mode,r=g.run
    if(mode==='lock'){
      if(failFirst){click('solve');check(g.mode==='lock','lock false positive')}
      for(const ch of combination(r.seed))press(ch,'Digit'+ch)
      click('solve');tick(1.1);closeDoc('memo')
    }else if(mode==='power'){
      if(failFirst){click('solve');check(g.mode==='power','power false positive')}
      for(let i=0;i<16;i++){
        let n=0
        while(r.wires[i]!==wired[i]&&n++<4)click('wire:'+i)
      }
      check(trace(r.wires).solved,'panel rotation')
      click('solve')
    }else if(mode==='chimes'){
      if(failFirst){
        for(let i=0;i<6;i++)press('7','Digit7')
        g.ui.puzzle.testAt=-1;g.ui.puzzle.tick();check(g.mode==='chimes','chimes false positive')
      }
      for(const i of melody(r.seed))press(String(i),'Digit'+i)
      g.ui.puzzle.testAt=-1;g.ui.puzzle.tick()
      tick(1.1);closeDoc('tape')
    }else if(mode==='deck'){
      if(failFirst){click('solve');check(g.mode==='deck','tape false positive')}
      const range=document.querySelector('#tapePos')
      range.value=seekTarget(r.seed);range.dispatchEvent(new Event('input',{bubbles:true}))
      click('solve')
    }else check(false,'unexpected puzzle')
    check(g.mode==='play','unsolved '+mode)
    log('solved',mode,g.run.stage)
    return g.run.stage
  }
  function summary(){
    const r=g.run
    return {mode:g.mode,stage:r.stage,locations:r.visits,docs:r.found,walked:r.distance.toFixed(1),seconds:g.time.toFixed(1),catches:r.catches,events:g.director?.history.map(e=>e.id),wrongAttempts:r.tries,ending:r.choice,unlocked:g.endings,error:document.querySelector('#error').textContent}
  }
  function full(choice='broadcast',seed=5341,active=true,extras=true,restore=false){
    try{
      init(seed,active)
      visit('log');closeDoc('log');tick(6)
      visit('board');closeDoc('board')
      visit('seats');closeDoc('seats')
      if(extras){
        visit('exam');closeDoc('exam')
        visit('letter');closeDoc('letter')
        visit('news');closeDoc('news')
        visit('drawer:books')
        visit('drawer:books')
      }
      visit('lock');solve(true)
      check(g.run.stage===2,'office not solved')
      visit('power');solve(true)
      tick(10)
      if(extras){visit('ledger');closeDoc('ledger')}
      visit('bell');tick(9)
      visit('umbrella');closeDoc('card');tick(6.8)
      if(extras)visit('piano')
      visit('chimes');solve(true);tick(7.2)
      if(extras){visit('erase');closeDoc('erase')}
      visit('deck');solve(true);tick(24)
      visit('list');closeDoc('list')
      if(restore){
        visit('missing');check(g.mode==='restore','blank name strip')
        click('write');tick(3.9);check(g.run.flags.named,'restore name')
        visit('seats');closeDoc('seats')
      }
      visit('deck')
      click('pick:'+choice);click('solve')
      tick(16.8);visit('gate');tick(12)
      check(g.mode==='end'&&g.run.choice===choice&&g.run.complete,'did not finish')
      if(extras)check(g.run.found.length===Object.keys(g.docs).length,'uncollected documents')
      return summary()
    }catch(e){return {fail:e.stack,at:pos(),tail:history.slice(-10),...summary()}}
  }
  return {init,tick,move,visit,solve,summary,click,press,closeDoc,aim,render,full,history:()=>history,pathFor,frames:()=>checkFrames(g),
    run:()=>{g.testHold=false;g.prev=performance.now()},hold:()=>{g.testHold=true}}
}

