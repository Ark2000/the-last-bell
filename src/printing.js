import {paint,paper,seal,type,line} from './art.js'
import {duties,roster,pad} from './story.js'
const tau=Math.PI*2
const chalk='#e4e9d5',gold='#f1db88',rose='#f2a398'
export function board(art,seed,other=false){
  return art.label(other?'甲班黑板':'乙班黑板',1536,506,(c,w,h,r)=>{
    c.fillStyle=other?'#244741':'#235348';c.fillRect(0,0,w,h)
    // Broad left-to-right eraser strokes, chalk dust, ghost maths and scratches.
    for(let i=0;i<560;i++){
      c.save();c.translate(r()*w,r()*h);c.rotate(r.range(-.28,.28));c.fillStyle=r.pick(['#cae1cc08','#e6e9d507','#102f2d0d','#06232310'])
      c.fillRect(-133,-23,r.range(130,420),r.range(1,62));c.restore()
    }
    for(let i=0;i<30;i++){
      c.strokeStyle='#f1eed70a';c.lineWidth=r.range(2,23);c.beginPath()
      c.arc(r()*w,r()*h,r.range(36,214),r()*4,3+r()*3);c.stroke()
    }
    for(let i=0;i<30000;i++){
      c.fillStyle=r.pick(['#fffde713','#b2dfce1a','#0922221b']);c.fillRect(r()*w,r()*h,r.range(.5,3),r.range(.5,2.5))
    }
    function hand(str,x,y,size,col=chalk,rotation=0){
      c.save();c.translate(x,y);c.rotate(rotation)
      let xx=0
      for(const ch of str){
        const s=ch.charCodeAt(0)<128?.65:1
        c.save();c.translate(xx+size*.5*s,r.range(-2,2));c.rotate(r.range(-.058,.058))
        c.globalAlpha=r.range(.74,.98)
        type(c,ch,0,0,size*r.range(.92,1.04),col)
        c.restore();xx+=size*s
      }
      c.restore()
    }
    function stroke(x,y,u,v,col=chalk,w=2){
      for(let i=0;i<3;i++)line(c,x+r.range(-1,1),y+r.range(-1,1),u+r.range(-1,1),v+r.range(-1,1),col+'b0',w*.61)
    }
    function ellipse(x,y,rx,ry,col){
      c.strokeStyle=col;c.lineWidth=2.7;c.beginPath();c.ellipse(x,y,rx,ry,-.06,0,tau);c.stroke()
    }
    if(!other){
      hand('八月廿九日　星期五',45,44,34,gold,-.016)
      stroke(39,74,425,70,gold,2)
      hand('三角函數的圖形',49,126,43)
      hand('y = A sin ( ωx + θ )',80,194,35)
      hand('週期',52,287,30)
      hand('2π',178,260,31);stroke(152,282,233,279)
      hand('|ω|',152,308,32)
      hand('振幅　|A|',50,378,34)
      stroke(323,345,754,345);stroke(382,462,382,232)
      stroke(382,232,375,247);stroke(382,232,388,247);stroke(754,345,736,339)
      hand('y',345,223,27);hand('x',760,366,28)
      for(let i=0;i<382;i++)stroke(335+i,345-78*Math.sin((i-47)*.022),336+i,345-78*Math.sin((i-46)*.022),gold,2.75)
      for(let i=0;i<5;i++){
        const xx=382+i*71.4
        stroke(xx,339,xx,352)
        hand(['0','π/2','π','3π/2','2π'][i],xx-14,370,23)
      }
      for(let i=0;i<2;i++)for(let j=0;j<11;j++)stroke(450+j*21,267+i*156,462+j*21,267+i*156,'#dae1ce',.9)
      stroke(815,36,809,468)
      hand('晚自習後',858,82,47,gold,.008)
      hand('司令台集合',840,155,52)
      stroke(842,189,1136,178,rose,3.5)
      hand('記得帶傘！',855,263,41,rose,-.043)
      hand('清點人數',881,349,38)
      hand('再上車',940,410,36)
      stroke(1179,23,1188,481)
      hand('值日生',1256,60,48,gold)
      const pair=duties(seed)
      for(let i=0;i<2;i++)hand((i+1)+'  '+roster[pair[i]-1],1226,137+i*77,51)
      stroke(1211,277,1507,270)
      hand('應到  32',1230,336,45);hand('實到  31',1230,420,45)
      ellipse(1438,421,59,44,rose)
    }else{
      hand('八月廿九日　星期五',55,54,36)
      hand('國文　／　古詩十九首',85,153,48,gold)
      hand('行行重行行　與君生別離',136,263,61)
      hand('相去萬餘里　各在天一涯',152,367,61)
      stroke(1106,20,1099,480)
      hand('今日值日',1203,67,45)
      hand('王郁婷',1244,151,45)
      hand('邱建中',1244,217,45)
      hand('關燈　關窗',1160,404,48,rose)
    }
    for(let i=0;i<24000;i++){
      c.fillStyle=r.pick(['#183c3a43','#133a3261','#1d423a42']);c.fillRect(r()*w,r()*h,r.range(1,3.2),r.range(.5,2.8))
    }
    for(let i=0;i<49;i++){
      const x=r()*w,y=r()*h
      line(c,x,y,x+r.range(-61,61),y+r.range(-9,9),'#e9eed532',.65)
    }
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#00150f42');g.addColorStop(.15,'#081b1600');g.addColorStop(.9,'#061f1905');g.addColorStop(1,'#e9ead827')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  },{rough:.58})
}
export function chart(art){
  return art.label('座位表',468,548,(c,w,h,r)=>{
    paper(c,w,h,r)
    type(c,'霧川高中　二年乙班',w/2,31,29,'#262e29','Ming')
    type(c,'座　位　表',w/2,74,34,'#202622','Ming')
    c.fillStyle='#40615a';c.fillRect(135,100,199,32)
    type(c,'講　　臺',w/2,116,22,'#f2e8ce')
    for(let i=0;i<32;i++){
      const x=17+(i%4)*110,y=146+Math.floor(i/4)*45
      c.strokeStyle='#315049bb';c.strokeRect(x,y,103,40)
      type(c,pad(i+1),x+17,y+19,17,'#883832')
      type(c,roster[i],x+65,y+19,21,'#182023','Pen','center',72)
      if(i===31)for(let j=0;j<23;j++)line(c,x+32+r()*8,y+8+r()*27,x+96,y+r()*37,'#2a3232',r.range(1,3.5))
    }
    type(c,'八十六學年度　暑期輔導',188,524,18,'#373726')
    seal(c,'教務處印',428,508,25)
  })
}
export function printed(art,id){
  return art.label('printed-'+id,280,390,(c,w,h,r)=>{
    const [title,body]=({
      rules:['學生生活公約',['一、準時到校，服儀整齊。','二、尊敬師長，友愛同學。','三、愛惜公物，保持整潔。','四、上課鐘響，迅速入座。','五、走廊禁止奔跑嬉戲。','六、放學後不得擅自留校。','七、校車點名，不得代答。']],
      exam:['暑期輔導考程',['八月二十九日　星期五','第一節　　國　　文','第二節　　數　　學','第三節　　英　　文','第四節　　地球科學','下午考程另行通知','＊請攜帶學生證']],
      radio:['廣播室值勤守則',['一、器材使用請先登記。','二、播放前確認音量。','三、非值勤同學請勿進入。','四、禁止飲食及嬉鬧。','五、使用後請歸還原帶。','六、離開前關閉總開關。']],
      storm:['颱風緊急通知',['各班同學請注意','省道落石　校車改道','請於教室等候通知','請勿擅自離校','末班校車發車時間','夜間十一點四十七分']],
      clean:['打掃工作分配表',['星期一　　　第一組','星期二　　　第二組','星期三　　　第三組','星期四　　　第四組','星期五　　　第五組','星期六　　　第六組','＊請清空垃圾桶']],
      health:['保健室使用須知',['進入請先登記','身體不適請告知導師','藥品請勿自行取用','請保持安靜','床位使用後請整理','發現緊急狀況','請按床頭呼叫鈴']],
      schedule:['夏令作息時間表',['晨間自習　　七時卅分','升旗典禮　　七時五十分','上課時間　　八時十分','午間休息　　十二時卅分','下午上課　　一時十分','環境整潔　　四時卅分','留校自習　　六時整']],
      book:['圖書室借閱規則',['憑學生證借閱','每人限借兩冊','借閱期間為兩星期','書刊請放回原處','報紙及期刊限室內閱讀','禁止飲食　保持安靜']],
      music:['音樂教室公約',['請脫鞋入內','樂器使用請先登記','鋼琴使用後蓋好琴蓋','樂譜置於指定位置','離開時請將座椅歸位','記得關好門窗']]
    })[id]||['霧川高級中學',['總務處　通知','請愛惜公物','離開時請隨手關燈']]
    const ink=id==='storm'?'#812d25':'#273c3b'
    paper(c,w,h,r,id==='storm'?'#ddab80':id==='exam'?'#e5dbe1':'#e6dfc9')
    c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(10,10,w-20,h-20)
    type(c,'縣 立 霧 川 高 級 中 學',w/2,32,14,ink,'Ming')
    type(c,title,w/2,68,28,ink,'Ming','center',w-34)
    line(c,22,95,w-22,95,ink,2)
    body.forEach((s,i)=>type(c,s,26,123+i*30,18,ink,'Pen','left',w-48))
    type(c,'民國八十六年八月',128,h-42,16,ink)
    seal(c,'霧川校印',229,344,27)
  })
}
export function dial(art){
  return art.label('時鐘',256,256,(c,w,h,r)=>{
    paper(c,w,h,r,'#e7e5d3');c.save();c.translate(128,128)
    for(let i=0;i<60;i++){
      const a=i*tau/60,si=Math.sin(a),co=-Math.cos(a)
      line(c,si*(i%5?115:107),co*(i%5?115:107),si*122,co*122,'#2a312f',i%5?1.4:3)
      if(i%5===0)type(c,String(i/5||12),si*89,co*89,26,'#141d1b','Ming')
    }
    type(c,'霧　川',0,-47,12,'#515b5b')
    for(const [a,len,col,width] of [[11.78/12,64,'#151819',9],[47/60,96,'#192022',6],[.348,104,'#a93124',2]]){
      const x=Math.sin(a*tau),y=-Math.cos(a*tau)
      line(c,-x*15,-y*15,x*len,y*len,col,width)
    }
    c.beginPath();c.arc(0,0,7,0,tau);c.fillStyle='#7d3629';c.fill();c.restore()
  })
}
export function pennant(art){
  return art.label('flag',300,200,(c,w,h,r)=>{
    paper(c,w,h,r,'#ab2720')
    c.fillStyle='#162956';c.fillRect(0,0,150,100)
    c.fillStyle='#f5efe2'
    for(let i=0;i<12;i++){
      c.save();c.translate(75,50);c.rotate(i*tau/12)
      c.beginPath();c.moveTo(0,-37);c.lineTo(8,-16);c.lineTo(-8,-16);c.fill();c.restore()
    }
    c.beginPath();c.arc(75,50,20.5,0,tau);c.fillStyle='#162956';c.fill()
    c.beginPath();c.arc(75,50,18.5,0,tau);c.fillStyle='#edece1';c.fill()
  })
}
export function sheet(art,kind=0){
  return art.label('sheet'+kind,192,244,(c,w,h,r)=>{
    paper(c,w,h,r,['#e3dfce','#c3d9d1','#ddcaac','#e9d7cf','#e8e7dd','#d4e3e0'][kind%6])
    type(c,['霧川高級中學','學籍資料卡','天氣觀測表','留校申請書','班　會　紀　錄','公　告'][kind%6],w/2,21,16,'#26332e','Ming')
    line(c,11,36,w-15,36,'#633e32',1.4)
    for(let i=0;i<11;i++){
      line(c,12,48+i*16,w-13,48+i*16,'#657971',.7)
      let x=19
      for(let j=0;j<r.int(6,25);j++){
        const l=r.range(2,8)
        line(c,x,44+i*16+r()*3,x+l,42+i*16+r()*5,'#2c3f3f',r.range(.5,2.2));x+=l+r.range(1,4)
      }
    }
    if(kind%3!==0)seal(c,'霧川高中',148,210,16)
  })
}
export function water(art,kind=0){
  return art.label('water'+kind,384,384,(c,w,h,r)=>{
    for(let j=0;j<52;j++){
      let x=r()*w,y=0
      const col=r.pick(['#686658','#78796a','#888a75','#636655','#55574a','#8d907b'])
      const d=r.range(3,60)
      for(let i=0;i<d;i++){
        c.fillStyle=col+(i<6?'c5':'70')
        c.fillRect(x,y,r.range(1,14)*(1-i/d),r.range(3,12))
        x+=r.range(-3,3);y+=r.range(.5,6)
      }
    }
    for(let i=0;i<1200;i++){
      const x=r()*w,y=r()**4*h*.46
      c.fillStyle=r.pick(['#888770cc','#514f45a6','#757669bf','#73756775'])
      c.fillRect(x,y,r()*6,r()*6)
    }
  },{cut:true})
}
export function crack(art){
  return art.label('crack',192,304,(c,w,h,r)=>{
    let x=100,y=0
    for(let n=0;n<32;n++){
      const dx=r.range(-12,13),dy=r.range(7,16)
      line(c,x+1,y,x+dx+1,y+dy,'#c6bda5',3)
      line(c,x,y,x+dx,y+dy,'#403f34',2.2)
      if(r()<.22)line(c,x,y,x+r.range(-35,38),y+r.range(15,30),'#605e51',1.7)
      x+=dx;y+=dy
    }
  },{cut:true})
}
export function scenePaper(art,id){
  return art.label('paper-'+id,256,330,(c,w,h,r)=>{
    const newspaper=id==='news'
    paper(c,w,h,r,newspaper?'#c6bb9d':'#f0e6c9')
    const title=({log:'值　日　簿',news:'霧川高中緊急封校',list:'末班校車乘車名冊',ledger:'學生傷病處理紀錄',letter:'給　柏　安',erase:'磁帶覆錄注意事項'})[id]||'霧川高中'
    if(newspaper){
      type(c,'南　山　日　報',w*.5,23,25,'#22271e','Ming')
      c.fillStyle='#43534a';c.fillRect(16,81,224,86)
      for(let i=0;i<3;i++){c.fillStyle='#bcb592';c.fillRect(30,93+i*21,154,13);for(let j=0;j<10;j++){c.fillStyle='#555745';c.fillRect(33+j*15,96+i*21,10,7)}}
    }
    type(c,title,w/2,newspaper?58:30,23,'#332e25','Ming','center',w-20)
    if(!newspaper)line(c,12,55,w-12,55,'#834639',2.5)
    for(let i=0;i<(newspaper?10:12);i++){
      const y=(newspaper?175:77)+i*(newspaper?14:19)
      line(c,17,y,w-16,y,'#526860',.8)
      if(id==='list')for(let j=0;j<3;j++)line(c,48+j*64,y,48+j*64,y-19,'#54665b',.7)
      if(i<10||newspaper){
        for(let j=0;j<r.int(10,24);j++){
          const x=22+j*9
          line(c,x,y-5+r()*3,x+6,y-7+r()*3,'#233435',2)
          line(c,x+3,y-10,x+3+r()*3,y-3,'#30423f',1.4)
        }
      }
    }
    if(!newspaper)seal(c,'霧川校印',204,270,31)
    if(id==='list'){
      c.beginPath();c.ellipse(108,248,72,12,-.07,0,tau);c.strokeStyle='#983c2e';c.lineWidth=3;c.stroke()
    }
  })
}

