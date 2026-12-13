import {Navigation,area,dist3,distance,clamp,mix,random} from './space.js'
const p3=(p,height=0)=>({x:p.x,y:p.y+height,z:p.z})
const locked=(room,stage)=>room==='store'&&stage<2||room==='music'&&stage<5||room==='radio'&&stage<6
export const doorIsLocked=(d,stage)=>locked(d.room,stage)
const decay=(value,dt)=>Math.max(0,value-dt)
function alignment(eye,dir,target){
  const dx=target.x-eye.x,dy=target.y-eye.y,dz=target.z-eye.z
  return (dx*dir.x+dy*dir.y+dz*dir.z)/Math.max(.01,Math.hypot(dx,dy,dz))
}

// The presence has a memory of the last stimulus, not a live pointer to a
// hidden player. Patrol and search use the same geometry as the two stairways.
export class Presence{
  constructor(d){
    this.d=d;this.g=d.g;this.w=this.g.world;this.space=this.w.space;this.r=d.r
    this.nav=new Navigation(this.space)
    this.state='away';this.p={x:0,y:0,z:0}
    this.yaw=0;this.seen=0;this.gaze=0;this.remaining=0;this.foot=0;this.speed=0;this.sightClock=0
    this.repath=0;this.path=[];this.doorCD=0;this.poseTime=0;this.searches=0;this.fade=0
  }
  get active(){return this.state!=='away'}
  get stage(){return this.g.run.stage}
  lookAt(p){return Math.atan2(p.x-this.p.x,p.z-this.p.z)}
  atDoor(){
    for(const d of this.space.doors){
      if(d.open||doorIsLocked(d,this.stage))continue
      if(Math.abs(d.base-this.p.y)<.66&&distance(d,this.p)<1.27){
        d.open=true;this.g.audio.slide(d,true);this.doorCD=3.5;return true
      }
    }
    return false
  }
  moveTo(p){
    if(!p)return
    this.goal=p3(p)
    this.path=this.nav.route(this.p,p,n=>n.z>=0||!locked(area(n),this.stage))
    if(this.path.length>1&&distance(this.p,this.path[0])<.25)this.path.shift()
    this.repath=this.r.range(1.33,2.39)
    this.stuck=0
  }
  patrolPoint(){
    // Without a sighting or a fresh sound, search an unlocked threshold
    // along this gallery. Keep the player out of the path selection.
    const level=this.p.y>2?4:0
    const doors=this.space.doors.filter(q=>q.base===level&&!doorIsLocked(q,this.stage)&&
      distance(this.p,q)>4&&distance(this.p,q)<21)
    const q=this.r.pick(doors)
    return {x:q?.x??clamp(this.p.x+this.r.pick([-10,10]),-32,32),y:level,z:1.08}
  }
  interest(p,strength,force=false){
    if(!this.active||this.state==='hunt'||this.state==='mirror'||this.state==='leaving')return
    const dist=dist3(this.p,p)
    const ear=this.space.clear(p3(this.p,1.45),p3(p,.73),null,true)?1:.68
    if(!force&&(dist>strength*ear||this.repath>.58&&this.state==='search'))return
    this.state='search';this.seen=0;this.remaining=Math.max(14,this.remaining)
    this.moveTo(p)
    this.memory=p3(p)
  }
  appear(mode='watch',at=null){
    if(this.active)return false
    const g=this.g,p=g.player,focus=p3(p,1.55),r=this.r
    const spots=[]
    const floor=p.y>2?4:0
    for(let i=0;i<16;i++){
      const x=clamp(p.x+r.range(7.6,23.6)*(i%2?1:-1),-34.02,34.02)
      spots.push({x,y:floor,z:r.range(1.17,2.45)})
    }
    if(floor===0||p.z>0)for(let i=0;i<8;i++)spots.push({x:r.range(-21,21),y:0,z:r.range(6,26)})
    if(!floor&&p.z>4)spots.push({x:p.x*.62,y:4,z:2.65})
    for(const d of this.space.doors)if(!doorIsLocked(d,this.stage))spots.push({x:d.x,y:d.base,z:-1.17})
    let best=at,score=-1e5
    if(!at)for(const s of spots){
      const dist=dist3(s,p)
      if(dist<7.4||dist>31||this.space.blocked(s.x,s.y,s.z,.38))continue
      const visible=this.space.clear(focus,p3(s,1.41),null,true)
      const dot=alignment(focus,g.dir,p3(s,1.51))
      const rank=(visible?(mode==='watch'?8:-3):0)+(mode==='watch'?2.75*dot:-2.8*dot)-Math.abs(dist-(mode==='watch'?14:11))*.26+r()*3
      if(rank>score){score=rank;best=s}
    }
    if(!best)return false
    this.state=mode;this.p=p3(best)
    this.yaw=this.lookAt(p)
    this.gaze=this.seen=this.foot=this.speed=this.repath=this.searches=0
    this.memory=null;this.path=[];this.goal=null;this.everSeen=false
    this.remaining=mode==='mirror'?6.2:r.range(21,33)+this.stage
    this.hesitation=r.range(3.1,6.7)
    this.doorCD=r.range(2.1,5.6);this.poseTime=0;this.challenge=this.stage>=6&&r()<.45
    if(mode==='search')this.interest(this.d.noiseP&&this.d.noise>.05?this.d.noiseP:this.patrolPoint(),44,true)
    if(mode==='watch'&&dist3(this.p,p)<18)g.audio.drip(p3(this.p,.05))
    this.d.report('presence:'+mode)
    return true
  }
  vanish(eerie=true){
    if(!this.active)return
    if(eerie){
      this.g.audio.burst(1.61,.229,1373,p3(this.p,1.44),0,'bandpass',.781,1.93,.257,4.1)
      this.d.blink=.282
      this.d.glimmer=.49
    }
    this.state='away';this.w.figure.hide();this.speed=0;this.path=[];this.goal=null
    this.d.truce=Math.max(this.d.truce,this.r.range(22,46)-this.stage*.78)
    this.d.encounters++;this.d.since=0;this.d.noise=0
    this.d.report('retreat')
  }
  stride(dt,speed){
    if(!this.path.length)return 0
    const p=this.p,orig=p3(p)
    let goal=this.path[0]
    while(goal&&distance(p,goal)<.105){this.path.shift();goal=this.path[0]}
    if(!goal)return 0
    const d=distance(p,goal)
    this.yaw+=Math.atan2(Math.sin(this.lookAt(goal)-this.yaw),Math.cos(this.lookAt(goal)-this.yaw))*Math.min(1,dt*4.55)
    if(this.doorCD<=0)this.atDoor()
    const len=Math.min(speed*dt,d)/Math.max(.01,d)
    this.space.move(p,(goal.x-p.x)*len,(goal.z-p.z)*len,.192)
    const done=distance(p,orig)
    this.stuck=done<.001?this.stuck+dt:0
    if(this.stuck>.6){
      this.atDoor()
      if(this.stuck>1.8){this.path=[];this.stuck=0}
    }
    this.foot+=done
    if(this.foot>.676){
      this.foot=0
      this.g.audio.step(p3(p,.035),false,true,false,true)
      this.w.traces?.mark(p,this.yaw,this.g.time)
    }
    return done/Math.max(.001,dt)
  }
  update(dt){
    if(!this.active)return
    const g=this.g,d=this.d,w=this.w,p=g.player,dir=g.dir
    const dist=dist3(p,this.p),diff=Math.abs(p.y-this.p.y)
    this.remaining-=dt;this.repath-=dt;this.doorCD-=dt;this.hesitation-=dt;this.poseTime+=dt
    if(this.state==='mirror'){
      this.yaw=piTowardMirror
      if(this.remaining<=0||area(p)!=='wc'){this.vanish(false);return}
      w.figure.pose(this.p,this.yaw,g.time,dt,0,true,true);return
    }
    const target=p3(this.p,1.454),eye=p3(p,1.526)
    const alignmentNow=alignment(eye,dir,target)
    const visible=dist<31&&this.space.clear(eye,target,null,true)
    this.visible=visible&&alignmentNow>.535
    const looking=visible&&alignmentNow>(dist<3?.87:.977)
    const caughtLight=g.run.flash&&visible&&alignmentNow>.857&&dist<16
    const knows=visible&&diff<2.3&&(dist<4.2||dist<9.512&&!d.dark||caughtLight||dist<12&&g.sprinting)
    this.seen=knows?this.seen+dt:decay(this.seen,dt*.66)
    this.gaze=looking?this.gaze+dt*(caughtLight?1.55:.66):decay(this.gaze,dt*2.1)
    if(knows)this.memory=p3(p)
    if(this.visible&&!this.everSeen){
      this.everSeen=true;d.glimmer=.28;g.audio.growl(this.p)
      d.lastThreat=g.time
    }
    if(this.gaze>(this.challenge?3.62:1.924)&&this.state!=='hunt'&&this.stage<8){
      this.vanish();return
    }
    if(!this.challenge&&this.state==='hunt'&&this.gaze>2.69&&caughtLight&&dist>2.38){this.vanish();return}
    if(dist>38||this.remaining<0||this.everSeen&&!visible&&this.remaining<8){
      this.vanish(!!this.visible);return
    }
    if(this.doorCD<=0&&this.state!=='hunt'){
      this.doorCD=this.r.range(6,12)
      if(this.r()<.569)d.interfere(this.p)
    }
    if(this.stage>=4&&this.state!=='hunt'&&this.seen>(this.challenge?.943:2.35)&&dist<8.36&&
       (dist<3.55||caughtLight||this.stage>=6||g.sprinting)){
      this.state='hunt';this.memory=p3(p);this.moveTo(this.memory)
      this.remaining=Math.max(this.remaining,12)
      d.report('hunt');g.audio.growl(this.p);d.lastThreat=g.time;d.blink=.264
    }
    let speed=0
    if(this.state==='watch'){
      if(visible)this.yaw=this.lookAt(p)
      if(visible&&dist<3.62&&this.stage<4){this.vanish();return}
      if(this.hesitation<=0&&(!this.visible||this.stage>=4)){
        if(this.memory||this.stage>=2)this.interest(this.memory||this.patrolPoint(),40,true)
        else if(this.hesitation< -6.2)this.vanish(false)
      }
    }else if(this.state==='search'){
      speed=this.stride(dt,.902+.055*this.stage)
      if(!this.path.length&&this.repath<=0){
        if(this.goal&&distance(this.p,this.goal)<1.588||this.searches>2){
          this.state='watch';this.hesitation=3.21;this.remaining=Math.min(this.remaining,8.634)
          if(!knows)this.memory=null
          d.interfere(this.p)
        }else{
          this.moveTo(this.memory||this.patrolPoint());this.searches++
        }
      }
    }else if(this.state==='hunt'){
      if(knows&&this.memory&&(this.repath<=.78||!this.path.length)&&(!this.goal||distance(this.goal,p)>.564))this.moveTo(this.memory)
      speed=this.stride(dt,(this.stage>6?2.72:2.31)*(caughtLight?.799:1))
      if(visible&&dist<1.15&&diff<.7){
        this.vanish(false);d.truce=62;g.caught();return
      }
      if(!this.path.length&&!knows&&this.seen<.61){this.state='watch';this.hesitation=2.617;this.remaining=6.04}
    }
    if(!this.active)return
    this.speed=mix(this.speed,speed,Math.min(1,dt*7))
    w.figure.pose(this.p,this.yaw,g.time,dt,this.speed,this.state==='watch'||this.visible&&dist<6)
  }
}
const piTowardMirror=Math.PI

