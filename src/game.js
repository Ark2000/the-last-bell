import {Engine,AssetManager,I18n,OverlayManager} from 'web-fps-engine'
import {installProbe,probeReady} from 'web-fps-engine/qa'
import {Art,bakeTiles} from './art.js'
import bakeJobs from './bakes.js'
import {V} from './geometry.js'
import {View} from './renderer.js'
import {School} from './world.js'
import {Director} from './director.js'
import {Sound} from './sound.js'
import {UI} from './ui.js'
import {documents,lines,tasks} from './story.js'
import {loadOptions,fresh,interactions,recall,store,saveKey,loadRun} from './run.js'
import {random,area,dist3,names,spawn,clamp,ease,mix,distance} from './space.js'
import {inspect} from '../tests/worldcheck.js'
import {QA} from '../tests/walk.js'
import {journey} from '../tests/journey.js'

const el=document.getElementById('screen')
const roomNames=Object.keys(names)
const smooth=(x,y,k,dt)=>mix(x,y,1-Math.exp(-k*dt))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const radioSpots=[[-5.7,6.85,-1.04],[-17.98,6.8,.28],[17.92,6.8,.27],[-6,2.85,.24],[2.55,2.85,-8.19],[-6.3,2.82,-2.91],[6.78,3.71,30.58],[-24.337,5.3,-4.461],[6.24,2.928,-7.296]].map(([x,y,z])=>({x,y,z}))
export class Game{
  constructor(){
    this.mode='boot'
    this.saved=loadRun(recall())
    const seen=recall(saveKey+':endings')
    this.endings=['broadcast','erase'].filter(e=>Array.isArray(seen)&&seen.includes(e))
    this.options=loadOptions(recall(saveKey+':prefs'))
    this.run=fresh(this.saved?.seed)
    this.player=this.run.player
    this.dir=V();this.time=0;this.clock=0
    // Payload (voices as inert asset blocks, decoded off-thread) + BakeHost (worker pool, IndexedDB cache,
    // sliced main-thread fallback running the same generators).
    this.assets=new AssetManager({bake:{fallback:bakeJobs},pcmBudgetMB:24})
    this.i18n=new I18n({langs:['zh','en'],lang:this.options.lang?'en':'zh',detect:false})
    this.overlays=new OverlayManager({onPointer:want=>{if(!want)this.release()}})
    this.audio=new Sound(this.options,this.assets)
    this.ui=new UI(this)
    this.keys=new Set()
    this.touchSprint=false;this.stickX=0;this.stickY=0
    this.caption='';this.sounds=[];this.speaking=0
    this.callbacks=[];this.fear=0;this.menuT=0
    this.prev=performance.now();this.lastRender=0
    this.touchAim=new Map();this.pointerWish=false
    this.noCapture=!el.requestPointerLock||(self!==top&&window.origin==='null')
    this.overlayClock=0;this.acc=0
    this._state={time:0,fade:1,flash:0,fear:0,lightning:0,blackout:1}
    this._menuState={time:0,fade:1,lightning:0}
  }
  async build(){
    const engine=this.engine=await Engine.create({canvas:el,antialias:false,powerPreference:'high-performance'})
    if(__TEST__)installProbe({engine,assets:this.assets,audio:this.audio})
    // Material tiles bake in the worker pool while fonts load and the school geometry is assembled.
    const host=this.assets.bakes,tiles=bakeTiles(host)
    await Promise.all(['Ming','Pen'].map(name=>document.fonts.load('32px '+name,'末班鐘聲霧川高中')))
    await new Promise(requestAnimationFrame)
    const a=this.art=new Art()
    const v=this.view=new View(engine,a,this.options,host)
    v.rebakeTiles=()=>bakeTiles(host)
    this.camera=v.camera
    this.world=new School(v,a,this.run.seed)
    this.space=this.world.space
    this.interact=interactions(this)
    this.world.reset(this.run)
    await a.drain()
    engine.mark('labels-painted')
    a.setTiles(await tiles);a.releaseTiles=true
    await v.contactReady
    engine.mark('bakes-done')
    // Compile every scene program ahead of the first frame (parallel where KHR_parallel_shader_compile exists).
    this.drawMenu(0,true)
    await engine.compile(v.scene,v.camera)
    this.bind()
    if(__TEST__){
      window.game=this;window.inspectSchool=()=>inspect(this.world);window.qa=QA(this)
      window.runJourney=options=>(window.live=journey(this,window.qa,options)).status()
      if(window.__wfe)window.__wfe.game=window.qa
    }
    this.ui.ready()
    this.prev=performance.now()
    this.drawMenu(0)
    engine.add({update:()=>this.frame(performance.now()),resize:()=>this.view.resize(),restore:()=>this.restoreGPU()})
    engine.start()
    probeReady()
  }
  async restoreGPU(){
    await this.view.restoreGPU()
    if(this.mode==='menu')this.drawMenu(0)
  }
  tr(zh,en){
    this.i18n.lang=this.options.lang?'en':'zh'
    return this.i18n.pick(zh,en)
  }
  dropKeys(){
    this.keys.clear();this.stickX=this.stickY=this.vx=this.vz=0;this.drag=null
    this.touchAim.clear();this.stickId=null
    const stick=document.querySelector('#stick')
    if(stick){stick.classList.remove('active');stick.querySelector('i').style.transform=''}
  }
  request(){
    if(this.ui.touchMode||this.options.dragLook||this.noCapture||!el.requestPointerLock||document.pointerLockElement===el)return
    this.pointerWish=true
    try{
      const p=el.requestPointerLock()
      if(p?.catch)p.catch(reason=>this.captureDenied(reason))
    }catch(reason){this.captureDenied(reason)}
  }
  captureDenied(reason){
    if(!this.pointerWish||document.pointerLockElement===el)return
    this.pointerWish=false
    if(reason?.name==='SecurityError'||reason?.name==='NotSupportedError')this.noCapture=true
    if(this.mode==='play')this.ui.instruction(true)
  }
  release(){
    this.pointerWish=false
    if(document.pointerLockElement===el)document.exitPointerLock?.()
  }
  begin(continuing=false){
    const r=this.run=continuing&&this.saved?structuredClone(this.saved):fresh()
    this.player=r.player
    if(r.complete){
      r.complete=false;r.stage=8;r.choice=''
      r.heard=r.heard.filter(h=>!['name','here','go','forget'].includes(h.id))
      Object.assign(this.player,{x:-23.819,y:4,z:-2.921,yaw:0,pitch:-.232})
    }
    this.world.reset(r)
    if(this.space.blocked(this.player.x,this.player.y,this.player.z,.21))Object.assign(this.player,spawn())
    this.docs=documents(r.seed)
    this.transition=null;this.leaving=false;this.message=null;this.speaking=0;this.caption=''
    this.callbacks=[];this.sounds=[];this.fear=0;this.focus=null;this.bob=0;this.stride=0;this.walked=0
    this.sprinting=false;this.touchSprint=false;this.fov=67;this.jolt=0;this.autosave=6
    this.eyeY=this.player.y+1.552;this.time=r.experience||0
    this.audio.start();this.audio.stopAll()
    this.director=new Director(this)
    this.ui.hintStage=-1;this.ui.hints=0;this.ui.jTab='notes';this.ui.placeUntil=0
    this.ui.guideUntil=0
    this.resume()
    this.checkpoint()
    if(!continuing){
      this.startScene('wake',2.97)
      this.delay(3.13,()=>{
        this.ui.instruction()
        this.ui.position(this.tr('二年乙班','Class 2B'),5.2)
      })
      this.delay(15.76,()=>{if(this.run.stage===0)this.notice(this.tr('桌上有一本翻開的值日簿。','The duty log is open on the desk.'),5.05)})
      if(!this.persisted)this.delay(6.12,()=>this.notice(this.tr('瀏覽器已停用儲存，關閉分頁後進度會消失。','Saving is unavailable. Progress lasts until this tab closes.'),7))
    }else{
      this.ui.position(names[area(this.player)][this.options.lang])
      this.ui.instruction()
      this.notice(tasks[r.stage][this.options.lang],5.08)
    }
  }
  resume(){
    this.mode='play';this.ui.playing()
    this.dropKeys();this.audio.start();this.audio.continueVoice();this.request()
    this.prev=performance.now()
  }
  toMenu(){
    if(this.mode!=='end')this.checkpoint()
    this.leaving=false;this.transition=null;this.director=null
    this.audio.stopAll();this.audio.suspend()
    this.world.figure.hide()
    this.run=fresh(this.saved?.seed)
    this.player=this.run.player;this.world.reset(this.run)
    this.dropKeys();this.menuT=0;this.ui.menu()
  }
  checkpoint(){
    if(this.run.complete)return
    this.run.experience=this.time
    for(const d of this.space.doors)this.run.openDoors[d.id]=d.open
    this.run.events=this.director?.encounters||0
    this.saved=structuredClone(this.run)
    this.persisted=store(saveKey,this.saved)
  }
  give(id){if(!this.run.found.includes(id))this.run.found.push(id)}
  advance(stage){
    if(this.run.stage>=stage)return
    this.run.stage=stage
    this.director.milestone(stage)
    this.checkpoint()
    this.ui.hints=0
    if(stage===1){
      this.delay(2.184,()=>{this.audio.bell({x:-4.85,y:6.944,z:-.647},.76);this.say('first',null,2.54)})
    }
    this.delay(stage===9?11:1.44,()=>{
      if(this.run.stage!==stage||this.leaving)return
      this.notice(this.ui.touchMode?this.tr('線索已記入筆記。','Notebook updated.'):this.tr('筆記已更新　 ·　 TAB','Notebook updated   ·   TAB'),3.145)
    })
  }
  afterPuzzle(doc=null){
    this.resume();this.audio.success()
    if(doc){
      this.startScene('pickup',.637)
      this.delay(.68,()=>this.ui.open('read',{id:doc}))
    }
  }
  choose(answer){
    this.run.choice=answer;this.advance(9);this.resume()
    this.startScene('broadcast',answer==='broadcast'?15.64:14.52)
    const p={x:-23.911,y:5.184,z:-4.403}
    this.audio.click(p);this.audio.burst(.626,.111,2123,p)
    if(answer==='broadcast'){
      this.say('name',p,.582,true);this.say('here',{x:-24.311,y:5.41,z:-.247},.751)
      this.say('go',p,.391)
      this.delay(8.2,()=>{this.audio.bell(p,.64);this.director.flash=.58})
    }else{
      this.say('edit',p,.741,true);this.say('forget',null,.656)
      this.delay(7.234,()=>{this.audio.growl(p);this.director.blink=.654})
    }
    const end=this.transition.duration
    this.delay(end+.24,()=>this.notice(this.tr('樓下傳來鐵鍊落地的聲音。','Downstairs, a chain falls to the floor.'),5.1))
    this.delay(end+.03,()=>this.audio.locked({x:-20.01,y:4.25,z:.12}))
  }
  exitSchool(){
    this.leaving=true;this.dropKeys();this.message=null
    this.director.entity.vanish(false)
    this.audio.slide({x:0,y:1.15,z:-8.6},true)
    this.audio.growl({x:0,y:1,z:-11})
    this.startScene('leave',this.run.choice==='broadcast'?10.821:10.116)
    if(this.run.choice==='broadcast'){
      this.delay(2.77,()=>this.audio.bell(null,.536))
      this.delay(6.748,()=>this.say('here',{x:0,y:1.44,z:-16.898},0,true))
    }else{
      this.delay(3.68,()=>this.say('forget',null,.16,true))
      this.delay(6.041,()=>this.audio.bell(null,.49))
    }
  }
  endGame(){
    const choice=this.run.choice
    this.mode='end';this.release();this.dropKeys();this.world.figure.hide()
    this.run.complete=true
    this.saved=structuredClone(this.run);store(saveKey,this.saved)
    if(!this.endings.includes(choice))this.endings.push(choice)
    store(saveKey+':endings',this.endings)
    this.ui.ending(choice)
  }
  caught(){
    if(this.transition||this.leaving)return
    this.run.catches++
    this.startScene('lost',3.75)
    this.audio.bell(this.player,.371);this.audio.growl()
    this.delay(1.92,()=>{
      const p=this.player
      p.x=clamp(p.x,-33.3,33.3);p.z=1.787;p.y=p.y>2?4:0;p.yaw=p.x>0?Math.PI/2:-Math.PI/2;p.pitch=-.047
      this.eyeY=p.y+1.55;this.run.flash=false
    })
    this.delay(3.884,()=>this.notice(this.tr('我又聽見了自己的座號。別讓她靠得太近。','She called my number. Keep your distance.'),4.576))
  }
  startScene(id,duration){
    this.transition={id,start:this.time,duration,p:{...this.player}}
    this.dropKeys()
  }
  delay(seconds,fn){this.callbacks.push({t:this.time+seconds,fn})}
  voiceActive(){return !!this.sounds.length||this.speaking>0}
  say(id,pos=null,delay=0,replace=false){
    if(replace){this.sounds=[];this.speaking=0;this.caption='';this.audio.stopVoice()}
    this.sounds.push({id,pos,delay,hold:0})
    this.audio.want(id)
  }
  speech(dt){
    if(this.speaking>0){
      this.speaking-=dt
      if(this.speaking<=0)this.caption=''
      return
    }
    if(!this.sounds.length)return
    const q=this.sounds[0]
    if((q.delay-=dt)>0)return
    // A recording still decoding off-thread may hold its line briefly; captions never wait long.
    if(this.audio.pending(q.id)&&(q.hold+=dt)<1.5)return
    this.sounds.shift()
    let p=q.pos
    if(!p)p=radioSpots.reduce((a,b)=>dist3(a,this.player)<dist3(b,this.player)?a:b)
    this.speaking=Math.max(this.audio.announce(q.id,p),q.id==='here'?1.782:2.651)
    this.caption=lines[q.id]?.[this.options.lang]||''
    const heard=this.run.heard
    if(!heard.some(h=>h.id===q.id))heard.push({id:q.id,place:area(this.player)})
  }
  notice(s,seconds=4){this.message={text:s,until:this.time+seconds}}
  enter(id){
    const r=this.run,first=!r.visits.includes(id)
    if(first)r.visits.push(id)
    if(!this.transition&&(first||!['low','high','east','west','court'].includes(id)))this.ui.position(names[id][this.options.lang])
    if(!first||this.transition)return
    if(id==='high'){
      this.delay(2.672,()=>{if(!this.voiceActive())this.say('opening',null)})
      this.delay(6.275,()=>this.notice(this.tr('教室裡的日期，停在六年前。','The date in that classroom was six years ago.'),5.03))
    }
    if(id==='store')this.delay(1.741,()=>this.audio.knock({x:29.51,y:2.41,z:-7.228},2))
    if(id==='radio')this.delay(1.6,()=>this.audio.burst(1.578,.164,2017,{x:-23.87,y:5.316,z:-4.386}))
    if(id==='library')this.delay(2.213,()=>this.audio.burst(.546,.15,1117,{x:-7.23,y:5.56,z:-6.24}))
    if(id==='other')this.delay(3.22,()=>{this.director.changes.other={kind:'on',left:6.472};this.audio.switch({x:6.89,y:5.72,z:-.12})})
  }
  flash(){
    if(this.transition||this.leaving||this.mode!=='play')return
    this.run.flash=!this.run.flash;this.audio.click();this.jolt=.16
    this.director.hear(this.player,3.6)
  }
  aim(){
    const cam=this.camera
    cam.getWorldDirection(this.dir)
    this.focus=this.space.focus(cam.position,this.dir,u=>!u.passive)
    return this.focus
  }
  use(){
    if(this.mode!=='play'||this.transition||this.leaving)return
    const u=this.aim()
    if(u)this.interact.activate(u)
  }
  turn(dx,dy,touch=false){
    if(this.mode!=='play'||this.transition||this.leaving)return
    const k=this.options.sensitivity*(touch?.0047:.00215)
    const p=this.player
    p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.445,1.445)
  }
  bind(){
    // Resize, context loss/restore and the frame loop are owned by the engine (see build()).
    el.addEventListener('webglcontextlost',()=>{
      if(this.mode==='play'&&!this.leaving)this.ui.open('pause')
    })
    addEventListener('contextmenu',e=>{if(this.mode==='play')e.preventDefault()})
    addEventListener('blur',()=>{
      this.dropKeys()
      if(this.mode==='play'&&!this.leaving)this.ui.open('pause')
    })
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.mode==='play'&&!this.leaving)this.ui.open('pause')
    })
    document.addEventListener('pointerlockchange',()=>{
      const on=document.pointerLockElement===el
      if(on&&this.mode!=='play'){this.release();return}
      if(!on&&this.hadLock&&this.mode==='play'&&this.pointerWish&&!this.leaving)this.ui.open('pause')
      this.hadLock=on
    })
    document.addEventListener('pointerlockerror',()=>this.captureDenied())
    addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(this.mode!=='play'){if(!e.repeat)this.ui.key(e);return}
      const code=e.code
      if(['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyJ','KeyM'].includes(code))e.preventDefault()
      this.keys.add(code)
      if(e.repeat||this.leaving)return
      if(code==='Escape'||code==='KeyP'){this.ui.open('pause');return}
      if(this.transition)return
      if(code==='KeyE'||code==='Space')this.use()
      if(code==='KeyF')this.flash()
      if(['KeyJ','Tab','KeyM'].includes(code))this.ui.open('journal',{tab:code==='KeyM'?'map':'notes'})
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    el.addEventListener('pointerdown',e=>{
      if(this.mode!=='play'||e.pointerType==='touch')return
      if(e.button===2){this.flash();return}
      if(e.button!==0)return
      if(document.pointerLockElement===el){this.use();return}
      this.drag={x:e.clientX,y:e.clientY,total:0}
      el.setPointerCapture?.(e.pointerId)
    })
    addEventListener('pointermove',e=>{
      if(this.mode!=='play')return
      if(e.pointerType==='touch'){this.touchMove(e);return}
      if(document.pointerLockElement===el){
        // Some embedded browsers emit repeated screen-centre warps as raw
        // movement. Ignore the jumps and keep a usable drag camera.
        if(Math.hypot(e.movementX,e.movementY)>192){
          this.warps=(e.timeStamp-(this.warpTime||0)<955?(this.warps||0):0)+1
          this.warpTime=e.timeStamp
          if(this.warps>=3){
            this.noCapture=true;this.release()
            this.notice(this.tr('已切換成按住滑鼠拖曳轉向。','Drag to look. Click to interact.'),5.3)
          }
          return
        }
        this.turn(e.movementX,e.movementY)
      }else if(this.drag){
        const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y
        this.turn(dx,dy,true);this.drag.total+=Math.abs(dx)+Math.abs(dy)
        this.drag.x=e.clientX;this.drag.y=e.clientY
      }
    })
    addEventListener('pointerup',e=>{
      if(e.pointerType==='touch'){this.touchEnd(e);return}
      if(this.drag&&this.mode==='play'){
        const still=this.drag.total<7;this.drag=null
        if(still){
          this.use()
          if(this.mode==='play'&&!this.ui.touchMode)this.request()
        }
      }
    })
    addEventListener('pointercancel',e=>this.touchEnd(e))
    addEventListener('pointerdown',e=>{
      if(this.mode!=='play'||e.pointerType!=='touch'||e.target.closest('button'))return
      this.ui.touchMode=true;document.body.classList.add('mobile')
      this.touchAim.set(e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0,t:performance.now()})
      if(e.clientX<innerWidth*.419&&this.stickId==null){
        this.stickId=e.pointerId
        const stick=document.querySelector('#stick')
        stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px'
        stick.classList.add('active')
      }
    })
    window.addEventListener('pagehide',()=>{if(this.director&&!this.leaving&&!this.run.complete)this.checkpoint()})
  }
  touchMove(e){
    const d=this.touchAim.get(e.pointerId);if(!d)return
    if(this.stickId===e.pointerId){
      const x=e.clientX-d.x,y=e.clientY-d.y,n=Math.max(48,Math.hypot(x,y))
      this.stickX=x/n;this.stickY=y/n
      document.querySelector('#stick i').style.transform='translate('+this.stickX*32+'px,'+this.stickY*32+'px)'
    }else{
      const dx=e.clientX-d.x,dy=e.clientY-d.y
      this.turn(dx,dy,true);d.x=e.clientX;d.y=e.clientY
      d.dx+=Math.abs(dx);d.dy+=Math.abs(dy)
    }
  }
  touchEnd(e){
    const d=this.touchAim.get(e.pointerId)
    if(!d)return
    if(this.stickId===e.pointerId){
      this.stickId=null;this.stickX=this.stickY=0
      const stick=document.querySelector('#stick');stick.classList.remove('active');stick.querySelector('i').style.transform=''
    }else if(e.type==='pointerup'&&performance.now()-d.t<236&&d.dx+d.dy<13)this.use()
    this.touchAim.delete(e.pointerId)
  }



  movement(dt){
    const p=this.player,has=code=>Number(this.keys.has(code))
    if(!this.transition){
      p.yaw+=(has('ArrowLeft')-has('ArrowRight'))*dt*1.781*this.options.sensitivity
      p.pitch=clamp(p.pitch+(has('ArrowUp')-has('ArrowDown'))*dt*1.339*this.options.sensitivity,-1.445,1.445)
    }
    const f=this.transition?0:has('KeyW')-has('KeyS')-this.stickY
    const x=this.transition?0:has('KeyD')-has('KeyA')+this.stickX
    const n=Math.max(1,Math.hypot(f,x))
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
    this.sprinting=!!(has('ShiftLeft')||has('ShiftRight')||this.touchSprint)&&(f!==0||x!==0)
    const v=(this.sprinting?3.79:2.224)/n
    this.vx=smooth(this.vx,(-sin*f+cos*x)*v,17.66,dt)
    this.vz=smooth(this.vz,(-cos*f-sin*x)*v,17.66,dt)
    const fromX=p.x,fromZ=p.z
    if(!this.transition)this.space.move(p,this.vx*dt,this.vz*dt,.23)
    const len=Math.hypot(p.x-fromX,p.z-fromZ)
    this.walked+=len;this.run.distance+=len
    this.stride+=len*(this.sprinting?4.244:4.852)
    this.bob=smooth(this.bob,clamp(len/(dt||.01)/2.613),11,dt)
    this.eyeY=smooth(this.eyeY,p.y+1.552,dt>.055?43:22,dt)
    this.fov=smooth(this.fov,this.sprinting&&len>.016?71.376:67,4.67,dt)
    if(this.walked>(this.sprinting?.801:.724)){
      this.walked=0
      const place=area(p)
      this.audio.step({x:p.x,y:p.y+.117,z:p.z},this.sprinting,['wc','court'].includes(place),['music','library'].includes(place))
      this.director.hear(p,this.sprinting?18.78:5.267)
    }
  }
  orient(dt){
    const cam=this.camera,p=this.player,q=this.transition,t=this.time,b=this.options.bob?this.bob:0
    let height=this.eyeY+b*.027*Math.sin(this.stride*2)+.0032*Math.sin(t*1.446)
    let yaw=p.yaw,pitch=p.pitch,roll=b*.0092*Math.sin(this.stride),fov=this.fov,x=p.x,z=p.z
    let fade=1,glare=0
    if(q){
      const elapsed=t-q.start,f=clamp(elapsed/q.duration),u=ease(f)
      if(q.id==='wake'){
        const rise=ease(clamp((f-.1)/.88))
        height=p.y+mix(1.009,1.552,rise)
        pitch=mix(-.132,-.56,rise)
        yaw+=.227*(1-rise)
        roll=-.148*(1-rise)
        fov=mix(57,67,rise)
        fade=ease(clamp((f-.025)*1.982))
        if(f>=1)p.pitch=-.56
      }else if(q.id==='lost'){
        fade=1-ease(clamp(f*3.445))+ease(clamp((f-.611)*2.577))
        roll=.118*Math.sin(f*4.51)
      }else if(q.id==='broadcast'){
        const e=ease(clamp(f*3.78))*(1-ease(clamp((f-.739)*4)))
        pitch=mix(p.pitch,-.259,e);fov=67-14*e
        const desired=Math.atan2(p.x+23.74,p.z+4.471)
        yaw+=wrap(desired-p.yaw)*e
        if(this.run.choice==='erase')roll=-.033*Math.sin(t*.7)
      }else if(q.id==='leave'){
        const good=this.run.choice==='broadcast',look=ease(clamp(f*5.13))
        x=mix(p.x,0,look);yaw=p.yaw+wrap(-p.yaw)*look;pitch=mix(p.pitch,-.025,look)
        z=mix(p.z,good?-14.682:-12.134,ease(clamp((f-.148)*1.839)))
        if(good){
          const close=ease(clamp((f-.36)*1.75))
          pitch=mix(pitch,-.246,close);height=mix(height,1.216,close)
          yaw-=.053*close;fov=mix(67,44.9,close)
          fade=1-ease(clamp((f-.818)*5.52));glare=ease(clamp((f-.18)*2.07))*.136
        }else{
          if(f>.46){
            x=.862;z=-4.527;height=5.242;yaw=Math.PI*.5;pitch=-.143
            this.world.figure.pose({x:-3.865,y:4,z:-4.564},Math.PI*.5,t,dt,0,true)
            fade=ease(clamp((f-.46)*8.281))*(1-ease(clamp((f-.844)*6.41)))
            fov=mix(71,56,clamp((f-.46)*2))
          }else fade=1-ease(clamp((f-.337)*8.191))
        }
      }
      if(f>=1){
        this.transition=null
        if(q.id==='leave')this.endGame()
      }
    }
    cam.position.set(x,height,z)
    cam.rotation.set(pitch,yaw,roll,'YXZ')
    cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    this.aim()
    const d=this.director
    const danger=d.entity.state==='hunt'?clamp(1-dist3(p,d.entity.p)/14):0
    const phase=q?.id==='lost'?.73:0
    this.fear=smooth(this.fear,Math.max(danger*.66,phase,d.glimmer*.441),7.194,dt)
    const storm=d.flash*(this.options.steady?.015:(.45+.55*Math.max(0,Math.cos(d.flash*22))))
    this.jolt=Math.max(0,this.jolt-dt)
    const flash=this.run.flash&&!this.leaving?(1-this.jolt*.869):0
    const blackout=d.blink&&!this.options.steady?.297:1
    const st=this._state
    st.time=t;st.fade=fade;st.flash=flash;st.fear=this.fear;st.lightning=Math.max(storm,glare);st.blackout=blackout
    return st
  }
  update(dt){
    this.time+=dt
    this.speech(dt)
    // Fire due callbacks in place (no per-frame arrays). Callbacks queued while firing wait for the next frame.
    const cbs=this.callbacks,n=cbs.length
    if(n){
      let w=0
      for(let i=0;i<n;i++){const q=cbs[i];if(q.t<=this.time)q.fn();else cbs[w++]=q}
      if(this.callbacks===cbs){const added=cbs.length-n;if(added)cbs.copyWithin(w,n);cbs.length=w+added}
      else{cbs.length=w;this.callbacks.push(...cbs)}
    }
    if(this.mode!=='play')return
    this.movement(dt)
    this.world.update(this,dt)
    this.state=this.orient(dt)
    if(!this.transition&&!this.leaving)this.director.update(dt)
    else for(const k of ['blink','glimmer','flash'])this.director[k]=Math.max(0,this.director[k]-dt)
    if(this.mode==='end')return
    const d=this.director
    this.audio.update(dt,this.player,this.dir,this.world,d.tension,d.silence>0,this.run.stage)
    this.autosave-=dt
    if(this.autosave<=0&&!this.transition&&!this.leaving){this.checkpoint();this.autosave=8.249}
    this.ui.update(dt)
  }
  drawMenu(dt,prepare=false){
    // QA (test builds): hold the title scene still so golden-image checks compare like with like.
    if(__TEST__&&this.freezeMenu)dt=0
    this.menuT+=dt;this.time=this.menuT
    const v=this.view,cam=this.camera,t=this.menuT
    const a=cam.aspect
    const offset=clamp((a-.46)*.316,.051,.483)
    cam.position.set(21.912+.034*Math.sin(t*.153),5.415+.011*Math.sin(t*.416),1.196+.041*Math.cos(t*.146))
    cam.fov=a<.86?73:60
    cam.rotation.set(-.024+.0023*Math.sin(t*.136),Math.PI*.5+offset+.0065*Math.sin(t*.198),-.011,'YXZ')
    cam.updateProjectionMatrix()
    this.world.update(this,dt,true)
    const phase=t%45
    if(phase<23.4||phase>40.9){
      this.world.figure.pose({x:8.822,y:4,z:1.836},Math.PI*.513,t,dt,0,true)
    }else this.world.figure.hide()
    const flick=this.options.steady?0:Math.max(0,1-Math.abs(phase-23.4)*4.965,1-Math.abs(phase-40.9)*5.051)
    if(prepare)return
    const st=this._menuState
    st.time=t;st.lightning=flick*.412
    v.render(st)
  }
  frame(t){
    if(__TEST__&&this.testHold){this.prev=t;return}
    const elapsed=(t-this.prev)/1000
    this.prev=t;this.clock+=elapsed
    const dt=Math.max(.0001,Math.min(.097,elapsed))
    this.acc+=dt
    if(this.mode==='play'){
      this.update(dt)
      if(this.state)this.view.render(this.state)
      if(!document.hidden)this.view.performance(elapsed)
      this.acc=0
    }else if(this.mode==='menu'){
      if(this.acc>=1/33){this.drawMenu(this.acc);this.acc=0}
    }else if(this.mode!=='end'){
      this.ui.update(dt)
      if(this.acc>.136){
        if(this.ui.home.hidden&&this.state)this.view.render(this.state)
        else this.drawMenu(this.acc)
        this.acc=0
      }
    }
  }
}
const game=new Game()
game.build().catch(error=>{console.error(error);fail(error)})

