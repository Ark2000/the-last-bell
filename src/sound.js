import {AudioEngine} from 'web-fps-engine'
import {clamp,mix,random,area,distance,dist3} from './space.js'
const PITCH=[261.626,293.665,329.628,349.228,391.995,440,493.883]
const pos=(node,p)=>{node.positionX.value=p.x;node.positionY.value=p.y;node.positionZ.value=p.z}
const aim=(p,t,ctx,dt=.16)=>p.setTargetAtTime(t,ctx.currentTime,dt)
const VOLUMES={opening:.35,here:.63,forget:.53,behind:.31,wait:.35}

export class Sound{
  // assets: web-fps-engine AssetManager holding the voice recordings as lazy payload blocks.
  constructor(options,assets=null){
    this.opts=options;this.assets=assets
    this.loading=new Map();this.recent=[]
    this.r=random(31139)
    this.remote=[];this.voice={};this.active=new Set();this.elapsed=0;this.idle=0
    this.rainLevel=.09;this.duck=1;this.buzzTimer=0;this.bellTime=0;this.pulse=0
  }
  start(){
    if(this.ctx){this.engine.resume();void this.engine.unlock();return}
    if(!(window.AudioContext||window.webkitAudioContext))return
    // The engine owns the context lifecycle (gesture unlock, user suspend). Bell keeps its own mix graph.
    this.engine=new AudioEngine({pauseOnHidden:false,panning:'equalpower'})
    const c=this.ctx=this.engine.ctx
    void this.engine.unlock()
    const comp=c.createDynamicsCompressor()
    comp.threshold.value=-15;comp.knee.value=19;comp.ratio.value=4.6;comp.attack.value=.005;comp.release.value=.19
    comp.connect(c.destination)
    this.meter=c.createAnalyser();this.meter.fftSize=1024
    this.master=this.gain(this.opts.volume,comp)
    this.master.connect(this.meter)
    this.direct=this.gain(.94,this.master)
    this.bed=this.gain(.78,this.master)
    this.voiceBus=this.gain(1.09,this.master)
    this.reverb=c.createConvolver()
    const impulse=c.createBuffer(2,Math.floor(c.sampleRate*2.62),c.sampleRate)
    for(let i=0;i<2;i++){
      const q=impulse.getChannelData(i)
      for(let j=0;j<q.length;j++){
        const t=j/c.sampleRate
        q[j]=t<.018?0:this.r.range(-1,1)*Math.exp(-t*2.88)*Math.min(1,(t-.018)*29)*.38
      }
      for(let sec of [.021,.034,.078,.123,.153])q[Math.floor(c.sampleRate*(sec+i*.0023))]+=this.r.range(.9,1.8)
    }
    this.reverb.buffer=impulse
    this.send=this.gain(.31,this.reverb)
    this.wet=this.gain(.796,this.master)
    this.reverb.connect(this.wet)
    this.noise=c.createBuffer(2,c.sampleRate*5,c.sampleRate)
    for(let i=0;i<2;i++){
      const a=this.noise.getChannelData(i)
      for(let j=0;j<a.length;j++)a[j]=this.r.range(-.93,.93)
    }
    this.hiss=this.loop(0,'bandpass',1650,.37)
    this.lowRain=this.loop(.026,'lowpass',690,.48)
    this.room=this.loop(.026,'lowpass',162,.55)
    this.tapeHiss=this.loop(0,'bandpass',2740,1.37)
    this.wind=this.loop(.018,'bandpass',352,.72)
    this.buzz=this.loop(0,'bandpass',246,8)
    this.buzzPan=this.panner({x:0,y:0,z:0},2,1)
    this.buzz.disconnect();this.buzz.connect(this.buzzPan);this.buzzPan.connect(this.bed)
    this.ac=this.oscLoop(120.04,.005,'sine',this.buzzPan)
    this.fanPan=this.panner({x:0,y:0,z:0},2,1)
    this.fanPan.connect(this.bed)
    this.fanAir=this.loop(0,'bandpass',285,1.44,this.fanPan)
    this.motor=this.oscLoop(58.4,0,'sine',this.fanPan)
    this.drone=this.gain(.001,this.bed)
    for(const hz of [48.987,49.47,73.36,98.19])this.oscLoop(hz,.11,'sine',this.drone)
    // Recordings decode on demand (Game.say asks ahead of time); the tape loop is wanted by the radio puzzle.
    this.want('roll')
  }
  // Decode one recording from the payload Blob. Only a handful of PCM buffers stay referenced here; the
  // AssetManager keeps the compressed bytes and its own LRU of decoded PCM.
  want(id){
    if(this.voice[id])return Promise.resolve(this.voice[id])
    if(!this.ctx||!this.assets||!this.assets.payload.has('voice/'+id))return null
    let p=this.loading.get(id)
    if(!p){
      p=this.assets.audio('voice/'+id,this.ctx).then(buf=>{
        this.voice[id]=buf
        this.recent=this.recent.filter(v=>v!==id);this.recent.push(id)
        while(this.recent.length>8){const old=this.recent.shift();if(old!=='roll'&&old!==this.spoken?.id)delete this.voice[old]}
        return buf
      },()=>null/* Subtitles carry every recording. */).finally(()=>this.loading.delete(id))
      this.loading.set(id,p)
    }
    return p
  }
  pending(id){return this.loading.has(id)}
  setVolume(){if(this.master)aim(this.master.gain,this.opts.volume,this.ctx,.041)}
  suspend(){if(this.engine)this.engine.suspend()}
  gain(value,dst){
    const g=this.ctx.createGain();g.gain.value=value;if(dst)g.connect(dst);return g
  }
  filter(type,hz,q=.7){
    const f=this.ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;return f
  }
  panner(p,ref=2,rolloff=1.04){
    const pan=this.ctx.createPanner()
    pan.panningModel='equalpower';pan.distanceModel='inverse';pan.refDistance=ref;pan.rolloffFactor=rolloff;pan.maxDistance=63
    pos(pan,p);return pan
  }
  route(p,wet=.32,ref=2,bus=this.direct){
    const n=p?this.panner(p,ref):this.gain(1)
    // A closed door or floor removes the crisp attack before the room tail.
    // Keep the PA legible: its cabinets are distributed along both galleries.
    if(p&&this.ear&&this.space&&dist3(this.ear,p)>2.5&&!this.space.clear(this.ear,p)){
      const speech=bus===this.voiceBus,slab=Math.abs(this.ear.y-p.y)>3.1
      const f=this.filter('lowpass',speech?2930:slab?670:1420,.57)
      n.connect(f);f.connect(this.gain(speech?.89:slab?.51:.68,bus))
    }else n.connect(bus)
    if(wet>0)n.connect(this.gain(wet,this.send))
    return n
  }
  loop(level,kind,hz,Q,dst=this.bed){
    const n=this.ctx.createBufferSource()
    n.buffer=this.noise;n.loop=true;n.playbackRate.value=this.r.range(.774,1.047)
    const f=this.filter(kind,hz,Q),g=this.gain(level,dst)
    n.connect(f);f.connect(g);n.start(0,this.r()*3.9)
    return g
  }
  oscLoop(hz,level,type,dst){
    const n=this.ctx.createOscillator(),g=this.gain(level,dst)
    n.type=type;n.frequency.value=hz;n.connect(g);n.start()
    return g
  }
  run(n,t,end,offset=0){
    this.active.add(n);n.onended=()=>{n.disconnect();this.active.delete(n)}
    if(n.buffer)n.start(t,offset);else n.start(t)
    n.stop(end)
  }
  stopAll(){
    if(!this.ctx)return
    this.stopReplay();this.stopVoice()
    for(const n of this.active){try{n.stop()}catch{}}
    this.active.clear();this.ear=null
    aim(this.fanAir.gain,0,this.ctx,.067);aim(this.motor.gain,0,this.ctx,.067)
    this.tape(0)
  }
  tone(freq,duration,amp,p=null,delay=0,kind='sine',to=null,attack=.007,wet=.5,ref=2){
    if(!this.ctx||this.opts.volume===0)return
    const c=this.ctx,t=c.currentTime+delay
    const osc=c.createOscillator(),g=c.createGain()
    osc.type=kind;osc.frequency.setValueAtTime(freq,t)
    if(to)osc.frequency.exponentialRampToValueAtTime(to,t+duration)
    g.gain.setValueAtTime(.00001,t)
    g.gain.exponentialRampToValueAtTime(Math.max(.00002,amp),t+attack)
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    osc.connect(g);g.connect(this.route(p,wet,ref))
    this.run(osc,t,t+duration+.04)
  }
  burst(duration,amp,hz,p=null,delay=0,filter='bandpass',Q=.8,wet=.4,attack=.009,ref=2){
    if(!this.ctx||this.opts.volume===0)return
    const c=this.ctx,t=c.currentTime+delay
    const n=c.createBufferSource();n.buffer=this.noise;n.loop=true
    n.playbackRate.value=this.r.range(.87,1.133)
    const f=this.filter(filter,hz,Q),g=c.createGain()
    g.gain.setValueAtTime(.00001,t)
    g.gain.exponentialRampToValueAtTime(Math.max(.00002,amp),t+attack)
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    n.connect(f);f.connect(g);g.connect(this.route(p,wet,ref))
    this.run(n,t,t+duration+.025,this.r()*4)
    return n
  }
  step(p,run=false,wet=false,wood=false,other=false,delay=0){
    const amp=(run?.26:.165)*(other?1.65:1),freq=this.r.range(.846,1.142)
    this.burst(.255,amp,wood?374:580,p,delay,'lowpass',.91,other?1.47:.41)
    this.tone((wood?142:91)*freq,.233,amp*.32,p,delay,'sine',60,.006,other?1.38:.26)
    this.burst(.13,amp*.39,1250*freq,p,delay+.036,'bandpass',.68,.43)
    if(wet||other)this.burst(.291,amp*.34,3310*freq,p,delay+.031,'bandpass',.86,.91,.014)
    if(other)this.tone(180*freq,.6,.027,p,delay+.062,'triangle',84,.009,1.61)
  }
  key(i,p=null,delay=0,amp=.168){
    const f=PITCH[i-1]||440
    for(let [r,g,len] of [[1,1,1.9],[2.013,.25,1.21],[3.007,.139,.91],[4.012,.061,.663]]){
      this.tone(f*r,len,amp*g,p,delay,'sine',f*r*.998,.009,.63)
    }
    this.burst(.069,.027,1446,p,delay)
  }
  bell(p=null,strength=1,delay=0){
    const base=435.19
    for(let j=0;j<2;j++){
      const heat=.217*strength*(j===0?1:.624)
      for(const [ratio,level,duration] of [[.5,.23,4.2],[1,1,5.2],[1.007,.47,4.5],[1.506,.3,3.4],[2.39,.52,2.85],[3.023,.36,1.66],[4.532,.14,1.027]]){
        this.tone(base*ratio,duration,heat*level,p,delay+j*.583,'sine',base*ratio*.988,.006,1.71,4.12)
      }
      this.burst(.166,.083*strength,2850,p,delay+.583*j,'bandpass',1.29,1.134)
    }
  }
  click(p=null,level=1){
    this.burst(.084,.109*level,1940,p,0,'bandpass',.71,.178)
    this.tone(476,.083,.051*level,p,.009,'triangle',244,.002,.2)
  }
  switch(p){this.click(p);this.burst(.214,.166,482,p,.018,'bandpass',1.02,.716)}
  slide(p,opening=true,drawer=false){
    this.burst(.563,.248,drawer?524:736,p,0,'bandpass',1.856,.83,.041)
    this.tone(opening?223:314,.594,.041,p,0,'triangle',opening?375:184,.107,.797)
    this.burst(.264,.261,351,p,drawer?.225:.5,'lowpass',1.1,1.29)
    this.tone(99,.28,.075,p,drawer?.25:.491,'sine',57,.008,.91)
  }
  locked(p){
    for(let j=0;j<3;j++){
      this.burst(.159,.129,1020,p,.071*j)
      this.tone(796+j*71,.22,.057,p,.068*j,'triangle',566)
    }
  }
  success(){
    this.click()
    this.tone(392,.89,.069,null,.034)
    this.tone(587,.868,.051,null,.184)
  }
  fail(){this.tone(92,.427,.088,null,0,'triangle',69);this.burst(.287,.091,670)}
  thunder(p,level=.7){
    this.burst(5.9,1.207*level,144,p,.19,'lowpass',.836,.762,.176,16)
    this.burst(4.4,.706*level,213,p,.53,'lowpass',1.84,.94,.186,16)
    this.burst(7.89,.769*level,81,p,.791,'lowpass',.979,.881,.535,16)
    this.tone(67,5.42,.123*level,p,.308,'sine',29,.443,1.29,16)
  }
  drip(p){
    const h=this.r.range(730,1380)
    this.tone(h,.113,.055,p,0,'sine',h*1.34,.004,1.59)
    this.burst(.15,.04,2530,p,.006)
    this.tone(h*.73,.26,.018,p,.065,'sine',h, .009,1.331)
  }
  knock(p,n=2){
    for(let i=0;i<n;i++){
      const t=i*.268
      this.burst(.331,.301,386,p,t,'bandpass',1.262,1.671,.006,3.54)
      this.tone(158,.525,.168,p,t,'sine',101,.006,1.91,3.54)
    }
  }
  growl(p=null){
    for(const f of [52,53.02,105.2,157.06])this.tone(f,2.773,.043,p,0,'sine',f*.8,.364,1.136,5.119)
    this.burst(2.69,.221,136,p,0,'lowpass',1.625,1.24,.163,6.116)
  }
  tape(level){
    if(!this.ctx)return
    aim(this.tapeHiss.gain,level,this.ctx,.051)
    if(!level&&this.grain){
      this.grain.g.gain.setTargetAtTime(.0001,this.ctx.currentTime,.017)
      this.grain=null
    }
  }
  scrub(delta,offset){
    const c=this.ctx,b=this.voice.roll
    if(!c||this.opts.volume<=0)return
    const t=c.currentTime,signal=clamp(1-Math.abs(offset)/12)
    if(t-(this.lastScrub??-1)<.043&&signal<.91)return
    this.lastScrub=t
    this.burst(.085,.037,1145+signal*830,null,0,'bandpass',.63,.21)
    this.tone(188+118*signal,.124,.017,null,0,'triangle',delta>0?262:153,.014,.16)
    if(!b||signal<.2)return
    // Read a short grain from the actual roll call. Reversing the transport
    // reverses the voice too. Near the splice the missing phrase is audible.
    if(delta<0&&!this.reverseRoll){
      const back=c.createBuffer(1,b.length,b.sampleRate)
      back.getChannelData(0).set(b.getChannelData(0));back.getChannelData(0).reverse()
      this.reverseRoll=back
    }
    if(this.grain){
      const prev=this.grain.g.gain
      prev.cancelScheduledValues(t);prev.setTargetAtTime(.0001,t,.013)
    }
    const n=c.createBufferSource(),f=this.filter('bandpass',1269,.82)
    const g=this.gain(.0001,this.direct)
    const start=clamp(b.duration-1.727+offset*.14,.001,b.duration-.22)
    const length=.11+.127*signal+.52*signal**8
    n.buffer=delta<0?this.reverseRoll:b
    n.playbackRate.value=(.886+.413*(1-signal))*(delta<0?.93:1)
    n.connect(f);f.connect(g)
    g.gain.setValueAtTime(.0001,t)
    g.gain.exponentialRampToValueAtTime(.513*signal*signal,t+.019)
    g.gain.setValueAtTime(.513*signal*signal,t+length*.62)
    g.gain.exponentialRampToValueAtTime(.0001,t+length)
    this.run(n,t,t+length+.04,delta<0?b.duration-start:start)
    this.grain={n,g}
  }
  stopVoice(){
    if(this.spoken){
      try{this.spoken.n.stop()}catch{}
      if(this.spoken.tail)try{this.spoken.tail.stop()}catch{}
    }
    this.spoken=this.held=null;this.speakingUntil=0
  }
  holdVoice(){
    const v=this.spoken
    if(!v||!this.active.has(v.n))return
    const offset=v.offset+Math.max(0,this.ctx.currentTime-v.t)*v.rate
    this.stopVoice()
    if(offset<v.n.buffer.duration-.018)this.held={id:v.id,p:v.p,offset}
  }
  continueVoice(){
    if(!this.held)return
    const {id,p,offset}=this.held
    this.held=null;this.announce(id,p,offset)
  }
  // The notebook has its own transport. Rewinding a memory must not move
  // the playhead of an announcement interrupted out in the hall.
  stopReplay(){
    const take=this.replaying
    if(!take)return
    this.replaying=null
    const t=this.ctx.currentTime
    take.level.gain.cancelScheduledValues(t)
    take.level.gain.setTargetAtTime(.0001,t,.006)
    take.n.stop(t+.04)
    take.finished()
  }
  replay(id,finished){
    const c=this.ctx,buf=this.voice[id]
    if(c&&!buf){const p=this.want(id);if(p){p.then(b=>{if(b)this.replay(id,finished)});return true}}
    if(!c||!buf)return
    this.stopReplay()
    this.start()
    const n=c.createBufferSource(),filter=this.filter('bandpass',1580,.51)
    n.buffer=buf;n.playbackRate.value=.963
    const t=c.currentTime+.035,level=this.gain(.0001,this.route(null,.39,2,this.voiceBus))
    n.connect(filter);filter.connect(level)
    const end=t+buf.duration/n.playbackRate.value
    level.gain.setTargetAtTime(.69,t,.012)
    level.gain.setTargetAtTime(.0001,end-.024,.006)
    this.replaying={n,level,finished}
    n.addEventListener('ended',()=>{
      if(this.replaying?.n===n){this.replaying=null;finished()}
    },{once:true})
    this.run(n,t,end+.02)
    return true
  }
  announce(id,p=null,offset=0){
    const c=this.ctx,buf=this.voice[id]
    if(c&&!buf)this.want(id)
    if(!c||!buf)return 4.5
    const radio=['power','first','phone','name','edit','roll','forget'].includes(id)
    const rate=['edit','roll','name'].includes(id)?.985:radio?.932:['behind','wait','count'].includes(id)?.828:.968
    const length=(buf.duration-offset)/rate
    const n=c.createBufferSource()
    n.buffer=buf;n.playbackRate.value=rate
    const f=this.filter('bandpass',radio?1330:1590,.516)
    const distortion=c.createWaveShaper()
    const curve=new Float32Array(4096)
    for(let i=0;i<curve.length;i++)curve[i]=Math.tanh(2.6*(i/2048-1))*.871
    distortion.curve=curve
    const g=this.gain(VOLUMES[id]??(radio?.534:.449))
    const mix=this.route(p,radio?.96:1.21,radio?7.8:4.87,this.voiceBus)
    const echo=c.createDelay(.5);echo.delayTime.value=radio?.153:.21
    n.connect(f);f.connect(distortion);distortion.connect(g);g.connect(mix)
    g.connect(echo);echo.connect(this.gain(radio?.116:.178,mix))
    const lead=offset?.015:.215,t=c.currentTime+lead
    for(let h=0;h<length;h+=.08)n.detune.setValueAtTime(6.33*Math.sin(h*4.7)+this.r.range(-5.4,4.6),t+h)
    this.run(n,t,t+length+.3,offset)
    if(!offset){
      this.burst(.792,.083,3525,p,0,'bandpass',.694,.73,.009,6)
      this.burst(.041,.177,1384,p,.087,'bandpass',.893,.76,.005,6)
    }
    const tail=this.burst(.241,.096,1397,p,length+lead-.02,'bandpass',.794,.83,.008,6)
    this.spoken={id,p,offset,n,t,rate,tail}
    this.speakingUntil=t+length+.18
    return length+lead+.18
  }
  update(dt,player,dir,world,level,quiet,stage,indoors=false){
    if(!this.ctx||this.ctx.state!=='running')return
    const c=this.ctx,l=c.listener,p={x:player.x,y:player.y+1.55,z:player.z}
    this.ear=p;this.space=world.space
    if(l.positionX){
      pos(l,p);l.forwardX.value=dir.x;l.forwardY.value=dir.y;l.forwardZ.value=dir.z
      l.upX.value=0;l.upY.value=1;l.upZ.value=0
    }else{l.setPosition(p.x,p.y,p.z);l.setOrientation(dir.x,dir.y,dir.z,0,1,0)}
    this.elapsed+=dt
    this.buzzTimer-=dt
    if(this.buzzTimer>0)return
    this.buzzTimer=.119
    const place=area(player),outdoors=place==='stage'||place==='court',gallery=place==='low'||place==='high'
    const outside=outdoors?1:gallery?.615:.219
    const duck=this.speakingUntil>c.currentTime?.437:1
    const damp=quiet?.14:1
    aim(this.bed.gain,duck*damp*(indoors?.46:.9),c,.337)
    aim(this.hiss.gain,.012+.067*outside,c,.67)
    aim(this.lowRain.gain,.047+.125*outside,c,.66)
    aim(this.wind.gain,(.013+.025*outside)*(1+.33*Math.sin(this.elapsed*.331)),c,1.04)
    aim(this.drone.gain,Math.min(.22,.008+.095*level+.09*level**2),c,1.35)
    aim(this.wet.gain,outdoors?.361:place==='wc'?1.19:.687,c,.59)
    let nearest=null,dist=500
    for(const l of world.renderer.lamps){
      if(l.kind!=='tube'||l.gain<.173)continue
      const d=Math.hypot(l.pos.x-p.x,l.pos.y-p.y,l.pos.z-p.z)
      if(d<dist){nearest=l;dist=d}
    }
    const hum=nearest&&dist<6?nearest.gain*(this.space.clear(p,nearest.pos)?1:.26):0
    if(hum)pos(this.buzzPan,nearest.pos)
    aim(this.buzz.gain,.017*hum,c,.286)
    aim(this.ac.gain,.006*hum,c,.214)
    // Hear each of the three blades pass, including the unpowered coast down.
    let rotor=null,closest=6.25
    for(const f of world.fans){
      if(f.zone!==place)continue
      const d=dist3(p,f.mesh.position)
      if(d<closest){rotor=f;closest=d}
    }
    const speed=rotor?clamp(Math.abs(rotor.v||0)*.61):0
    if(speed){
      const at=rotor.mesh.position
      aim(this.fanPan.positionX,at.x,c,.089)
      aim(this.fanPan.positionY,at.y,c,.089)
      aim(this.fanPan.positionZ,at.z,c,.089)
    }
    const pass=rotor?.phase?Math.cos(3*rotor.phase):0
    aim(this.fanAir.gain,speed*(.034+.021*pass),c,.087)
    aim(this.motor.gain,speed*(.005+.0018*pass),c,.214)
    const bell={x:-25.321,y:1.499,z:-7.45}
    if(stage===3&&c.currentTime>this.bellTime&&distance(p,bell)<26&&!quiet){
      this.bellTime=c.currentTime+4.766
      this.tone(871,.417,.117,bell,0,'sine',869,.026,1.35,4.81)
      this.tone(698,.689,.131,bell,.301,'sine',694,.021,1.35,4.81)
    }
    if(level>.51&&c.currentTime>=this.pulse&&!quiet&&!indoors){
      this.pulse=c.currentTime+mix(1.003,.537,level)
      this.tone(66,.252,.081*level,null,0,'sine',36,.023,.148)
      this.tone(72,.209,.048*level,null,.141,'sine',39,.022,.108)
    }
    if(this.elapsed>this.idle&&!quiet){
      this.idle=this.elapsed+this.r.range(1.49,5.21)
      if(this.r()<.6||place==='wc'){
        this.drip(place==='wc'?{x:21.283,y:4.872,z:-7.95}:{x:p.x+this.r.range(-4,4),y:p.y-1.22,z:gallery?3.481:p.z+this.r.range(-4,4)})
      }else{
        const insect={x:p.x+this.r.range(-7,7),y:p.y-.345,z:outdoors?p.z+this.r.range(-7,7):p.z< -4?-10.28:4.246}
        const freq=this.r.range(3350,4190)
        for(let j=0;j<6;j++)this.tone(freq,.087,.012,insect,.106*j,'sine',freq*1.046,.019,.447)
      }
    }
  }
}

