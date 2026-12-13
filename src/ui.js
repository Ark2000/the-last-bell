import {ROOMS,names,area,random,clamp} from './space.js'
import {roster,pad,tasks,hints,hintText,lines} from './story.js'
import {items,store,saveKey} from './run.js'
import {PuzzlePanel} from './puzzles.js'
const $=q=>document.querySelector(q)
const puzzles=['lock','power','chimes','deck','decision']
const button=(act,body,cls='',ext='')=>`<button type="button" class="${cls}" data-act="${act}" ${ext}>${body}</button>`
const icons={
  phones:'<path d="M3 14v-2a9 9 0 1 1 18 0v2"/><rect x="2.6" y="12" width="4.8" height="8.3" rx="2"/><rect x="16.6" y="12" width="4.8" height="8.3" rx="2"/>',
  lamp:'<path d="M13 3l8 8-5 4-4-1-7 7-3-3 7-7-1-4zM10 5l9 9"/>',
  journal:'<path d="M5 4h15v17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm-2 15a2 2 0 0 1 2-2h15M8 4v13m3-8h6"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  run:'<path d="M3 9l5-3 5 3-3 4 5 2 2 6M2 18l5-1 3-4m4-4 3 3 4-2"/><circle cx="15" cy="4" r="2"/>',
  hand:'<path d="M6 12V6q1.5-2 3 0v5-8q1.5-2 3 0v8-7q1.5-2 3 0v7-5q1.5-2 3 0v8l-1 5-3 2H9l-6-8q-.5-2 1.5-1L7 14"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  mark:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M7 12h10"/>',
  sound:'<path d="M3 9v6h4l5 4V5L7 9zM16 9q4 3 0 6m3-9q6 6 0 12"/>',
  home:'<path d="M3 12 12 4l9 8m-2-2v10H5V10"/>'
}
export function icon(name){
  return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'
}
function inkTitle(canvas){
  const W=1516,H=392
  canvas.width=W;canvas.height=H
  const r=random(81),c=canvas.getContext('2d',{willReadFrequently:true})
  c.textBaseline='middle';c.textAlign='center';c.fillStyle='#e2dec8'
  const offsets=[6,-1,-4,3]
  Array.from('末班鐘聲').forEach((s,i)=>{
    c.save();c.translate(166+i*355,188+offsets[i]);c.scale(.926,1)
    c.font='347px Ming,serif';c.fillText(s,0,0)
    c.restore()
  })
  c.save();c.translate(1443,238);c.rotate(.041)
  c.strokeStyle='#b44732';c.fillStyle='#bc4a33';c.lineWidth=6.7
  c.strokeRect(-42,-87,84,174);c.strokeRect(-38,-82,77,164)
  c.font='77px Pen,serif'
  c.fillText('霧',0,-44);c.fillText('川',0,36)
  c.restore()
  const img=c.getImageData(0,0,W,H),data=img.data
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const j=(y*W+x)*4
    if(!data[j+3])continue
    const n=r(),v=Math.sin(x*.077+y*.023)*Math.cos(y*.144)*.1
    const f=.891+.137*r()+v
    for(let l=0;l<3;l++)data[j+l]*=f
    if(n<.136)data[j+3]*=r()*.78
  }
  c.putImageData(img,0,0)
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<4000;i++){
    c.globalAlpha=r.range(.2,.99)
    const x=r()*W,y=r()*H,s=r()**3
    c.fillRect(x,y,.5+s*3.5,r.range(.5,4))
    if(r()<.094)c.fillRect(x,y,1.4,r()**3*61)
  }
  for(let i=0;i<138;i++){
    const x=r()*W,y=r()*H
    c.globalAlpha=r.range(.19,.9);c.beginPath();c.moveTo(x,y);c.lineTo(x+8,y+r()*96);c.strokeStyle='black';c.lineWidth=r.range(.45,1.94);c.stroke()
  }
}
function playerDiagram(p,lang){
  const t=(a,b)=>lang?b:a,z=area(p),x=clamp((p.x+36)/72),floor=p.y>=2?1:0
  let xPos=6+x*88,yPos=floor?28:61
  if(p.z<0)yPos-=clamp(-p.z/9)*18
  if(p.z>3.5){yPos=65+clamp((p.z-3.5)/31)*29;xPos=6+x*88}
  function row(f){
    const stair=(end)=>'<div class="stair '+(z===end?'now':'')+'"><i></i><small>'+t('梯',end==='east'?'E':'W')+'</small></div>'
    let h=stair('west')
    for(let r of ROOMS.filter(r=>r.y===f*4)){
      h+='<div class="plan-room '+(z===r.id?'now':'')+'"><small>'+r.code+'</small><b>'+r[lang?'en':'name']+'</b></div>'
    }
    h+=stair('east')
    return '<div class="plan-floor"><b>'+(f+1)+'F</b><div class="rooms">'+h+'</div><div class="balcony">'+t('走　廊','GALLERY')+'</div></div>'
  }
  return `<div class="schoolmap"><div class="plan-head">${t('霧川高中　北棟平面圖','WUCHUAN HIGH    /    NORTH WING')}<span>${t('西　←　　　→　東','W   ←      →   E')}</span></div>
    <div class="plan-body">${row(1)}${row(0)}
    <div class="plan-court"><span>${t('中 庭','COURTYARD')}</span><div class="court-lines"><i></i></div><b>${t('司 令 台','DAIS')}</b></div>
    <i class="you" style="left:${xPos}%;top:${yPos}%;transform:translate(-50%,-50%) rotate(${-p.yaw}rad)"></i></div>
    <div class="plan-caption"><i></i>${t('目前位置','You are here')}　·　${names[z][lang]}</div></div>`
}
const uiFrame=`
<section id="home" hidden>
  <div class="menu-shadow"></div>
  <div class="menu-content">
    <div class="heading">
      <div class="date-line"><i></i><span id="date"></span></div>
      <h1><canvas id="titleInk" aria-label="末班鐘聲"></canvas></h1>
      <div class="en-title">THE LAST BELL</div>
    </div>
    <nav id="actions"></nav>
  </div>
  <footer class="bottom"><span class="phones">${icon('phones')}<span id="phonesText"></span></span><div id="langs"></div></footer>
</section>
<div id="hud" hidden>
  <div id="edge"></div><div id="location"></div>
  <div id="reticle"></div><div id="interact"></div>
  <div id="notice" role="status"></div><div id="caption" aria-live="polite"></div>
  <div id="guide"></div><div id="touch">
    <div id="move-zone"><span id="stick"><i></i></span></div>
    <div class="mobile-top">${button('journal',icon('journal'))}${button('pause',icon('pause'))}</div>
    <div class="mobile-act">${button('sprint',icon('run'))}${button('flash',icon('lamp'))}${button('use',icon('hand'),'use')}</div>
  </div>
</div>
<div id="overlay" hidden><div id="panel" role="dialog" aria-modal="true"></div></div>
<div id="end" hidden></div>
<div id="boot"><div class="loading"><em>末</em><i></i><span>THE LAST BELL</span></div></div>
`
export class UI{
  constructor(g){
    this.g=g;this.el=$('#interface');this.el.innerHTML=uiFrame
    this.home=$('#home');this.hud=$('#hud');this.overlay=$('#overlay');this.panel=$('#panel')
    this.label=$('#interact');this.notice=$('#notice');this.caption=$('#caption')
    this.place=$('#location');this.guide=$('#guide');this.boot=$('#boot')
    this.puzzle=new PuzzlePanel(this)
    this.jTab='notes';this.hints=0;this.hintStage=-1
    this.el.addEventListener('click',e=>{
      const btn=e.target.closest('[data-act]')
      if(btn&&!btn.disabled){e.preventDefault();this.handle(btn.dataset.act);return}
      if(e.target===this.overlay&&g.mode!=='pause')this.close()
    })
    this.el.addEventListener('input',e=>{
      const k=e.target.dataset.opt;if(!k)return
      this.g.options[k]=+e.target.value
      const out=e.target.nextElementSibling
      if(out)out.textContent=Math.round(+e.target.value*100)+'%'
      this.saveSettings()
    })
    this.el.addEventListener('wheel',e=>{
      if(g.mode!=='lock')return
      const d=e.target.closest('[data-roll]');if(!d)return
      e.preventDefault();this.puzzle.act(e.deltaY<0?'up':'down',d.dataset.roll)
    },{passive:false})
    this.el.addEventListener('pointerover',e=>{
      const btn=e.target.closest('#actions button')
      if(btn&&g.mode==='menu')this.selectMenu([...$('#actions').children].indexOf(btn))
    })
    this.touchMode=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1024
    document.body.classList.toggle('mobile',this.touchMode)
  }
  get lang(){return this.g.options.lang}
  t(a,b){return this.lang?b:a}
  ready(){
    inkTitle($('#titleInk'))
    this.boot.classList.add('done')
    setTimeout(()=>this.boot.hidden=true,895)
    this.menu()
  }
  menu(){
    const g=this.g,t=(a,b)=>this.t(a,b)
    g.mode='menu';g.overlays.clear();g.release();this.overlay.hidden=true;this.hud.hidden=true;$('#end').hidden=true
    this.home.hidden=false;this.home.inert=false;this.home.classList.remove('covered')
    document.documentElement.lang=this.lang?'en':'zh-Hant-TW'
    $('#date').textContent=t('臺灣　・　民國九十二年','TAIWAN     ·     2003')
    $('#phonesText').textContent=t('建議使用耳機','Headphones recommended')
    const list=[]
    if(g.saved)list.push(['continue',g.saved.complete?t('返回最後的點名','Return to roll call'):t('繼續遊戲','Continue')])
    list.push(['new',g.saved?t('重新開始','New game'):t('開始遊戲','Start game')],['controls',t('操作說明','Controls')],['settings',t('遊戲設定','Settings')])
    $('#actions').innerHTML=list.map(([a,label])=>button(a,'<i class="pointer"><b></b></i><span>'+label+'</span>','menu-link','aria-label="'+label+'"')).join('')
    $('#langs').innerHTML=button('lang:0','繁體中文',this.lang?'':'current')+'<i></i>'+button('lang:1','ENGLISH',this.lang?'current':'')
    this.selectMenu(0)
  }
  selectMenu(j){
    const list=[...$('#actions').children]
    this.selected=(j+list.length)%list.length
    list.forEach((el,i)=>el.classList.toggle('selected',i===this.selected))
  }
  playing(){
    this.g.overlays.clear()
    this.g.audio.stopReplay()
    this.home.hidden=true;this.hud.hidden=false;this.overlay.hidden=true
    this.panel.innerHTML='';$('#end').hidden=true
    const labels=[['journal','隨身筆記','Notebook'],['pause','暫停','Pause'],['sprint','切換跑步','Toggle running'],['flash','手電筒','Flashlight'],['use','互動','Interact']]
    for(const [id,zh,en] of labels)$('#touch [data-act="'+id+'"]').setAttribute('aria-label',this.t(zh,en))
    $('#touch [data-act="sprint"]').classList.toggle('lit',this.g.touchSprint)
    this.lastLabel=null
  }
  open(mode,params={}){
    const g=this.g
    const before=g.mode
    if(mode==='settings'||mode==='controls')this.previous=before==='menu'?'menu':'pause'
    if(mode==='read'){
      this.docVia=params.via||'play'
      this.reading=params.id;this.docLang=this.lang
    }
    if(mode==='journal'){
      if(params.tab)this.jTab=params.tab
      if(this.hintStage!==g.run.stage){this.hints=0;this.hintStage=g.run.stage}
    }
    if(mode==='pause'||(mode==='controls'||mode==='settings')&&this.previous==='pause')g.audio.suspend()
    else if(before==='play'||before==='pause'&&mode==='journal')g.audio.holdVoice()
    g.mode=mode;g.overlays.push(mode,{data:params});g.release();g.dropKeys()
    this.overlay.hidden=false;this.hud.hidden=true
    this.home.classList.toggle('covered',true);this.home.inert=true
    this.overlay.dataset.mode=mode
    this.panel.className='dialog '+mode
    this.panel.scrollTop=0;this.overlay.scrollTop=0
    if(puzzles.includes(mode))this.puzzle.open(mode)
    else this.redraw()
  }
  dialog(body,close=true){
    this.panel.innerHTML=(close?button('close',icon('close'),'close','aria-label="'+this.t('關閉','Close')+'"'):'')+body
  }
  redraw(){
    const g=this.g,r=g.run,t=(a,b)=>this.t(a,b),mode=g.mode
    if(mode==='read'){this.renderDoc();return}
    if(mode==='journal'){this.journal();return}
    if(mode==='controls'){this.controls();return}
    if(mode==='settings'){this.settings();return}
    if(mode==='restore'){
      this.dialog(`<div class="kicker">${t('二年乙班　／　最後一排','CLASS 2B   /   BACK ROW')}</div>
        <h2>${t('沒有人坐的位子','An empty seat')}</h2>
        <p>${t('桌上有半截鉛筆。名條的紙磨得很薄，原來的字早就擦掉了。','A stub of pencil. Someone erased the name so many times the paper is almost worn through.')}</p>
        <div class="name-slip"><b>３２</b><em>許 雨 晴</em></div>
        <div class="actionbar">${button('write',t('寫回她的名字','Write her name'),'solid')}${button('close',t('放下鉛筆','Put the pencil down'),'subtle')}</div>`)
    }
    if(mode==='pause'){
      this.dialog(`<div class="kicker">THE LAST BELL　／　23:47</div><h2>${t('暫停','Paused')}</h2>
        <div class="pause-list">
        ${button('close',t('回到遊戲','Resume'))}
        ${button('journal',t('隨身筆記','Notebook'))}
        ${button('controls',t('操作說明','Controls'))}
        ${button('settings',t('遊戲設定','Settings'))}
        ${button('menu',t('儲存並回主畫面','Save and exit to title'))}</div>`)
    }
    if(mode==='confirm'){
      this.dialog(`<h2>${t('重新開始？','Start over?')}</h2><p>${t('目前的進度會被覆蓋，已看過的結局會保留。','This replaces your current save. Discovered endings are kept.')}</p><div class="actionbar">${button('begin',t('重新開始','New game'),'solid')}${button('close',t('取消','Cancel'),'subtle')}</div>`)
    }
  }
  controls(){
    const t=(a,b)=>this.t(a,b)
    const data=this.touchMode?[
      ['◉',t('左半邊拖曳移動','Drag on the left to walk')],['◎',t('右半邊滑動看四周','Drag on the right to look')],[icon('hand'),t('查看、使用、開關門','Inspect, use, open doors')],[icon('run'),t('切換跑步','Toggle running')],[icon('lamp'),t('開關手電筒','Flashlight')],[icon('journal'),t('查看地圖與線索','Map and clues')]
    ]:[
      ['W A S D',t('移動','Move')],['⇧ SHIFT',t('按住跑步','Hold to run')],[t('滑鼠','Mouse'),t('轉動視角　／　按住拖曳','Look around or drag to look')],['↑ ↓ ← →',t('微調視角','Keyboard look')],['E   /   ⚬',t('互動、開門、閱讀','Use or inspect (or click)')],['F',t('手電筒','Flashlight')],['TAB   /   J',t('筆記、文件、提示','Notebook, files, hints')],['M',t('校舍平面圖','School map')],['ESC',t('暫停或返回','Pause or back')]
    ]
    this.dialog(`<div class="kicker">THE LAST BELL　／　${t('操作','CONTROLS')}</div><h2>${t('操作說明','Controls')}</h2><div class="bindings">${data.map(([key,label])=>'<div><kbd>'+key+'</kbd><span>'+label+'</span></div>').join('')}</div>
      <p class="fineprint">${t('遊戲會自動儲存。腳步、門聲、手電筒，都可能引起注意。','Progress saves automatically. Footsteps, doors and light can draw attention.')}</p>${button('close',t('返回','Back'),'subtle')}`)
  }
  settings(){
    const t=(a,b)=>this.t(a,b),o=this.g.options
    const slider=(id,name,min,max)=>`<label class="slider"><span>${name}</span><input type="range" min="${min}" max="${max}" step="0.01" value="${o[id]}" data-opt="${id}"><output>${Math.round(o[id]*100)}%</output></label>`
    const toggle=(id,name)=>button('toggle:'+id,'<span>'+name+'</span><i></i>','toggle '+(o[id]?'on':''),'role="switch" aria-checked="'+o[id]+'"')
    const quality={auto:t('自動','Auto'),high:t('高','High'),low:t('效能','Low')}
    this.dialog(`<div class="kicker">THE LAST BELL　／　${t('偏好','PREFERENCES')}</div><h2>${t('遊戲設定','Settings')}</h2><div class="options">
      ${slider('volume',t('音量','Volume'),0,1)}${slider('brightness',t('亮度','Brightness'),.7,1.68)}${slider('sensitivity',t('視角靈敏度','Sensitivity'),.27,2.65)}
      <div class="select"><span>${t('畫面品質','Graphics')}</span><div>${Object.keys(quality).map(v=>button('quality:'+v,quality[v],o.quality===v?'on':'')).join('')}</div></div>
      ${toggle('captions',t('廣播字幕','Subtitles'))}${toggle('steady',t('減少閃爍','Reduce flashing'))}${toggle('bob',t('步行晃動','Head bob'))}${toggle('grain',t('底片顆粒','Film grain'))}${toggle('dragLook',t('拖曳轉向','Drag to look'))}
      <div class="select"><span>${t('語言','Language')}</span><div>${button('lang:0','繁體中文',this.lang?'':'on')}${button('lang:1','English',this.lang?'on':'')}</div></div></div>
      <div class="actionbar">${button('close',t('完成','Done'),'solid')}${button('full',document.fullscreenElement?t('離開全螢幕','Windowed'):t('全螢幕','Full screen'),'subtle')}</div>`)
  }
  saveSettings(){
    this.g.audio.setVolume();store(saveKey+':prefs',this.g.options)
    document.documentElement.lang=this.lang?'en':'zh-Hant-TW'
  }



