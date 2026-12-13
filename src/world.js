import {Space,random,area,dist3,clamp,ease,mix} from './space.js'
import {Batch} from './geometry.js'
import {building} from './building.js'
import {classroom} from './classroom.js'
import {grounds} from './grounds.js'
import {interiors} from './interiors.js'
import {Figure} from './visitor.js'
import {Traces,handprint} from './traces.js'
import {board} from './printing.js'
import {type} from './art.js'
import {studentChair} from './classroom.js'

export class School{
  constructor(renderer,art,seed){
    this.renderer=renderer;this.scene=renderer.scene;this.art=art;this.seed=seed
    this.space=new Space();this.r=random(8220051)
    this.clues=[];this.drawers=[];this.fans=[];this.gate=[];this.active={}
    this.glass=this.batch('glass')
    building(this,(w,r)=>{
      if(['class','other'].includes(r.id))classroom(w,r)
      else interiors(w,r)
    })
    grounds(this)
    this.figure=new Figure(this)
    this.traces=new Traces(this)
    this.print=handprint(this)
    this.strangeClass()
    this.initial=this.space.doors.map(d=>d.open)
    this.lightSequence=this.renderer.lamps.map(l=>this.r()*29)
    this.renderer.contact(this.space)
    this.renderer.bake()
  }
  batch(zone){return new Batch(this,zone)}
  clue(id,x,y,z,r=.32,opts={}){
    const use=this.space.interact(id,x,y,z,r,opts)
    const s=this.renderer.halo(x,y+.094,z,.247,.247,0xffdf91,.41)
    this.clues.push({s,use})
    return use
  }
  strangeClass(){
    const b=this.batch('class'),r=random(8041)
    const label=this.art.label('少一位',992,241,(c,w,h,r)=>{
      const msg='你又少數了一個'
      for(let j=0;j<msg.length;j++){
        c.save();c.translate(74+j*138,116+r.range(-14,14))
        c.rotate(r.range(-.12,.17));type(c,msg[j],0,0,136,'#eee0b9','Pen');c.restore()
      }
      for(let i=0;i<5500;i++)c.clearRect(r()*w,r()*h,r.range(.3,3),r.range(.3,3))
    },{cut:true,glow:.19})
    b.face(-5.672,5.951,-4.892,4.333,1.06,label,Math.PI/2,0,.047)
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      if(i===2&&j===2||i===3&&j===2||r()>.47)continue
      const x=-3.027+i*1.399,z=-7.541+j*1.506
      b.at(x+.142,5.237,z,0,()=>studentChair(b,0,0,0,0,r),Math.PI)
    }
    this.changed=b.finish({static:false})
    this.changed.visible=false
  }
  reset(run){
    this.seed=run.seed
    this.art.refresh='乙班黑板';board(this.art,run.seed,false)
    this.figure.hide();this.gateTime=0;this.chain.visible=true;this.pair.visible=false
    this.traces.clear();this.print.pane.visible=false;this.print.mark.hidden=true
    this.keyTag.visible=run.stage<5
    this.restored.visible=!!run.flags.named
    this.lastChair.visible=!!run.flags.chair
    this.chairBlock.disabled=!this.lastChair.visible
    this.changed.visible=false
    this.space.doors.forEach((d,i)=>{
      d.open=run.openDoors?.[d.id]??this.initial[i];d.t=d.open?1:0
    })
    this.drawers.forEach(d=>{d.open=d.id==='lock'&&run.stage>=2;d.progress=d.open?1:0})
    this.space.updateDoors(0,run.player)
  }
  update(g,dt,menu=false){
    const run=g.run,t=g.time,stage=run.stage,d=g.director,settings=g.options
    const changes=d?.changes||{}
    const flicker=!settings.steady
    this.keyTag.visible=stage<5
    this.restored.visible=!!run.flags.named
    if(run.flags.named&&!run.flags.chair&&!menu){
      const p=g.player,c=this.chairBlock
      const dx=c.x-p.x,dz=c.z-p.z
      if(Math.hypot(dx,dz)>1.47&&(area(p)!=='class'||dx*g.dir.x+dz*g.dir.z<-.16)){
        run.flags.chair=true;this.lastChair.visible=true;c.disabled=false
        g.audio.slide(c,true,true)
      }
    }
    const print=!menu&&(stage>=4||run.found.includes('letter'))&&!(stage===9&&run.choice==='broadcast')
    this.print.pane.visible=print;this.print.mark.hidden=!print
    this.print.pane.material.opacity=run.flags.knock?.31:.73
    if(t>=this.traces.expires)this.traces.mesh.visible=false
    if(stage>=6&&area(g.player)!=='class')run.flags.changed=true
    if(run.flags.changed)this.changed.visible=true
    this.pair.visible=!menu&&stage===9&&run.choice==='broadcast'
    if(menu)this.changed.visible=false
    this.space.updateDoors(dt,g.player)
    for(const l of this.renderer.lamps){
      const k=l.kind,z=l.zone
      let power=l.base
      if(k==='stop')power=stage<9?.047:run.choice==='erase'?.003:1
      if(k==='bell')power=stage===3?(.55+.45*Math.sin(t*4.71)):stage<3?.112:.023
      if(k==='power')power=stage>=3?.13:.91
      if(k==='air'||k==='console')power=stage<3?.08:stage===9?.17:1
      if(k==='clue'&&stage>0)power=.18
      const off=run.switches[z]===false
      if(k==='tube'||k==='board'||k==='desk'){
        if(z==='store'&&stage>=3)power=.81
        if(z==='other'&&stage>=5&&k==='tube')power=.072
        if(run.switches[z]===true&&k==='tube')power=Math.max(power,.35)
        if(off)power=.002
        if(stage===9&&run.choice==='erase')power*=.16
        if(stage===9&&run.choice==='broadcast'&&l.hall)power*=1.38
        if(changes[z])power=changes[z].kind==='on'?Math.max(.41,power):.003
        if(l.hall&&changes[l.pos.y>4?'high':'low'])power*=.03
        if(d?.blink>0&&flicker)power*=.073
        if(l.unstable&&flicker){
          const w=t+this.lightSequence[l.index]
          const f=1.39*Math.sin(w*.642)+.838*Math.sin(w*1.491)+.61*Math.cos(w*.291)
          power*=f>1.873?(Math.sin(w*31)>.45?.77:.131):.984+.016*Math.sin(w*25)
        }
        if(menu&&l.hall&&l.pos.x>16)power*=.676
      }
      if(k==='exit'&&flicker)power=.622+.307*Math.sin(t*2.193+l.index)
      if(menu&&k==='exit')power=1.267
      l.gain=power
    }
    for(const f of this.fans){
      const on=run.switches[f.zone]!==false
      const a=f.zone!=='class'||stage>=1||menu||t>19
      const speed=on&&a?f.speed*(stage>=7?-2:2.45):0
      f.v=mix(f.v||0,speed,1-Math.exp(-dt*.64));f.phase+=f.v*dt;f.mesh.rotation.y=f.phase
    }
    for(const it of this.drawers){
      it.progress=clamp(it.progress+(it.open?1:-1)*dt*3.23)
      const amt=ease(it.progress)
      it.mesh.position.set(it.dx*amt,0,it.dz*amt)
    }
    const targets=['log','lock','power','bell','umbrella','chimes','deck','list','deck','gate']
    for(const {use,s} of this.clues){
      const near=dist3(g.player,use)<7.21
      const seat=use.id==='missing'&&stage===8&&!run.flags.named
      s.visible=!menu&&near&&(use.id===targets[stage]||seat||['news','ledger','erase','letter','seats'].includes(use.id)&&!run.found.includes(use.id))
      if(s.visible){
        const k=.108+.037*Math.sin(t*3)+.072*Math.max(0,Math.sin(t*1.786))**7
        s.scale.set(k*1.39,k,1)
      }
    }
    this.gateTime=clamp((this.gateTime||0)+(g.leaving?dt*.486:-dt))
    this.chain.visible=stage<9||g.transition?.id==='broadcast'
    for(const {m,s} of this.gate)m.rotation.y=-s*1.412*ease(this.gateTime)
  }
}

