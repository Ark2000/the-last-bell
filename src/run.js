import {SaveStore} from 'web-fps-engine'
import {spawn,clamp,area,names,dist3} from './space.js'
import {documents,lines,melody,combination,circuit,trace,rotateWire} from './story.js'
import {doorIsLocked} from './director.js'
export const items=[
  [2,'總務處庫房鑰匙','Maintenance key'],
  [5,'音樂教室鑰匙','Music room key'],
  [6,'廣播室鑰匙','Studio key'],
  [6,'點名原帶','Master tape'],
  [8,'乘車名冊','Bus manifest']
]
export const saveKey='the-last-bell:2003'+(typeof __TEST__!=='undefined'&&__TEST__?':test':'')
export const defaultOptions={lang:0,volume:.72,sensitivity:1,brightness:1,steady:false,bob:true,grain:true,captions:true,dragLook:false,quality:'auto'}
export function loadOptions(data){
  const o={...defaultOptions}
  if(!data||typeof data!=='object')return o
  const ranges={volume:[0,1],sensitivity:[.27,2.65],brightness:[.7,1.68]}
  for(const [key,[lo,hi]] of Object.entries(ranges))if(Number.isFinite(data[key]))o[key]=clamp(data[key],lo,hi)
  for(const key of ['steady','bob','grain','captions','dragLook'])if(typeof data[key]==='boolean')o[key]=data[key]
  if(['auto','low','high'].includes(data.quality))o.quality=data.quality
  if(data.lang===1)o.lang=1
  return o
}
// Saves go through the engine's SaveStore under the same keys as before. Version 1 wraps the data in a
// small envelope; pre-migration saves (plain JSON, read as version 0) load unchanged. Storage is resolved
// on every call, so a page that loses or regains storage (sandboxed iframes, privacy modes) degrades to a
// memory slot instead of throwing.
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem?.(k)}
const slot=key=>new SaveStore(key,1,{0:data=>data},{storage})
export function recall(key=saveKey){
  try{return slot(key).load()??null}catch{return null}
}
export function store(key,value){
  try{return slot(key).save(value)}catch{return false}
}
export function fresh(seed=(Math.random()*0x7ffffffe)|0){
  const plane=circuit(seed)
  if(trace(plane).solved)plane[4]=rotateWire(plane[4],2)
  return {version:1,seed,stage:0,found:[],heard:[],visits:['class'],flags:{},flash:false,player:spawn(),
    switches:{},openDoors:{},wires:plane,choice:'',experience:0,tries:0,turns:0,distance:0,catches:0,events:0,clocks:0}
}
const inRange=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
export function loadRun(prev){
  if(prev?.version!==1||!Number.isSafeInteger(prev.seed)||!inRange(prev.seed,0,2147483647)||
     !Number.isInteger(prev.stage)||!inRange(prev.stage,0,9))return null
  if(prev.stage===9&&!['broadcast','erase'].includes(prev.choice))return null
  const r=fresh(prev.seed),p=prev.player
  r.stage=prev.stage;r.complete=prev.stage===9&&!!prev.complete;r.choice=prev.stage===9?prev.choice:''
  if(p&&inRange(p.x,-35.98,35.98)&&inRange(p.y,0,4.01)&&inRange(p.z,-9,34.51)&&
     !(p.y>2.01&&p.z>3.501)&&Number.isFinite(p.yaw)&&inRange(p.pitch,-1.45,1.45)){
    r.player={x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch}
  }
  const docs=documents(r.seed)
  for(const k of ['tries','turns','experience','catches','events','distance','clocks']){
    if(Number.isFinite(prev[k])&&prev[k]>=0)r[k]=prev[k]
  }
  if(Array.isArray(prev.found))r.found=[...new Set(prev.found.filter(id=>Object.hasOwn(docs,id)))]
  if(Array.isArray(prev.visits))r.visits=[...new Set(prev.visits.filter(id=>Object.hasOwn(names,id)))]
  if(Array.isArray(prev.heard))r.heard=prev.heard.filter(h=>h&&Object.hasOwn(lines,h.id)&&Object.hasOwn(names,h.place)).slice(-32)
  for(const k of ['openDoors','switches','flags'])if(prev[k]&&typeof prev[k]==='object')r[k]={...prev[k]}
  if(Array.isArray(prev.wires)&&prev.wires.length===16&&prev.wires.every((v,i)=>
    [0,1,2,3].some(j=>rotateWire(r.wires[i],j)===v)))r.wires=prev.wires.slice()
  r.flash=!!prev.flash
  return r
}
const captions={
  handprint:['碰觸玻璃','Touch the glass'],
  log:['翻閱值日簿','Read duty log'],board:['查看黑板','Inspect chalkboard'],seats:['查看座位表','Check seating chart'],
  exam:['閱讀考程','Read exam schedule'],readOther:['查看黑板','Inspect chalkboard'],missing:['查看三十二號座位','Examine seat 32'],
  letter:['撿起紙條','Read note'],news:['閱讀舊報紙','Read clipping'],ledger:['查閱就診紀錄','Open patient register'],
  bell:['按呼叫鈴','Press call bell'],power:['檢查緊急電源','Inspect emergency circuit'],gate:['推開鐵門','Push gate'],
  piano:['輕按琴鍵','Touch the keys'],chimes:['檢查打鐘機','Inspect chime unit'],deck:['操作錄音座','Use tape deck'],
  lock:['檢查導師抽屜','Inspect teacher’s drawer'],phone:['拿起話筒','Pick up receiver'],stall:['輕敲隔板','Knock on stall'],
  sink:['轉動水龍頭','Turn tap'],umbrella:['查看黑傘','Inspect umbrella'],mic:['靠近麥克風','Test microphone'],
  list:['查看乘車名冊','Read bus manifest'],erase:['閱讀覆錄說明','Read erasure slip']
}
export const pathIds=['log','lock','power','bell','umbrella','chimes','deck','list','deck','gate']
export const seekTarget=seed=>28+((seed>>6)%18)
export function interactions(g){
  const w=g.world
  const t=(a,b)=>g.options.lang?b:a
  function describe(target){
    if(!target)return ''
    if(target.room){
      const name=names[target.room][g.options.lang]
      return (target.open?t('關門','Close'):t('開門','Open'))+'  ·  '+name
    }
    if(target.id.startsWith('switch:'))return t('日光燈開關','Light switch')
    if(target.drawer&&target.id!=='lock')return target.drawer.open?t('關上抽屜','Close drawer'):t('拉開抽屜','Open drawer')
    return captions[target.id]?.[g.options.lang]||''
  }
  function activate(target){
    const r=g.run,id=target?.id,stage=r.stage
    if(!target||target.passive||g.transition||g.leaving)return
    const a=g.audio,d=g.director
    const message=(zh,en,sec)=>g.notice(t(zh,en),sec)
    const noise=n=>d.hear({...g.player},n)
    const found=k=>{if(!r.found.includes(k))r.found.push(k)}
    const read=k=>{found(k);g.checkpoint();g.ui.open('read',{id:k});a.burst(.296,.041,2246)}
    if(target.room){
      if(doorIsLocked(target,stage)){
        a.locked(target);noise(11)
        const msg=({
          music:['門鎖著。音樂股長一直把鑰匙帶在身上。','Locked. The music monitor used to keep the key on her.'],
          radio:['廣播室上了鎖。備用鑰匙放在音樂教室。','Locked. The spare studio key is kept in the music room.'],
          store:['需要庫房鑰匙。去一樓教職員辦公室找找。','Locked. Try the faculty office on 1F for the maintenance key.']
        })[target.room]
        message(...msg);return
      }
      if(target.open&&Math.abs(g.player.z)<.482&&Math.abs(g.player.x-target.x)<1.07){
        message('先讓開門口。','Step out of the doorway.');return
      }
      target.open=!target.open
      a.slide(target,target.open);noise(12.59)
      r.openDoors[target.id]=target.open
      return
    }
    if(id.startsWith('switch:')){
      const room=id.split(':')[1]
      r.switches[room]=r.switches[room]===false
      a.switch(target);noise(5.5);return
    }
    if(id.startsWith('drawer:')){
      const drawer=target.drawer
      drawer.open=!drawer.open;a.slide(target,drawer.open,true);noise(8.961)
      if(drawer.open){
        if(id==='drawer:secretary')message('底下刻著一行字。先看二乙黑板，再查座位表。','Scratched in the wood. Check the 2B board first, then the seating chart.')
        else message('一整疊逾期通知單。收件人都是我。','A stack of overdue slips. Every one addressed to me.')
      }
      return
    }
    if(id==='log'){
      found('log')
      if(stage===0)g.advance(1)
      read(id);return
    }
    if(id==='handprint'){
      a.knock(target,1);noise(8)
      if(!r.flags.knock){
        r.flags.knock=true
        g.delay(1.137,()=>a.knock({x:.57,y:5.681,z:-.31},2))
        g.delay(2.323,()=>message('我的手是乾的。掌心卻一直往下滴水。','My hand is dry. Water keeps dripping from my palm.'))
      }else message('手印在裡面。','The print is on the inside.')
      return
    }
    if(['board','seats','exam','letter','news','ledger','erase'].includes(id)){
      read(id);return
    }
    if(id==='lock'){
      if(stage>=2){target.drawer.open=!target.drawer.open;a.slide(target,target.drawer.open,true);if(target.drawer.open)read('memo');return}
      a.click();g.ui.open('lock');return
    }
    if(id==='phone'){
      noise(9);a.click()
      if(!g.voiceActive())g.say(stage<2?'phone':stage<6?'wait':'forget',target)
      return
    }
    if(id==='power'){
      if(stage<2){a.locked(target);return}
      if(stage>=3){message('廣播與呼叫鈴的迴路已接通。','PA and call bell online.');return}
      a.click();g.ui.open('power');return
    }
    if(id==='bell'){
      noise(14);a.tone(891,.526,.129,target);a.tone(696,.713,.113,target,.261)
      if(stage<3){message('呼叫鈴沒電了。','The call bell has no power.');return}
      if(!g.voiceActive()||stage===3)g.say('nurse',target,.526,stage===3)
      if(stage===3)g.advance(4)
      return
    }
    if(id==='umbrella'){
      a.burst(.693,.112,1326,target);noise(7)
      if(stage<4){message('傘還在滴水。傘柄上綁著保健室的腕帶。','Still dripping. An infirmary wristband is tied to the handle.');return}
      if(stage===4){found('card');g.advance(5);g.say('key',target,.659,true)}
      read('card');return
    }
    if(id==='piano'){
      a.key((r.flags.piano||0)%7+1,target);r.flags.piano=(r.flags.piano||0)+1
      noise(18)
      if(!r.flags.pianoHint){r.flags.pianoHint=true;message('旁邊的打鐘機還亮著。','The chime unit beside the piano is lit.')}
      return
    }
    if(id==='chimes'){
      if(stage>=6){read('tape');return}
      if(stage>=5){a.click();g.ui.open('chimes')}
      return
    }
    if(id==='mic'){a.burst(.633,.158,1252,target);a.tone(1167,1.137,.031,target,.083,'sine',918,.116,1.61);noise(25);return}
    if(id==='deck'){
      if(stage===6){g.ui.open('deck');a.click()}
      else if(stage===7){if(!g.voiceActive())g.say('court',target);message('錄音最後的聲音來自司令台。','The last voice on the tape came from the courtyard dais.')}
      else if(stage===8)g.ui.open('decision')
      else if(stage>8)message('播音結束。去一樓穿堂的鐵門。','Transmission ended. Go to the iron gate on 1F.')
      return
    }
    if(id==='list'){
      if(stage<7){message('一張被雨泡白的紙。麥克風裡有倒帶聲。','The rain washed it blank. A tape rewinds inside the microphone.');a.burst(1.37,.098,1634,target);return}
      if(stage===7){found(id);g.advance(8)}
      read(id);return
    }
    if(id==='gate'){
      if(stage===9){g.exitSchool();return}
      a.locked(target);noise(18)
      if(stage<2)message('鐵鍊鎖死了。門邊寫著「夜間離校請洽教職員辦公室」。','Chained shut. A note directs late departures to the faculty office.')
      else message('鐵鍊上纏著黑色的錄音帶。還有一個人沒點到。','Black tape winds through the chain. Someone is missing from roll call.')
      return
    }
    if(id==='readOther'){message('「行行重行行，與君生別離。」最後兩句被擦掉了。','“On and on you go. In life, we part.” The last two lines are gone.');return}
    if(id==='missing'){
      if(r.flags.named)message('三十二號，許雨晴。這次我寫對了。','No. 32, Hsu Yu-ching. I got it right this time.')
      else if(stage===8)g.ui.open('restore')
      else message('三十二號的名條空著。桌底下刻著我的名字。','The name strip on desk 32 is blank. My name is carved underneath.')
      return
    }
    if(id==='stall'){
      const replies=r.flags.stall?1:3
      a.knock(g.player,2);noise(15);g.delay(1.76,()=>a.knock({x:23.21,y:5.131,z:-1.35},replies));r.flags.stall=true
      return
    }
    if(id==='sink'){
      a.burst(2.146,.22,1957,target,0,'bandpass',.944,.714,.124);noise(9)
      message('水很溫。像是剛有人洗過手。','Warm water. As if someone just washed their hands.')
      return
    }
  }
  function solve(id,answer){
    const r=g.run
    if(id==='restore'&&r.stage===8&&!r.flags.named&&answer==='write'){
      r.flags.named=true
      const director=g.director
      director.entity.vanish(false);director.truce=9999;director.silence=8.3
      director.changes.class={kind:'on',left:8.12}
      director.report('seat')
      g.resume();g.checkpoint()
      const p={x:4.958,y:4.732,z:-3.846}
      for(let i=0;i<9;i++)g.audio.burst(.126,.072,1700+i*79,p,i*.129,'bandpass',.94,.45,.015)
      g.delay(2.233,()=>g.audio.knock(p,2))
      g.delay(3.592,()=>g.notice(t('走廊上的腳步聲停了。','The footsteps in the gallery have stopped.')))
    }else if(id==='lock'&&r.stage<2&&answer===combination(r.seed)){
      const drawer=w.drawers.find(d=>d.id==='lock')
      drawer.open=true;g.audio.slide(drawer.use,true,true)
      g.give('memo');g.advance(2);g.afterPuzzle('memo')
    }else if(id==='power'&&r.stage===2&&trace(r.wires).solved){
      g.audio.switch(g.player);g.advance(3);g.afterPuzzle()
      g.say('power',null,.844,true)
    }else if(id==='chimes'&&r.stage===5&&answer===melody(r.seed).join('')){
      g.audio.slide(g.player,true,true)
      g.give('tape');g.advance(6);g.afterPuzzle('tape');g.say('piano',null,.9,true)
    }else if(id==='deck'&&r.stage===6&&Math.abs(answer-seekTarget(r.seed))<=1){
      g.audio.tape(0);g.advance(7);g.afterPuzzle()
      const spot={x:-23.74,y:5.146,z:-4.51}
      g.say('roll',spot,.317,true);g.say('edit',spot,.328);g.say('court',spot,1.3)
    }else if(id==='decision'&&r.stage===8&&['broadcast','erase'].includes(answer)){
      g.choose(answer)
    }else{
      r.tries++;g.audio.fail();return false
    }
    return true
  }
  return {activate,describe,solve}
}

