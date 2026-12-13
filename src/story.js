import {random} from './space.js'

export const roster=['周家豪','何佩雯','黃志豪','羅明哲','蘇家瑜','洪孟庭','吳慧君','王智偉','郭俊傑','游淑芬','賴怡芳','葉明宏','蔡宜蓁','張雅婷','莊志明','簡士傑','陳柏安','謝佩珊','曾冠廷','許雅惠','吳欣怡','施怡君','李雅雯','楊宗翰','梁佳玲','張佳樺','林政宏','高明玉','劉美玲','陳彥廷','余信宏','□□□□']
export const pad=n=>String(n).padStart(2,'0')
const pairs=[[6,24],[14,3],[9,21],[28,12]]
const melodies=[[5,3,4,2,1,5],[3,5,6,5,2,1],[6,5,3,2,3,1],[1,3,5,6,3,2]]
export const duties=seed=>pairs[seed%pairs.length]
export const combination=seed=>duties(seed).map(pad).join('')
export const melody=seed=>melodies[(seed>>3)%melodies.length]
export const notes=['Do','Re','Mi','Fa','Sol','La','Si']
export const tasks=[
  ['看看桌上的值日簿。','Read the duty log on the desk.'],
  ['到一樓教職員辦公室，打開二乙導師的抽屜。','Open the Class 2B teacher’s drawer in the faculty office on 1F.'],
  ['用庫房鑰匙進入一樓東側庫房，恢復廣播電源。','Restore the PA circuit in Maintenance at the east end of 1F.'],
  ['保健室的呼叫鈴響了。去一樓西側找出聲音的來源。','Follow the call bell to the infirmary at the west end of 1F.'],
  ['到二樓東側洗手間，找洗手台旁的黑傘。','Find the black umbrella by the sinks in the washroom on 2F.'],
  ['前往一樓音樂教室，打開舊打鐘機。','Open the old chime unit in the music room on 1F.'],
  ['前往二樓西側廣播室，播放原始錄音帶。','Play the original tape in the PA studio at the west end of 2F.'],
  ['到中庭對面的司令台，找當年的乘車名冊。','Cross the courtyard and find the bus manifest on the assembly dais.'],
  ['回二樓廣播室。輪到你點名了。','Return to the PA studio on 2F. Take attendance.'],
  ['穿過一樓中央的穿堂，走向校門。','Leave through the iron gate in the central hall on 1F.']
]
export const hints=[
  ['低頭看課桌中央。靠近發亮的紙張，按 E 或點一下。','Look down at the open book. Get close and press E or click.'],
  ['查二乙黑板右側的兩個名字，再讀教室後牆的座位表。各輸入兩位數，依值日順序排列。辦公室的桌牌寫著「二乙」。','Check the two duty names on the 2B chalkboard and match them to two-digit numbers on the seating chart on the back wall. Look for the office desk marked 二乙.'],
  ['轉動接線塊。左側電源要同時接到兩個白色端子，避開紅色端子。可以從終點往回接。','Rotate the tiles. Connect the source on the left to both white sockets, keeping the red socket isolated. Trace inward from the sockets.'],
  ['保健室後方的病床旁，有一個亮紅燈的金屬呼叫盒。','Look for the red light on the metal call box beside the bed at the back of the infirmary.'],
  ['從東側樓梯上二樓，走到鏡子前。牆邊的傘架上有一把撐開的黑傘。','Go up the east stairs. A black umbrella is open by the mirrors.'],
  ['鋼琴旁的木箱上有七個白鍵。重播鐘聲，看指示燈，照亮起的順序按鍵。','Find the seven keys on the box beside the piano. Replay the chime and copy the sequence of lights.'],
  ['廣播室在圖書室隔壁。推開門後找亮著紅燈的錄音座。','The studio is next to the library. Look for the red light on the cassette deck.'],
  ['從穿堂往南，穿過籃球場。司令台在旗桿後方，名冊壓在麥克風下。','Go south across the basketball court. Look under the microphone on the dais, behind the flagpole.'],
  ['回到同一台錄音座前。你可以播出最後一個名字，或覆錄那一段。','Use the same deck. You can call the final name or record over it.'],
  ['到一樓正中央的穿堂，朝校外走。靠近鐵門把手，推門。','Return to the hall in the middle of 1F. Walk away from the court and push the gate.']
]
export function hintText(stage,seed,level,lang){
  if(stage===1&&level>1)return lang?'The two numbers are '+duties(seed).map(pad).join(' and ')+'.':'兩位值日生的座號依序是 '+duties(seed).map(pad).join('、')+'。'
  if(stage===5&&level>1)return (lang?'Enter  ':'依序按下　')+melody(seed).join('  ')
  return hints[stage][lang]
}