  renderDoc(){
    const d=this.g.docs[this.reading],lang=this.docLang,t=(a,b)=>lang?b:a
    const named=!!this.g.run.flags.named
    const grid=d.kind==='seats'?'<div class="seating">'+roster.map((s,i)=>'<span class="'+(i===31?(named?'returned':'blackout'):'')+'"><b>'+pad(i+1)+'</b>'+(i===31&&named?'許雨晴':s)+'</span>').join('')+'</div>':''
    const body=d.kind==='seats'&&named?t('我只在桌上寫了一次。座位表上也有了她的名字。','I only wrote it on her desk. Now her name is on the chart, too.'):d.body[lang]
    const metadata=lang?(this.reading==='news'?'LOCAL NEWS   ·   31 AUG 1997':'WUCHUAN HIGH   ·   29 AUG 1997'):d.no
    this.dialog(`<article class="document ${d.kind||''}" lang="${lang?'en':'zh-Hant'}"><div class="doc-meta">${metadata}</div><h2>${d.title[lang]}</h2>${grid}<div class="doc-text">${body}</div>
    <div class="doc-foot"><span>${this.reading==='board'?t('二年乙班','Class 2B'):'霧川高中'}</span><i>${this.reading==='log'?'值日':'校印'}</i></div></article>
    <div class="doc-actions">${button('translate',lang?'繁體中文':'English','subtle')}${button('close',this.docVia==='journal'?t('回到筆記','Notebook'):t('收起','Put away'),'solid')}</div>`)
  }
  journal(){
    const g=this.g,l=this.lang,r=g.run,t=(a,b)=>this.t(a,b)
    g.audio.stopReplay()
    const tab=this.jTab
    let body=''
    const tabs=[['notes',t('線索','Clues')],['map',t('平面圖','Map')],['files',t('文件','Files')+'  '+r.found.length],['heard',t('聲音','Voices')]]
    if(tab==='notes'){
      const inv=items.filter(o=>o[0]<=r.stage)
      const seat=r.stage===8&&!r.flags.named?t('二乙最後一排，三十二號的名條還空著。','The name strip on desk 32 in the back row of 2B is still blank.'):''
      body=`<div class="objective"><div class="kicker">${t('接下來','NEXT')}</div><h3>${tasks[r.stage][l]}</h3>${seat?'<div class="pencil">'+seat+'</div>':''}</div>
      <div class="bag"><div class="kicker">${t('隨身物品','INVENTORY')}</div>${inv.length?inv.map(item=>'<span>◇　'+item[l+1]+'</span>').join(''):'<span>—</span>'}</div>
      <div class="help">${button('hint',this.hints===0?t('需要一點提示','Show a hint'):this.hints===1&&[1,5].includes(r.stage)?t('再給一個提示','One more hint'):t('收起提示','Hide hint'),'subtle')}
      ${this.hints?'<p>'+hintText(r.stage,r.seed,this.hints,l)+'</p>':''}</div>`
    }else if(tab==='map')body=playerDiagram(g.player,l)
    else if(tab==='heard')body='<div class="heard">'+(r.heard.length?r.heard.slice().reverse().map(h=>
      '<div><small>23:47　 ·　'+names[h.place][l]+'</small>'+
      (g.audio.voice[h.id]?button('voice:'+h.id,icon('sound')+'<span>'+t('重聽','Replay')+'</span>','replay-line','aria-pressed="false"'):'')+
      '<p>'+lines[h.id][l]+'</p></div>').join(''):
      '<p>'+t('只有雨聲。','Just the rain.')+'</p>')+'</div>'
    else body='<div class="files">'+(r.found.length?r.found.map((id,i)=>button('doc:'+id,'<i>'+pad(i+1)+'</i><span>'+g.docs[id].title[l]+'</span><b>›</b>')).join(''):'<p>'+t('還沒收集到文件。','No documents found yet.')+'</p>')+'</div>'
    this.dialog(`<div class="kicker">23:47　／　${names[area(g.player)][l]}</div><h2>${t('隨身筆記','Notebook')}</h2><div class="tabs">${tabs.map(([id,name])=>button('tab:'+id,name,tab===id?'active':'')).join('')}</div>
      <div class="journal-body">${body}</div>
      <div class="journal-foot"><span>${r.found.length} / ${Object.keys(g.docs).length}　${t('已收錄','COLLECTED')}</span>${button('close',t('回到遊戲','Resume'),'subtle')}</div>`)
  }
  close(){
    const g=this.g
    if(g.mode==='menu')return
    if((g.mode==='settings'||g.mode==='controls')&&this.previous==='menu'||g.mode==='confirm'){
      this.menu();return
    }
    if(g.mode==='controls'||g.mode==='settings'){this.open('pause');return}
    if(g.mode==='read'&&this.docVia==='journal'){this.open('journal',{tab:'files'});return}
    if(g.mode==='deck')g.audio.tape(0)
    g.resume()
  }
  handle(code){
    const [act,arg]=code.split(':'),g=this.g,mode=g.mode
    const t=(a,b)=>this.t(a,b)
    if(act==='lang'){
      g.options.lang=+arg;this.saveSettings()
      if(mode==='menu')this.menu()
      else this.redraw()
      return
    }
    if(act==='new'){if(g.saved)this.open('confirm');else g.begin();return}
    if(act==='begin'){g.begin();return}
    if(act==='continue'||act==='replay'){g.begin(true);return}
    if(act==='close'){this.close();return}
    if(act==='menu'){g.toMenu();return}
    if(act==='controls'||act==='settings'||act==='pause'||act==='journal'){
      if(g.transition||g.leaving)return
      if(act==='journal')this.jTab='notes'
      this.open(act);return
    }
    if(act==='translate'){this.docLang=1-this.docLang;this.renderDoc();return}
    if(act==='write'&&mode==='restore'){g.interact.solve('restore','write');return}
    if(act==='tab'){this.jTab=arg;this.journal();return}
    if(act==='voice'&&mode==='journal'){
      const b=this.panel.querySelector('[data-act="'+code+'"]')
      if(!b)return
      const playing=b.getAttribute('aria-pressed')==='true'
      g.audio.stopReplay()
      if(playing)return
      const mark=flag=>{
        b.setAttribute('aria-pressed',String(flag))
        b.querySelector('span').textContent=flag?t('停止','Stop'):t('重聽','Replay')
      }
      if(g.audio.replay(arg,()=>mark(false)))mark(true)
      return
    }
    if(act==='doc'){this.open('read',{id:arg,via:'journal'});return}
    if(act==='hint'){
      this.hints=(this.hints+1)%([1,5].includes(g.run.stage)?3:2)
      this.journal();return
    }
    if(act==='toggle'){g.options[arg]=!g.options[arg];if(arg==='dragLook')g.noCapture=false;this.saveSettings();this.settings();return}
    if(act==='quality'){g.options.quality=arg;g.view.resize();this.saveSettings();this.settings();return}
    if(act==='full'){
      const p=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()
      p?.then(()=>this.settings()).catch(()=>{})
      return
    }
    if(act==='use'){g.use();return}
    if(act==='sprint'){g.touchSprint=!g.touchSprint;$('#touch [data-act="sprint"]').classList.toggle('lit',g.touchSprint);return}
    if(act==='flash'){g.flash();return}
    if(puzzles.includes(mode))this.puzzle.act(act,arg)
  }
  key(ev){
    const g=this.g,mode=g.mode,key=ev.key
    if(mode==='menu'){
      if(key==='ArrowDown'||key==='ArrowUp'){this.selectMenu(this.selected+(key==='ArrowDown'?1:-1));ev.preventDefault();return}
      if(key==='Enter'||key===' '){
        if(document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return
        ev.preventDefault();$('#actions').children[this.selected]?.click()
      }
      return
    }
    if(mode==='end')return
    if(key==='Escape'||(key==='Tab'||ev.code==='KeyJ'||ev.code==='KeyM')&&mode==='journal'){
      ev.preventDefault();this.close();return
    }
    if(mode==='read'&&('eE '.includes(key)||key==='Enter')){
      if(document.activeElement?.tagName==='BUTTON'&&key==='Enter')return
      ev.preventDefault();this.close();return
    }
    if(puzzles.includes(mode)&&this.puzzle.key(key)){ev.preventDefault();return}
  }
  position(title,sec=3.513){
    this.place.innerHTML='<small>'+this.t('霧川高中　／　23:47','WUCHUAN HIGH   /   23:47')+'</small><b>'+title+'</b>'
    this.placeUntil=this.g.time+sec
  }
  update(dt){
    const g=this.g,mode=g.mode
    if(puzzles.includes(mode)){this.puzzle.tick();return}
    if(mode!=='play')return
    const key=g.focus
    const t=g.time,label=g.transition||g.leaving?'':g.interact.describe(key)
    if(label!==this.lastLabel){
      this.label.innerHTML=label?(this.touchMode?'':'<kbd>E</kbd>')+'<span>'+label+'</span>':''
      this.label.classList.toggle('active',!!label)
      $('#reticle').classList.toggle('active',!!label)
      this.lastLabel=label
    }
    const hide=g.transition||g.leaving
    $('#reticle').hidden=!!hide
    $('#edge').style.opacity=g.fear.toFixed(2)
    this.place.classList.toggle('visible',this.placeUntil>t&&!hide)
    this.guide.classList.toggle('visible',this.guideUntil>t&&!hide&&!g.caption)
    this.notice.classList.toggle('visible',g.message?.until>t&&!hide)
    if(this.notice.textContent!==g.message?.text)this.notice.textContent=g.message?.text||''
    const spoken=g.caption&&g.options.captions?g.caption:''
    if(this.caption.textContent!==spoken)this.caption.textContent=spoken
    this.caption.classList.toggle('visible',!!spoken)
    if(this.touchMode)$('#touch [data-act="flash"]').classList.toggle('lit',g.run.flash)
  }
  instruction(denied=false){
    const t=(a,b)=>this.t(a,b)
    const drag=denied||this.g.options.dragLook||this.g.noCapture||!this.g.pointerWish&&!document.pointerLockElement
    const keys=[['WASD',t('移動','Move')],['E',t('互動','Use')],['F',t('手電筒','Light')],['TAB',t('筆記','Notes')],['M',t('地圖','Map')],['ESC',t('暫停','Pause')]]
    if(drag)keys.splice(1,0,[t('滑鼠左鍵','Mouse'),t('拖曳轉向','Drag to look')])
    this.guide.innerHTML=this.touchMode?t('左側移動　右側轉向　靠近後點手掌','Left to move · Right to look · Hand to use'):
      keys.map(([a,b])=>'<span><kbd>'+a+'</kbd>'+b+'</span>').join('')
    this.guideUntil=this.g.time+13.168
  }
  ending(choice){
    const g=this.g,t=(a,b)=>this.t(a,b),good=choice==='broadcast'
    this.home.hidden=true;this.hud.hidden=true;this.overlay.hidden=true
    const el=$('#end')
    el.hidden=false;el.className=good?'dawn':'loop'
    const title=good?t('到。','Here.'):t('十七號，缺席。','No. 17, absent.')
    const body=good?t('六年後的第一聲上課鐘，終於在十一點四十八分響起。\n校車早就走了。鐵門外，兩把傘靠在一起。','For the first time in six years, the bell rang at 11:48.\nThe bus was long gone. Two umbrellas leaned against each other outside the gate.'):t('民國九十二年八月二十九日。家屬報案，陳柏安失蹤。\n最後一排靠窗的座位上，多了一把濕透的黑傘。','August 29, 2003. Chen Bo-an was reported missing.\nA dripping black umbrella appeared on the rear window seat.')
    const extra=g.run.flags.named?(good?t('隔天，工人在瓦礫裡找到一張座位表。三十二個名字，一個都沒少。','The next day, workers found a seating chart in the rubble. All thirty-two names were there.'):t('拆除工人找到了座位表。三十二號的字跡很新。十七號那一格，紙磨破了。','The workers found the seating chart. No. 32 was freshly written. The paper at No. 17 was worn through.')):''
    el.innerHTML=`<div class="end-card"><div class="kicker">${t('結局','ENDING')}　${good?'Ⅰ':'Ⅱ'}　／　${good?'23:48':'23:47'}</div><h2>${title}</h2><p>${body}${extra?'\n'+extra:''}</p>
      <div class="end-seal">霧川</div><div class="kicker">${t('拾得文件','DOCUMENTS')}　${g.run.found.length} / ${Object.keys(g.docs).length}　　 ${t('結局','ENDINGS')}　${g.endings.length} / 2</div>
      <div class="actionbar">${button('replay',t('回到點名之前','Return to roll call'),'subtle')}${button('menu',t('回主畫面','Main menu'),'subtle')}</div></div>`
  }
}

