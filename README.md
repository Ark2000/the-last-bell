# 末班鐘聲　The Last Bell

> 民國九十二年，八月二十九日，深夜十一點四十七分。  
> 雨大到聽不見隔壁班拖椅子的聲音。  
> 可是有人在你這一排，從第一號開始點名。

一款原創的第一人稱心理恐怖遊戲。故事發生於臺灣一所虛構的山區高中。單人遊玩，預計約 15 至 25 分鐘。可探索兩層校舍與中庭，收集 12 份文件，解開四組設施謎題。故事有兩個結局，沿途的決定也會留下痕跡。

## 開始遊戲

1. 若拿到壓縮檔，先解壓縮。
2. 用支援 WebGL 2 的新版桌面瀏覽器開啟 `index.html`。建議 Chrome 或 Edge，並開啟硬體加速。
3. 選「開始遊戲」，等視線穩下來。桌上攤著一本值日簿。

整款遊戲都在 HTML 檔案裡。遊玩時可離線，無需安裝套件或啟動伺服器。聲音會在開始遊戲後啟用。建議戴耳機，音量從低處慢慢調高。

遊戲包含突發聲響、明暗變化、雷光、追逐、失蹤與災害情節。設定裡可減少閃爍、關閉步行晃動或底片顆粒，並調整亮度、音量、靈敏度與畫質。若畫面卡頓，請將畫面品質切換到「效能」。

## 操作

| 操作 | 鍵盤與滑鼠 |
| --- | --- |
| 移動、跑步 | W A S D，按住 Shift 跑步 |
| 環視 | 移動滑鼠，或用方向鍵 |
| 互動 | 將畫面中央的點對準物件，按 E、空白鍵或滑鼠左鍵 |
| 手電筒 | F 或滑鼠右鍵 |
| 隨身筆記 | Tab 或 J。可看目標、提示、文件與聽過的話 |
| 校舍平面圖 | M。紅色箭頭指向目前面朝的方向 |
| 暫停、返回 | Esc，遊玩中也可用 P 暫停 |
| 字幕、全螢幕、語言、畫質 | 主畫面或暫停選單的「遊戲設定」 |

如果滑鼠游標仍留在畫面上，按住左鍵拖曳就能轉向。也可以在設定裡固定使用「拖曳轉向」。觸控裝置建議橫向遊玩，左側拖曳移動，右側滑動轉向，按手掌互動。手機效能和本機 HTML 開啟方式隨瀏覽器而異。

門上的教室牌、牆上的公告和桌面紙張都值得看。物件附近有微弱反光。臨時想不起下一站時，翻筆記就好。筆記裡的「聲音」頁可以重聽曾經出現的廣播和低語。收起筆記或文件後，走廊裡的廣播會從中斷處繼續。

- 密碼鎖可點上下箭頭、用滾輪，或直接輸入數字。
- 配電盤可點接線塊旋轉，或以方向鍵選格、空白鍵旋轉。「檢查線路」可以逐格提示。
- 打鐘機可按 1 到 7，空白鍵試聽，退格鍵清除。也有燈號與文字提示。
- 錄音座可拖動磁帶、點快轉和倒帶，或按左右方向鍵微調。無聲時可觀察指針。

## 進度

遊戲會在取得重要線索、完成謎題和探索途中自動儲存。使用相同的瀏覽器、設定檔和開啟位置才能沿用原進度。檔案搬家、改用其他網址或清除網站資料都可能讓舊存檔讀取失敗。瀏覽器停用本機儲存時，進度只保留在當前分頁。

被追上後可以繼續探索，文件和解謎進度會保留。看完結局可選擇「回到點名之前」探索另一條路。「重新開始」會保留已看過的結局，重新抽取部分線索和事件。

## English quick start

Extract the archive and open **index.html** in a modern WebGL 2 browser. Choose **ENGLISH** at the bottom right. All code, recorded dialogue and fonts are embedded. The world uses Traditional Chinese signs. The interface, readable documents, notebook, clues and subtitles also support English.

Use **WASD** to walk, **Shift** to run, **mouse** or **arrow keys** to look, **E** or **click** to interact, and **F** for the flashlight. Use **Tab** for your notebook, **M** for the map, **Esc** to go back or pause. If mouse capture is unavailable, drag to look. Touch controls work best in landscape.

