import {area,clamp,dist3,distance} from '../src/space.js'
import {combination,melody,trace,wired} from '../src/story.js'
import {seekTarget} from '../src/run.js'

// End-to-end soak on the live animation clock. No forced positions or progress
// flags, no accelerated game time. Dwell times are scripted for reading and
// listening, so this is not a measurement of a human player's completion time.
export function journey(g,qa,options={}){
  const {seed=20030829,choice='broadcast',readScale=1,quiet=true,restore=false}=options
  const initial=performance.now()
  const meter={start:initial,phase:'starting',elapsed:0,frames:0,playMs:0,slow:0,stalls:0,gaps:[],maxGap:0,steps:0,drops:0,locations:{},events:[],done:false}
  const status=()=>({
    ...meter,elapsed:+(((meter.end||performance.now())-initial)/1000).toFixed(1),mode:g.mode,
    area:area(g.player),stage:g.run.stage,distance:Math.round(g.run.distance),
    docs:g.run.found.length,catches:g.run.catches,events:meter.events.slice(-8),frames:meter.frames,
    fps:+(meter.frames*1000/Math.max(meter.playMs,1)).toFixed(1),
    resolution:g.view.stats?.size,err:document.querySelector('#error').textContent
  })
  let abort=false,previous=initial,previousMode=null,previousArea=null,lastCapture=0
  const assert=(v,why)=>{if(!v)throw Error(why+' near '+[g.player.x,g.player.y,g.player.z].map(n=>n.toFixed(2)).join(','))}
  function event(s){
    meter.phase=s
    meter.events.push([s,Math.floor((performance.now()-initial)/1000),area(g.player),g.run.stage])
  }
  async function next(){
    const now=await new Promise(requestAnimationFrame)
    const elapsed=now-previous;previous=now
    if(abort)throw Error('Cancelled')
    if(g.mode==='play'&&previousMode==='play'&&!document.hidden){
      meter.frames++;meter.playMs+=elapsed
      if(elapsed>34)meter.slow++
      if(elapsed>120){
        meter.stalls++
        meter.gaps.push([Math.round(elapsed),meter.phase,area(g.player),Math.round((now-initial)/1000)])
      }
      meter.maxGap=Math.max(meter.maxGap,Math.round(elapsed))
      const id=area(g.player)
      const info=meter.locations[id]??={ms:0,n:0}
      info.ms+=Math.round(elapsed);info.n++
      if(id!==previousArea){previousArea=id;meter.steps++}
      assert(!g.space.blocked(g.player.x,g.player.y,g.player.z,.222),'overlap')
    }
    if(g.run.catches>lastCapture){lastCapture=g.run.catches;meter.drops++}
    previousMode=g.mode
    if(g.mode==='pause'&&!document.hidden)qa.click('close')
    return clamp(elapsed/1000,.001,.09)
  }
  async function wait(sec){
    const end=performance.now()+1000*sec
    do{await next()}while(performance.now()<end)
  }
  async function ready(){
    const end=performance.now()+24000
    while(g.transition&&g.mode==='play'){assert(performance.now()<end,'transition timeout');await next()}
  }
  async function look(target){
    g.dropKeys()
    const p=g.player,aim=Math.atan2(p.x-target.x,p.z-target.z)
    const pitch=Math.atan2(target.y-(p.y+1.552),distance(p,target))
    const close=()=>Math.atan2(Math.sin(aim-p.yaw),Math.cos(aim-p.yaw))
    let dt=.016
    for(let i=0;i<180&&Math.abs(close())+Math.abs(pitch-p.pitch)>.008;i++){
      p.yaw+=close()*Math.min(1,dt*8.9)
      p.pitch+=(pitch-p.pitch)*Math.min(1,dt*8.7)
      dt=await next()
    }
    await wait(.165)
    qa.aim(target)
    assert(g.focus?.id===target.id,'focus '+target.id+', hit '+g.focus?.id)
  }
  async function route(path){
    assert(path.length,'empty path')
    const p=g.player,caught=g.run.catches
    let dt=.018
    for(let i=0;i<path.length;i++){
      const n=path[i]
      let timer=0
      while(distance(p,n)>.071){
        if(caught!==g.run.catches||g.transition?.id==='lost'){await ready();return false}
        assert(g.mode==='play','mode '+g.mode)
        const door=g.space.doors.find(d=>!d.open&&Math.abs(d.base-p.y)<.31&&Math.abs(d.x-p.x)<1.12&&
          Math.abs(d.z-p.z)<1.46&&path.slice(i,i+4).some(f=>Math.abs(f.x-d.x)<.86&&Math.abs(f.z)<.15))
        if(door&&distance(p,door)>.42){
          await look(door)
          qa.press('e','KeyE');await wait(.81)
          assert(door.open,'door '+door.id)
        }
        const yaw=Math.atan2(p.x-n.x,p.z-n.z)
        p.yaw+=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*Math.min(1,dt*13.4)
        p.pitch+=(-.088-p.pitch)*Math.min(1,dt*6)
        const speed=clamp(distance(p,n)/.143,.41,1)
        g.stickX=Math.sin(p.yaw-yaw)*speed
        g.stickY=-Math.cos(p.yaw-yaw)*speed
        dt=await next();timer+=dt
        if(timer>2.4){g.dropKeys();await wait(.4);return false}
        assert(Math.abs(p.y-n.y)<.58,'wrong floor')
      }
      g.dropKeys()
    }
    return true
  }
  async function go(id){
    event('approach '+id)
    await ready()
    const u=g.space.uses.find(k=>k.id===id)
    for(let i=0;i<6;i++){
      if(i===0||distance(g.player,u)>u.range-.2){
        const path=qa.pathFor(u)
        if(!await route(path)){await ready();continue}
      }
      await look(u)
      if(g.transition?.id==='lost'){await ready();continue}
      qa.press('e','KeyE')
      event('use '+id)
      break
    }
  }
  async function read(id,seconds){
    await wait(.94)
    assert(g.mode==='read'&&g.ui.reading===id,'missing document '+id)
    event('read '+id);await wait(seconds*readScale)
    qa.closeDoc(id);await wait(.42)
  }
  async function map(){
    qa.press('m','KeyM');assert(g.mode==='journal','map')
    await wait(4.2*readScale)
    qa.click('tab:notes');await wait(3.9*readScale);qa.click('close')
  }
  async function run(){
    qa.init(seed,true,false)
    g.options.lang=0;g.options.volume=.65;g.audio.setVolume()
    if(quiet&&g.audio.master){
      // Still run the decoder, synthesis, panning and reverb graph.
      g.audio.master.gain.cancelScheduledValues(g.audio.ctx.currentTime)
      g.audio.master.gain.value=0
    }
    qa.run()
    event('first room');await wait(3.72)
    await go('log');await read('log',24)
    await wait(10);qa.press('f','KeyF')
    await go('board');await read('board',15)
    await go('seats');await read('seats',18)
    await go('exam');await read('exam',16)
    await go('switch:class');await wait(2.42)
    await go('switch:class');await map()
    await go('letter');await read('letter',21)
    await go('news');await read('news',24)
    await map()
    await go('phone');await wait(7.73)
    await go('drawer:secretary');await wait(3.76)
    await go('lock');assert(g.mode==='lock','lock')
    await wait(5.2);qa.click('aid');await wait(5.14)
    for(const i of combination(seed)){qa.press(i,'Digit'+i);await wait(.993)}
    qa.click('solve');await read('memo',22)
    await map()
    await go('power');assert(g.mode==='power','power')
    await wait(8);qa.click('solve');await wait(2.17)
    for(const i of [4,0,1,2,6,7,8,9,13,14,10,11,15]){
      let k=0
      while(g.run.wires[i]!==wired[i]&&k++<4){qa.click('wire:'+i);await wait(.683)}
      await wait(1.11)
    }
    assert(trace(g.run.wires).solved,'wire panel')
    await wait(3.214);qa.click('solve');await wait(12.211)
    await go('ledger');await read('ledger',22)
    await go('bell');await wait(12.1);await map()
    await go('stall');await wait(4.1)
    await go('sink');await wait(3.08)
    await go('umbrella');await read('card',20);await wait(8.233)
    await go('piano');await wait(2.18)
    await go('chimes');assert(g.mode==='chimes','chimes')
    await wait(3.71);qa.click('listen');await wait(6.44)
    qa.click('listen');await wait(6.39)
    for(const i of melody(seed)){qa.press(String(i),'Digit'+i);await wait(.71)}
    await read('tape',18)
    await wait(7.21);await map()
    await go('erase');await read('erase',21)
    await go('mic');await wait(2.3)
    await go('deck');assert(g.mode==='deck','tape deck')
    await wait(4.24)
    for(let i=0;i<seekTarget(seed);i++){qa.click('seek:1');await wait(.245)}
    await wait(2.1);qa.click('solve');await wait(24)
    await map()
    await go('list');await read('list',26)
    if(restore){
      await wait(3.541);await map()
      await go('handprint');await wait(3.42)
      await go('missing');assert(g.mode==='restore','name strip')
      await wait(5.63);qa.click('write');await wait(4.137)
      await go('seats');await read('seats',9)
      assert(g.run.flags.named,'restored seat')
      qa.press('j','KeyJ');qa.click('tab:heard')
      const replay=document.querySelector('.replay-line')
      if(replay){
        replay.click()
        assert(g.audio.replaying&&replay.getAttribute('aria-pressed')==='true','start notebook audio')
      }
      await wait(6.46);qa.click('close')
      assert(!g.audio.replaying,'stop notebook audio')
    }
    await wait(5.014);await go('deck')
    assert(g.mode==='decision','decision')
    await wait(7.31);qa.click('pick:'+choice);await wait(4.26);qa.click('solve')
    await ready();await wait(2.4)
    await go('gate');await ready();await wait(.72)
    assert(g.mode==='end'&&g.run.complete&&g.run.choice===choice,'ending')
    assert(g.run.found.length===12,'documents')
    meter.result=qa.summary();event('finished')
  }
  const result=run().catch(e=>{meter.error=e.stack;g.dropKeys();event('failed')}).finally(()=>{meter.done=true;meter.end=performance.now()})
  return {status,abort:()=>{abort=true},result}
}