export function documents(seed){
  const names=duties(seed).map(n=>roster[n-1])
  return {
    log:{
      kind:'book',no:'二乙　值日簿　／　民國八十六年八月廿九日',
      title:['留校紀錄','After-school log'],
      body:[
        '雨下得太大，末班校車延到十一點四十七分。訓導處通知，點完名才能開車。\n\n柏安，你離開前，記得去一樓教職員辦公室。二乙導師抽屜裡有庫房鑰匙，廣播斷電了就靠你啦。\n\n密碼照黑板上兩個值日生的順序，各取兩位數座號。忘了就查後牆的座位表。\n\n　　　　　　　　　　　　十七號的同桌',
        'Heavy rain. The last bus will leave at 11:47 p.m. Student Affairs says no one leaves until roll call is complete.\n\nBo-an, before you go, check our teacher’s drawer in the faculty office on 1F. The maintenance key is inside. We’re counting on you if the PA goes out.\n\nUse the two duty students on the chalkboard, in order. Two digits per student. The seating chart is on the back wall.\n\n                     Your desk mate'
      ]
    },
    board:{kind:'chalk',no:'霧川高中　／　二年乙班',
      title:['黑板上的值日生','Chalkboard · Class 2B'],
      body:['八月廿九日　星期五　大雨\n\n今日值日生\n\n一、'+names[0]+'　　　二、'+names[1]+'\n\n應到　三十二人　　　實到　三十一人\n\n晚自習後，請至中庭司令台集合。\n請班長清點人數，切勿代答。','Friday, August 29  ·  Heavy rain\n\nDuty students in order\n\n1.  '+names[0]+'         2.  '+names[1]+'\n\nEnrolled     32             Present     31\n\nAssemble at the dais in the courtyard after evening study. Class leader, count carefully. No answering for anyone else.']
    },
    seats:{kind:'seats',no:'八十六學年度　／　暑期輔導',
      title:['二年乙班座位表','Class 2B seating chart'],
      body:['第十七號是我的名字。三十二號被塗掉了。','No. 17 is me. Someone has inked out the last name.']
    },
    exam:{no:'教務處　／　八十六年八月二十七日',title:['暑期輔導考程','Summer examination schedule'],
      body:['八月廿九日（五）\n\n第一節　國文　　　第二節　數學\n第三節　英文　　　第四節　地球科學\n\n受颱風影響，下午考程暫停。省道落石，校車改道。請住宿生留在教室，等候廣播。\n\n※ 鐘聲故障時，以廣播為準。','Friday, August 29\n\nPeriod 1    Chinese      Period 2    Mathematics\nPeriod 3    English       Period 4    Earth science\n\nAfternoon exams suspended due to the typhoon. Rockfall on the highway. Buses will take a detour. Boarding students should remain in class until the announcement.\n\nIf the bell fails, follow the PA.']},
    memo:{no:'總務處　／　緊急供電作業單',title:['庫房鑰匙袋','Maintenance key envelope'],
      body:['鑰匙一支。庫房在一樓東側，過了音樂教室就是。\n\n若配電盤跳脫，請把備用電接通「廣播」和「呼叫鈴」兩路。外牆插座滲水，紅燈那一路請保持斷電。\n\n廣播室另有門鎖。備用鑰匙由音樂教室的打鐘機管理員保管。\n\n※ 末班車開出後，請繳回名冊。','One key. Maintenance is on the east end of 1F, past the music room.\n\nAfter a trip, route backup power to the PA and the call bell. Water has reached the exterior outlet. Leave the red circuit disconnected.\n\nThe studio has a separate lock. The chime operator in the music room has the spare.\n\nReturn the manifest after the last bus leaves.']},
    ledger:{no:'保健室　／　學生傷病處理紀錄',title:['最後一筆就診紀錄','The final patient'],
      body:['八月廿九日　晚間十一時四十分\n\n二年乙班　陳柏安　右手掌外傷\n\n本人未到。代領紗布的女同學左手拿著一把黑傘，校服濕透。她說班長正忙著廣播，等一下還得點名。\n\n我給她毛巾，她把毛巾留在床上。\n\n十一時四十八分，呼叫鈴持續作響。床上沒有人。','August 29, 11:40 p.m.\n\nChen Bo-an, Class 2B. Cut to right palm.\n\nPatient absent. A girl came for gauze, black umbrella in her left hand. Her uniform was soaked. She said the class leader was busy in the studio. He still had to take attendance.\n\nI gave her a towel. She left it on the bed.\n\n11:48 p.m. The call bell kept ringing. The bed was empty.']},
    news:{no:'地方新聞　／　民國八十六年八月三十一日',title:['封校剪報','School closure'],
      body:['【山區暴雨，霧川高中停課】\n\n受連日豪雨影響，霧川高中北棟於廿九日深夜遭土石流侵襲。校方表示，最後一輛校車已於十一時四十七分載走全體留校學生。\n\n一名家長昨日持女兒的學生證到派出所報案。記者查閱校方名冊，末行座號空白。\n\n（鉛筆補記）\n六年。今天要拆了。有人把帶子寄回來。','MUDSLIDE CLOSES WUCHUAN HIGH SCHOOL\n\nLate on August 29 a mudslide struck the north wing of the mountain school. Officials say the last bus took every remaining student away at 11:47 p.m.\n\nA parent brought her daughter’s student ID to the police yesterday. The last line of the school manifest was blank.\n\nIn pencil, beneath the clipping\nSix years. Demolition today. Someone mailed the tape back.']},
    card:{no:'音樂股長　／　鑰匙保管卡',title:['黑傘裡的紙條','Inside the black umbrella'],
      body:['柏安，手還痛嗎？\n\n音樂教室的鑰匙放這裡，拿到就去試一下鋼琴旁的打鐘機。按「試聽」，再照樣彈一次，磁帶匣就會退出來。\n\n原帶跟廣播室的備用鑰匙放在一起。\n\n車來了，記得數到我再走。\n\n　　　　　　　　　　　三十二號','Bo-an, does your hand still hurt?\n\nHere is the key to the music room. Try the old chime unit by the piano. Press Listen and play the tune back. The cassette compartment will open.\n\nI put the master tape and the studio key together.\n\nWhen the bus comes, count me before you go.\n\n                          No. 32']},
    tape:{no:'廣播社　／　Ｃ－６０　Ａ面',title:['未剪接的原帶','Unedited master'],
      body:['八月廿九日　夜間點名　原帶\n\n錄音　陳柏安　　　鐘聲　許○晴\n\n【勿覆錄】\n\n透明膠帶下有兩道接痕。中間那段只有四秒長。\n\n廣播室在二樓西側。門上那幾道指甲印，是我留下的。','August 29 · Night roll call · Master\n\nVoice    Chen Bo-an      Chimes    Hsu □-ching\n\nDO NOT ERASE\n\nThere are two cuts under the clear tape. Only four seconds between them.\n\nThe studio is at the west end of 2F. Those scratches on the door are mine.']},
    letter:{no:'二年甲班　／　桌縫裡的便條',title:['隔壁班的證詞','The next class'],
      body:['我坐最後一排。窗戶全是霧，她把手掌貼在車窗外面，隔著玻璃寫了「等」。\n\n我敲了兩次窗戶。你也看到了。\n\n可是你把麥克風拿起來，說人都到齊了。\n\n每年八月廿九日，我都會去看那扇窗。\n\n現在手印在裡面。','I was in the last row. The windows had fogged over. She pressed her palm to the bus and wrote “wait” on the outside.\n\nI tapped the window twice. You saw her too.\n\nThen you picked up the microphone and said everyone was aboard.\n\nEvery August 29, I go look at that window.\n\nThe print is on the inside now.']},
    list:{no:'訓導處　／　八十六年八月廿九日',title:['末班校車乘車名冊','Last bus manifest'],
      body:['二年乙班　　清點人　陳柏安\n\n……\n３０　陳彥廷　✓\n３１　余信宏　✓\n３２　許雨晴　　（未上車）\n\n我怕車再等下去，山路就斷了。\n我聽見她在呼叫鈴那頭喊我的名字。\n\n十一點四十七分，我剪掉「少一個人」。\n又過了四分鐘，北棟就被埋了。\n\n她等的，是有人叫她的名字。','Class 2B        Counted by Chen Bo-an\n\n…\n30   Chen Yen-ting  ✓\n31   Yu Hsin-hung   ✓\n32   Hsu Yu-ching   (DID NOT BOARD)\n\nI was afraid the road would give way if we waited. I heard her calling me through the intercom.\n\nAt 11:47 I cut out the words “one person missing.” Four minutes later, the north wing was buried.\n\nAll this time she was waiting to hear her name.']},
    erase:{no:'廣播室　／　值勤守則背面',title:['一張覆錄說明','An erasure slip'],
      body:['清除錄音時，請同時壓下錄音鍵與播放鍵。\n\n若錄音中仍有人聲，請重新點名。\n\n（用紅筆畫了三條線）\n缺席欄必須有人。\n消掉最後一個名字，空位就會往前移。','To erase the tape, press Record and Play together.\n\nIf a voice remains, take attendance again.\n\nUnderlined three times in red\nThere must be someone in the absent column.\nErase the last name and the empty seat moves forward.']},
  }
}