Progress is saved to browser storage when available. Reopen the same file or URL in the same browser profile to continue. After each ending you can return to the last decision. The two endings share a checkpoint.

This game contains flashing lights, thunder, unsettling sounds, pursuit and references to a disaster. You can reduce flashing and turn off head bob in Settings. Headphones are recommended.

## 原始碼與測試

開發版使用 Three.js、WebGL 2、Web Audio，並建立在 [web-fps-engine](https://github.com/Ark2000/web-fps-engine) 之上（渲染迴圈、HDR 光暈、半解析度 AO、動態解析度、背景執行緒烘焙與 IndexedDB 快取、空間查詢、語音解碼、存檔與 WebGL 失效復原）。校園模型、印刷品、紋理、雨滴、動態燈光和環境音都由程式建立。廣播素材由本機中文語音合成，再經濾波、失真、空間定位與殘響處理。遊玩時不需要麥克風或線上語音服務。

原始碼位於專案根目錄，壓縮版另放在 `source/`。只有重新編譯才需要 Node.js 和套件。以下指令在含有 `package.json` 的資料夾執行，Windows PowerShell 可用 `npm.cmd`。

```sh
npm ci
npm run verify
npm start
```

- `npm test` 直接生成校舍的實際網格與碰撞體，檢查可達性、機關、追蹤與分支。此步驟以空白繪圖表面取代瀏覽器的 Canvas。
- `npm run build` 以 `wfe build` 重建離線版 `index.html`（字型依原始碼用字裁切、語音內嵌為惰性資源、產生含雜湊的嚴格 CSP），並另建測試版 `checks/test.html`。 `npm run verify` 會串聯測試、建置與內嵌資源核對。
- `npm run qa` 以無頭 Chrome 跑 `wfe qa offline`（斷網、停用儲存）與 `wfe qa contextloss`（強制 WebGL 失效後比對畫面）。
- Windows 可在驗證後執行 `powershell.exe -NoProfile -File tools/package.ps1`，打包成含有遊戲與原始碼的 ZIP，並逐檔比對 SHA-256。
- `npm start` 可選用，預設只在本機的 4173 連接埠提供正式版。可用環境變數 `PORT` 調整。
- `npm run test:build` 和 `node tools/serve.mjs --test` 可啟用測試版（`npm run build` 也會一併產生）。以瀏覽器開啟 `http://127.0.0.1:4173/test`，在主畫面的主控台執行下列指令。測試使用獨立的存檔鍵，正式版未包含這些入口。

```js
inspectSchool()
await qa.frames()
qa.full('broadcast', 85278, true, true, true)
qa.full('erase', 65281, true, true, false)
```

`qa.frames()` 逐像素比對十個固定視角開關家具遮擋剔除的畫面，並列出每幀送交顯示卡的三角形數量。

若要跑正常速度的長時間測試，請先重載測試頁，再執行 `runJourney({seed: 20030829})` 或 `runJourney({seed: 928791, choice: 'erase', restore: true})`。以 `live.status()` 查看進度。程式沿實際路徑行走並操作介面，閱讀與思考時間由腳本設定。這項測試用來檢查連續運作與音畫節奏。

以 `npm run test:offline` 取代測試頁後，重載同一網址即可在停用儲存、外部連線與滑鼠鎖定的沙箱裡操作正式版。用 `npm run test:build` 可切回一般測試頁。

核心檔案包括 `src/space.js` 的碰撞與路徑搜尋、`src/director.js` 的異象導演與訪客、`src/renderer.js` 和 `src/shaders.js` 的光影、`src/story.js` 的文件、`src/run.js` 的互動、`src/sound.js` 的音景，以及 `src/game.js` 的主迴圈。語音已預錄於 `assets/`。選用的 `tools/record.ps1` 需要 Windows 的 Huihui、Yaoyao、Kangkang 語音及 FFmpeg。部分合成輸入使用同音字校正讀音，顯示文字以 `src/story.js` 為準。

## Credits

Three.js and web-fps-engine are distributed under the MIT License. Noto Serif TC and LXGW WenKai TC are distributed under the SIL Open Font License. The license texts and copyright notices are embedded at the end of the HTML file. The campus, characters and events are fictional.

