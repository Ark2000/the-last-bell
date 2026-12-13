import {rotateWire,trace,melody,combination,pad,notes,wired} from './story.js'
import {clamp} from './space.js'
import {seekTarget} from './run.js'
const button=(act,body,cls='',extra='')=>`<button type="button" data-act="${act}" class="${cls}" ${extra}>${body}</button>`
const screw='<i class="screw"></i>'
const corners='<div class="hardware">'+screw.repeat(4)+'</div>'
const cabinet=(cls,inside)=>`<section class="machine ${cls}">${corners}${inside}</section>`
const digitButton=(i,n)=>`<div class="dial" data-roll="${i}">${button('up:'+i,'<i></i>','turn up','aria-label="+1"')}<div class="drum"><small>${(n+1)%10}</small><b>${n}</b><small>${(n+9)%10}</small></div>${button('down:'+i,'<i></i>','turn down','aria-label="−1"')}</div>`
const wireSVG=(v,live,i)=>{
  let paths=''
  for(let bit=0;bit<4;bit++)if(v&(1<<bit))paths+=`<path d="M25 25 L${['25 0','50 25','25 50','0 25'][bit]}"/>`
  return `<svg viewBox="0 0 50 50" aria-hidden="true"><g stroke="#121513" stroke-width="10">${paths}</g><g stroke="currentColor" stroke-width="6">${paths}</g><g class="glint" stroke="#f5d89a" opacity=".41" stroke-width="1.1">${paths}</g><circle cx="25" cy="25" r="8.2" fill="#191b18"/><circle cx="25" cy="25" r="6.2" fill="currentColor"/><path d="M21 25h8" stroke="#402916" stroke-width="2" transform="rotate(${(i*13+v*7)%178} 25 25)"/></svg>`
}
const reel='<span class="spool"><i></i></span>'
function cassette(code){
  return `<div class="cassette"><div class="tape-label"><b>Ａ</b>　${code}<i> C–60</i></div><div class="reels">${reel}<i></i>${reel}</div><div class="cassette-bottom"><i></i><i></i><i></i><i></i></div></div>`
}
export class PuzzlePanel{
  constructor(ui){
    this.ui=ui;this.g=ui.g;this.root=ui.panel
  }
  tr(zh,en){return this.g.options.lang?en:zh}
  two(zh,en){return [zh,en][this.g.options.lang]}
  open(mode){
    this.mode=mode;this.feedback='';this.cursor=0;this.digits=[0,0,0,0];this.sequence=[]
    this.clearAt=this.testAt=null;this.suggested=-1
    this.previewStart=null;this.pos=0;this.selected='';this.busy=false;this.pick=0;this.help=0
    this.puzzle()
  }
  get time(){return this.g.audio.ctx?.currentTime||performance.now()*.001}
  puzzle(){
    const r=this.g.run,u=this.ui,t=(a,b)=>this.tr(a,b),a=this.g.audio
    let cap,device,title,sub,actions='',cls=''
    if(this.mode==='lock'){
      cap=t('教職員辦公室　／　二年乙班','FACULTY OFFICE   /   CLASS 2B')
      title=t('導師的抽屜','The teacher’s drawer')
      sub=t('依黑板上的值日順序，輸入兩人的座號，各兩位數。','Enter both two-digit seat numbers, in chalkboard duty order.')
      device=cabinet('brass-lock',`<div class="roman">霧 川 高 中　<span>◆</span>　總 務 處</div><div class="keyline">${this.digits.map((n,i)=>digitButton(i,n)).join('')}</div><div class="lock-labels"><span>${t('值日生　一','FIRST')}</span><span>${t('值日生　二','SECOND')}</span></div>`)
      actions=button('solve',t('拉開抽屜','Pull drawer'),'solid')+button('aid',t('翻看筆記','Check notes'),'subtle')
    }else if(this.mode==='power'){
      cap=t('總務處庫房　／　備用電源','MAINTENANCE   /   BACKUP SUPPLY')
      title=t('緊急配電盤','Emergency circuit')
      sub=t('按一下轉動接線塊。接通兩個白色端子，避開紅色端子。','Rotate tiles to connect both white terminals. Keep the red one off.')
      const out=trace(r.wires)
      const cells=r.wires.map((v,i)=>button('wire:'+i,wireSVG(v,out.live.has(i),i),'wire'+(out.live.has(i)?' energized':'')+(i===this.suggested?' suggested':''),'aria-label="'+(i+1)+'"')).join('')
      const status=(name,lit,kind)=>`<span class="terminal ${kind} ${lit?'lit':''}"><i></i>${name}</span>`
      device=cabinet('electrics',`<div class="part-code">霧 川　／　緊急迴路　<span>備用</span></div><div class="schematic">
      <div class="supply">${t('電源','IN')}<i></i></div><div class="tiles">${cells}</div>
      ${status(t('漏水','WET'),out.danger,'danger')}${status(t('廣播','PA'),out.pa,'pa')}${status(t('呼叫鈴','CALL'),out.bell,'bell')}</div>`)
      actions=button('solve',t('送電','Engage'),'solid')+button('aid',t('檢查線路','Trace a wire'),'subtle')
      cls='power-puzzle'
    }else if(this.mode==='chimes'){
      cap=t('音樂教室　／　鐘聲編號 ０４','MUSIC ROOM   /   CHIME NO. 04')
      title=t('自動打鐘機','The chime unit')
      sub=t('先按「試聽」，再依序彈出六個音。','Listen, then repeat the six notes in order.')
      device=cabinet('organ',`<div class="speaker-slot"></div><div class="speaker-text">霧 川　自 動 打 鐘 機</div><div class="keys">
        ${notes.map((n,i)=>button('note:'+(i+1),'<i></i><span>'+(i+1)+'</span>','ivory','aria-label="'+n+'"')).join('')}
        ${[1,2,4,5,6].map(x=>'<i class="black-key" style="left:'+(100*x/7)+'%"></i>').join('')}</div>
        <div class="sequence">${new Array(6).fill('<b>·</b>').join('')}</div>`)
      actions=button('listen',t('▷　試聽','▷   Listen'),'solid')+button('reset',t('清除','Reset'),'subtle')+button('aid',t('抄下旋律','Write notes'),'subtle')
    }else if(this.mode==='piano'){
      return
    }else if(this.mode==='deck'){
      cap=t('廣播室　／　原帶　Ａ面','PA STUDIO   /   MASTER TAPE A')
      title=t('找回消失的四秒','The missing four seconds')
      sub=t('拖動磁帶找到兩道剪接痕。訊號最強時，按下播放鍵。','Scrub to the splice marks. Press Play where the signal is strongest.')
      const target=seekTarget(r.seed)
      device=cabinet('tape-unit',`<div class="tape-top">${cassette('８／２９　點名　原帶')}<div class="meter">
        <span>${t('訊號','SIGNAL')}</span>
        <div class="scale"><i></i></div>
        <b class="counter">00:00</b>
        </div></div><div class="track"><s style="left:${(target-2)*100/60}%"></s><s style="left:${(target+2)*100/60}%"></s>
        <input aria-label="${t('磁帶時間','Tape position')}" type="range" min="0" max="60" step="1" value="${this.pos}" id="tapePos"></div>
        <div class="transport">${button('seek:-1','◀◀','transport-btn')}${button('solve',t('▶　播放','▶  Play'),'transport-btn start-play')}${button('seek:1','▶▶','transport-btn')}</div>`)
      a.tape(.035)
    }else{
      cap=t('廣播室　／　十一時四十七分','PA STUDIO   /   11:47 PM')
      title=t('最後一個名字','The final name')
      sub=t('三十二號，許雨晴。六年前，你在這裡剪掉了四秒。','No. 32, Hsu Yu-ching. Six years ago you cut four seconds from this tape.')
      const choice=(act,name,desc,icon)=>button('pick:'+act,`<i>${icon}</i><span><strong>${name}</strong><small>${desc}</small></span>`,'choice '+(this.selected===act?'chosen ':'')+act)
      device=`<div class="choices">${choice('broadcast',t('報出她的名字','Call her name'),t('把缺席的四秒，播給整座校園聽。','Let the school hear the missing seconds.'),'▶')}
      ${choice('erase',t('覆錄成全員到齊','Record over her voice'),t('讓末班校車照舊開走。','Send the last bus away as before.'),'●')}</div>`
      if(this.selected)actions=button('solve',t('按下播音鍵','Go on air'),'solid')
    }
    const keep=this.root.scrollTop
    u.dialog(`<div class="puzzle ${cls}"><div class="kicker">${cap}</div><h2>${title}</h2><p class="instruction">${sub}</p>${device}
      <div class="feedback" aria-live="polite">${this.feedback}</div>
      <div class="actionbar">${actions}</div></div>`)
    this.root.scrollTop=keep
    if(this.mode==='lock')this.markDial()
    if(this.mode==='deck'){
      this.root.querySelector('#tapePos').oninput=e=>this.seek(+e.target.value)
      this.seek(this.pos,true)
    }
  }
  markDial(){
    this.root.querySelectorAll('.dial').forEach((d,i)=>{
      d.classList.toggle('active',this.cursor===i)
      const n=this.digits[i],cells=d.querySelector('.drum').children
      cells[0].textContent=(n+1)%10;cells[1].textContent=n;cells[2].textContent=(n+9)%10
    })
  }
  seek(value,quiet=false){
    const previous=this.pos
    this.pos=clamp(value,0,60)
    const root=this.root,k=clamp(1-Math.abs(this.pos-seekTarget(this.g.run.seed))/13)
    root.querySelector('#tapePos').value=this.pos
    root.querySelector('.counter').textContent=this.pos===60?'01:00':'00:'+pad(this.pos)
    root.querySelector('.scale i').style.transform='rotate('+(-53+105*k)+'deg)'
    root.querySelectorAll('.spool').forEach(s=>s.style.transform='rotate('+this.pos*28+'deg)')
    root.querySelector('.tape-unit').classList.toggle('strong',k>.87)
    const audio=this.g.audio
    audio.tape(.042*(1-k)+.009)
    if(!quiet&&this.pos!==previous)audio.scrub(this.pos-previous,this.pos-seekTarget(this.g.run.seed))
    if(k>.87)this.feedbackText(this.tr('有人在說話……','There’s a voice…'))
    else this.feedbackText('')
  }
  feedbackText(s){
    this.feedback=s
    const el=this.root.querySelector('.feedback')
    if(el)el.textContent=s
  }
  playNote(i){
    if(this.previewStart!==null||this.busy)return
    const a=this.g.audio
    a.key(i);this.g.director.hear(this.g.player,17)
    const row=this.root.querySelectorAll('.sequence b')
    this.sequence.push(i)
    row[this.sequence.length-1].textContent=i
    this.markKey(i);this.clearAt=this.time+.225
    if(this.sequence.length===6){
      this.busy=true;this.testAt=this.time+.513
    }
  }
  clearNotes(){
    this.sequence=[];this.root.querySelectorAll('.sequence b').forEach(el=>el.textContent='·')
    this.markKey(0);this.busy=false;this.testAt=null;this.previewStart=null
  }
  markKey(n){
    this.root.querySelectorAll('.ivory').forEach((el,i)=>el.classList.toggle('down',i===n-1))
  }
  tick(){
    if(this.mode!=='chimes')return
    if(this.previewStart!==null){
      const index=Math.floor((this.time-this.previewStart)/.681)
      if(index>=6){this.previewStart=null;this.markKey(0);return}
      if(index>=0){
        const n=melody(this.g.run.seed)[index]
        if(this.previewNote!==index){
          this.previewNote=index;this.g.audio.key(n);this.g.director.hear(this.g.player,18)
        }
        this.markKey((this.time-this.previewStart)% .681<.473?n:0)
      }
      return
    }
    if(this.clearAt&&this.time>this.clearAt){this.markKey(0);this.clearAt=null}
    if(this.testAt&&this.time>this.testAt){
      this.testAt=null
      if(!this.g.interact.solve('chimes',this.sequence.join(''))){
        this.feedbackText(this.tr('音序有誤。再聽一次。','The last note died away. Try listening again.'));this.clearNotes()
      }
    }
  }
  act(action,arg){
    const g=this.g,a=g.audio,r=g.run,t=(zh,en)=>this.tr(zh,en)
    if(action==='wire'){
      const idx=Number(arg)
      const keyboard=this.root.querySelector('.wire:focus-visible')
      r.wires[idx]=rotateWire(r.wires[idx]);a.click();r.turns++
      if(this.suggested===idx&&r.wires[idx]===wired[idx])this.suggested=-1
      this.feedback='';this.puzzle()
      if(keyboard)this.root.querySelectorAll('.wire')[idx].focus({preventScroll:true})
      return
    }
    if(['up','down'].includes(action)){
      this.cursor=+arg
      this.digits[this.cursor]=(this.digits[this.cursor]+(action==='up'?1:9))%10
      this.markDial();a.click();return
    }
    if(action==='note'){this.playNote(+arg);return}
    if(action==='pick'){
      this.selected=arg;a.click();this.puzzle();return
    }
    if(action==='listen'){
      if(this.previewStart!==null)return
      this.clearNotes();this.previewStart=this.time+.226;this.previewNote=null
      this.feedbackText('');a.click();return
    }
    if(action==='reset'){this.clearNotes();a.click();this.feedbackText('');return}
    if(action==='seek'){this.seek(this.pos+Number(arg));return}
    if(action==='aid'){
      a.click();this.help++
      if(this.mode==='lock'){
        const need=['board','seats'].filter(id=>!r.found.includes(id))
        if(need.length)this.feedbackText(t('缺少筆記，回二年乙班看看'+need.map(k=>k==='board'?'黑板':'後牆的座位表').join('和')+'。','Check the '+need.map(k=>k==='board'?'board':'seating chart on the back wall').join(' and ')+' in Class 2B.'))
        else this.feedbackText(g.docs.board.body[g.options.lang].split('\n')[4]+'　／　'+combination(r.seed).slice(0,2)+' · '+combination(r.seed).slice(2))
      }else if(this.mode==='power'){
        this.suggested=[4,0,1,2,6,7,8,9,13,14,10,11,15].find(i=>r.wires[i]!==wired[i])
        this.feedback=this.suggested===undefined?t('可以送電了。','Ready to power on.'):t('轉動亮框那格，讓缺口接上相鄰的銅線。','Rotate the highlighted tile to match its neighbors.')
        this.puzzle()
      }else this.feedbackText(melody(r.seed).join('　'))
      return
    }
    if(action==='solve'){
      if(this.mode==='decision'&&!this.selected)return
      const answer=this.mode==='lock'?this.digits.join(''):this.mode==='deck'?this.pos:this.selected
      if(!g.interact.solve(this.mode,answer)){
        if(this.mode==='lock'){this.cursor=0;this.markDial();this.feedbackText(t('抽屜沒開。注意座號的先後順序。','Still locked. Check the order of the duty students.'))}
        if(this.mode==='power')this.feedbackText(trace(r.wires).danger?t('紅燈亮了，先隔離進水的迴路。','Red light. Isolate the wet circuit.'):t('還有端子沒亮。','Both white terminals need power.'))
        if(this.mode==='deck')this.feedbackText(t('只聽見雜訊。找一下兩道接痕的中間。','Static. Try the middle of the two splice marks.'))
      }
    }
  }
  key(key){
    if(this.mode==='power'){
      const wires=[...this.root.querySelectorAll('.wire')]
      const i=wires.indexOf(document.activeElement)
      if(key.startsWith('Arrow')){
        const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[key]
        wires[i<0?4:(i+16+step)%16].focus({preventScroll:true})
        return true
      }
      if(i>=0&&['Enter','e','E',' '].includes(key)){this.act('wire',i);return true}
    }
    if(key==='Enter'&&document.activeElement?.matches?.('button:focus-visible')&&this.root.contains(document.activeElement))return false
    if(this.mode==='lock'){
      if(/^\d$/.test(key)){
        this.digits[this.cursor]=Number(key);this.cursor=(this.cursor+1)%4;this.markDial();this.g.audio.click();return true
      }
      if(key==='ArrowRight'||key==='ArrowLeft'){this.cursor=(this.cursor+(key==='ArrowRight'?1:3))%4;this.markDial();return true}
      if(['ArrowUp','ArrowDown'].includes(key)){this.act(key==='ArrowUp'?'up':'down',this.cursor);return true}
    }
    if(this.mode==='deck'&&['ArrowLeft','ArrowRight'].includes(key)){this.seek(this.pos+(key==='ArrowRight'?1:-1));return true}
    if(this.mode==='chimes'){
      if(/^[1-7]$/.test(key)){this.playNote(+key);return true}
      if(key===' '){this.act('listen');return true}
      if(key==='Backspace'){this.act('reset');return true}
    }
    if(key==='Enter'&&['deck','lock','power','decision'].includes(this.mode)){
      this.act('solve');return true
    }
    return false
  }
}