export class Director{
  constructor(game){
    this.g=game;this.r=random(game.run.seed^0x55a51e3)
    this.region=area(game.player)
    this.visits=new Map();this.repeated=0;this.sequence=[];this.history=[]
    this.darkness=0;this.since=0;this.lastThreat=game.time;this.lastAt=game.time;this.next=24
    this.truce=32;this.relief=0;this.encounters=game.run.events||0;this.silence=0;this.blink=0;this.glimmer=0
    this.noise=0;this.noiseP=null;this.tension=0;this.flash=0;this.localTime=0
    this.cooldowns={};this.changes={};this.nextStorm=this.r.range(13,28)
    this.entity=new Presence(this);this.progress=game.run.stage
    if(game.run.flags.named&&this.progress===8)this.truce=9999
  }
  report(id){
    this.history.push({id,t:this.g.time,place:this.region})
    if(this.history.length>25)this.history.shift()
  }
  hear(p,loudness){
    this.noise=clamp(this.noise+loudness*.017,0,1.32)
    this.noiseP=p3(p)
    this.entity.interest(p,loudness)
    if(this.noise>.72&&this.g.run.stage>1&&this.truce<=0)this.next=Math.min(this.next,this.r.range(1.6,4.6))
  }
  milestone(stage){
    this.progress=stage;this.since=0;this.next=this.r.range(17,34)
    this.truce=Math.max(this.truce,stage>=6?12:18)
    this.report('stage:'+stage)
    this.glimmer=.223
    if(stage===3){this.blink=.517;this.silence=3.224}
    if(stage===5){
      this.entity.vanish(false)
      this.entity.appear('mirror',{x:23.89,y:4,z:-4.564})
      this.blink=.21
    }
    if(stage===7){this.silence=8.4;this.entity.vanish(false);this.truce=13}
    if(stage===8){
      this.entity.vanish(false)
      this.entity.appear('watch',{x:this.r.pick([-1.62,3.24]),y:0,z:14.59})
      this.flash=.698;this.g.audio.thunder({x:-12,y:17,z:30},.81)
    }
    if(stage===9){this.entity.vanish(false);this.truce=9999;this.silence=16}
  }
  interfere(origin){
    const g=this.g,w=g.world,r=this.r
    if(this.interferenceUntil>g.time)return
    this.interferenceUntil=g.time+r.range(9.4,16.3)
    const doors=w.space.doors.filter(d=>dist3(d,origin)<7.7&&distance(g.player,d)>1.361&&!doorIsLocked(d,g.run.stage))
    if(doors.length&&r()<.587){
      const d=r.pick(doors)
      d.open=!d.open;g.audio.slide(d,d.open);this.report('door')
    }else{
      const zone=area(origin)
      this.changes[zone]={left:r.range(3.87,9.6),kind:'off'}
      g.audio.switch(p3(origin,1.9));this.report('lights')
    }
  }
  wetSteps(){
    const g=this.g,p=g.player,y=p.y>2?4:0
    let s=g.dir.x>0?1:-1
    if(p.x*s>26)s*=-1
    const x=p.x+s*7.53,z=clamp(p.z+.25,.99,2.44)
    for(let i=0;i<8;i++){
      const step={x:x-s*i*.612,y,z:z+Math.sin(i*.717)*.13}
      g.delay(i*(.39+.019*i),()=>{
        if(g.run.stage>=9||this.entity.state==='hunt'||g.leaving)return
        g.world.traces.mark(step,-s*Math.PI/2,g.time)
        g.audio.step(p3(step,.052),false,true,false,true)
      })
    }
  }
  picking(){
    const g=this.g,p=g.player,r=this.r,stage=g.run.stage
    const silence=clamp((g.time-this.lastThreat)/83)
    let candidates=['footfall','bell','interference','chair','quiet','voice','phone','black','door']
    if(['low','high'].includes(this.region)&&stage>1&&!this.entity.active){
      for(let i=0;i<3+this.repeated;i++)candidates.push('wetSteps')
    }
    if(!this.entity.active&&this.truce<=0&&stage>0){
      const count=Math.floor(1+this.noise*4+silence*4+stage*.43+this.repeated*.18)
      for(let i=0;i<count;i++)candidates.push('presence')
    }
    if(this.region==='court'||this.region==='stage')candidates.push('across','across','voice')
    candidates=candidates.filter(id=>!this.cooldowns[id]&&!(stage===0&&(id==='voice'||id==='black'))&&!(id==='quiet'&&this.silence))
    const id=r.pick(candidates)||'footfall'
    this.cooldowns[id]=id==='presence'?34:id==='bell'?176:id==='wetSteps'?203:r.range(51,114)
    this.report(id)
    const behind={x:p.x-g.dir.x*r.range(2,4),y:p.y+1.4,z:p.z-g.dir.z*r.range(2,4)}
    if(id==='presence'){
      const mode=this.noise>.47||r()<.24?'search':'watch'
      this.entity.appear(mode)
    }else if(id==='wetSteps')this.wetSteps()
    else if(id==='footfall'){
      const x=p.x+r.pick([-4,4])
      for(let i=0;i<5;i++)g.audio.step({x:x+i*.47,y:p.y+3.944,z:p.z+.78},false,false,false,true,.469*i)
    }else if(id==='chair'){
      const spot={x:p.x+r.pick([-4,4]),y:p.y+.48,z:p.z>.9?-1.16:p.z-1.98}
      g.audio.tone(313,1.408,.064,spot,0,'sawtooth',184,.161,1.67,3.77)
      g.audio.burst(1.318,.276,836,spot,.086,'bandpass',1.447,.97,.281)
    }else if(id==='bell')g.audio.bell({x:p.x*.7,y:5.8,z:1.44},.53)
    else if(id==='quiet'){this.silence=r.range(4.953,9.673)}
    else if(id==='black'){
      this.blink=r.range(.36,.83);this.silence=1.7;g.audio.switch(behind)
    }else if(id==='voice'){
      if(!g.voiceActive())g.say(r.pick(['wait','behind','count']),behind)
    }else if(id==='phone'){
      const loc={x:-15.493,y:1.003,z:-5.312}
      for(let i=0;i<2;i++)for(let j=0;j<5;j++)g.audio.tone(882+j*21,.189,.089,loc,i*1.293+j*.087,'triangle',811,.003,1.28,8.391)
    }else if(id==='across'){
      this.changes.other={left:12,kind:'on'}
      g.audio.knock({x:12.04,y:5.36,z:0},3)
    }else if(id==='interference'){
      const room=r.pick(['class','other','staff','library','music','clinic'])
      this.changes[room]={left:r.range(5.13,14.76),kind:r()<.62?'on':'off'}
      g.audio.knock(behind,r.int(1,3))
    }else this.interfere(p)
    if(['black','voice','presence','chair','wetSteps'].includes(id))this.lastThreat=g.time
    this.since=0;this.relief=id==='presence'?16:r.range(6,14)
    this.next=r.range(31,56)-stage*1.45+this.relief*.4
  }
  update(dt){
    const g=this.g,p=g.player,place=area(p),stage=g.run.stage,r=this.r
    if(this.region!==place){
      this.region=place;this.localTime=0
      this.sequence.push(place);if(this.sequence.length>9)this.sequence.shift()
      const times=this.sequence.filter(q=>q===place).length
      this.repeated=clamp(this.repeated+(times>1?1.2:-.58),0,8)
      this.visits.set(place,(this.visits.get(place)||0)+1)
      if(this.repeated>4.1)this.next=Math.min(this.next,11.4)
      g.enter(place)
    }
    this.since+=dt;this.localTime+=dt;this.next-=dt;this.nextStorm-=dt
    const dark=!g.run.flash&&(g.run.switches[place]===false||['court','store','other','radio','west','east','library'].includes(place))
    this.dark=dark;this.darkness=clamp(this.darkness+dt*(dark?1:-.57),0,72)
    for(let k of ['blink','silence','truce','relief','glimmer','flash'])this[k]=decay(this[k],dt)
    this.noise=decay(this.noise,dt*.063)
    for(let k in this.cooldowns)this.cooldowns[k]=decay(this.cooldowns[k],dt)
    for(let k in this.changes)if((this.changes[k].left-=dt)<=0)delete this.changes[k]
    if(this.nextStorm<=0){
      this.nextStorm=r.range(46,101)
      this.flash=r.range(.491,.926)
      g.audio.thunder({x:r.range(-18,18),y:19,z:r.range(-9,32)},r.range(.49,.95))
    }
    let target=.044+stage*.034+this.darkness*.0027+this.repeated*.018+this.noise*.08+.15*clamp(this.since/51)
    if(this.relief>0)target*=.33
    if(this.entity.active){
      const near=clamp(1-dist3(this.entity.p,p)/16)
      target=Math.max(target,(this.entity.visible?.31:.18)+near*.43)
      if(this.entity.state==='hunt')target=.978
    }
    if(stage>=9)target=g.run.choice==='broadcast'?.02:.53
    this.tension=mix(this.tension,clamp(target),1-Math.exp(-dt*(target>this.tension?2.631:.569)))
    if(stage<9&&this.next<=0&&this.relief===0&&!g.voiceActive()&&!g.transition&&this.entity.state!=='hunt')this.picking()
    this.entity.update(dt)
  }
}