export const lines={
  opening:['喂？柏安。你有聽見嗎？','Hello? Bo-an. Can you hear me?'],
  first:['各班請注意。末班校車即將發車，請值日生清點人數。','Attention. The last bus is leaving. Duty students, count your classmates.'],
  power:['二年乙班，十七號，陳柏安同學。請到一樓保健室。有人在等你。','Chen Bo-an, Class 2B, No. 17. Report to the infirmary on 1F. Someone is waiting.'],
  nurse:['柏安，你流血了。我去拿紗布。琴房的鑰匙，在二樓洗手台旁邊，那把黑傘裡。','Bo-an, you’re bleeding. I’ll get gauze. The music room key is in the black umbrella by the sinks on 2F.'],
  key:['你先去音樂教室。我把你的帶子放在打鐘機裡面了。','Go to the music room. I hid your tape inside the chime unit.'],
  piano:['喂？廣播室嗎？還有人沒上車。','Hello? Is this the studio? Someone’s still out here.'],
  roll:['二年乙班。應到三十二人。實到，三十一人。少一個人。','Class 2B. Enrolled, thirty-two. Present, thirty-one. One person missing.'],
  edit:['二年乙班，全員到齊。可以發車了。','Class 2B. Everyone is here. You can go now.'],
  court:['柏安，我在中庭司令台。你過來看一下，我的名字。','Bo-an. I’m at the courtyard dais. Come look at my name.'],
  name:['二年乙班，三十二號。許雨晴，請回答。','Class 2B, number thirty-two. Hsu Yu-ching. Please answer.'],
  here:['到。','Here.'],
  go:['柏安。這一次，換你先走。','Bo-an. This time, you go first.'],
  forget:['二年乙班，十七號。陳柏安。缺席。','Class 2B, number seventeen. Chen Bo-an. Absent.'],
  count:['二十九、三十、三十一……','Twenty-nine, thirty, thirty-one…'],
  wait:['等我一下。等我一下。','Wait for me. Please wait.'],
  behind:['不要替我答到。','Don’t answer for me.'],
  phone:['請到教職員辦公室，找二年乙班導師的抽屜。','Find the Class 2B teacher’s drawer in the faculty office.']
}

// Copper terminal bits run clockwise from north. Each template is an actual
// connected, isolated circuit. Variants rotate dead branches, never the ports.
export const rotateWire=(m,n=1)=>((m<<n)|(m>>(4-n)))&15
export const wired=[6,10,12,6, 13,6,3,10, 3,13,6,12, 6,3,9,3]
export function circuit(seed){
  const f=random(seed^0x3a41e)
  return wired.map(m=>rotateWire(m,f.int(0,3)))
}
export function trace(wires){
  const live=new Set(),pending=wires[4]&8?[4]:[]
  while(pending.length){
    const idx=pending.pop()
    if(live.has(idx))continue
    live.add(idx)
    for(let dir=0;dir<4;dir++){
      const o=idx+[-4,1,4,-1][dir]
      if(o<0||o>15||(dir===1&&idx%4===3)||(dir===3&&idx%4===0))continue
      if((wires[idx]&(1<<dir))&&(wires[o]&(1<<((dir+2)%4))))pending.push(o)
    }
  }
  const pa=live.has(7)&&!!(wires[7]&2),bell=live.has(15)&&!!(wires[15]&2),danger=live.has(3)&&!!(wires[3]&2)
  return {live,pa,bell,danger,solved:pa&&bell&&!danger}
}

