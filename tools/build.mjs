import { build } from 'esbuild'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const test = process.argv.includes('--test')
const bundle = await build({
  entryPoints:['src/game.js'], bundle:true, write:false, format:'iife', target:'es2020',
  minify:!test, legalComments:'none', define:{__TEST__:String(test)}, charset:'utf8'
})
const read=p=>readFileSync(p,'utf8')
const base=p=>readFileSync(p).toString('base64')
const face=(id,folder,weight)=>`@font-face{font-family:${id};src:url(data:font/woff2;base64,${base('node_modules/@fontsource/'+folder+'/files/'+folder+'-chinese-traditional-'+weight+'-normal.woff2')}) format('woff2');font-display:block;}`
const fonts=face("Ming","noto-serif-tc",700)+face("Pen","lxgw-wenkai-tc",400)
const voices=Object.fromEntries(readdirSync('assets').filter(n=>n.endsWith('.mp3')).map(n=>[n.split('.')[0],base('assets/'+n)]))
const licenses=['three','@fontsource/noto-serif-tc','@fontsource/lxgw-wenkai-tc'].map(n=>n+'\n'+read('node_modules/'+n+'/LICENSE')).join('\n\n')
const html=read('src/page.html')
  .replace('/* styles */',()=>fonts+read('src/style.css'))
  .replace('/* game */',()=>`window.VOICES=${JSON.stringify(voices)};\n`+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
  .replace('<!-- credits -->',()=>`<!--\n${licenses.replaceAll('--','–')}\n-->`)
  .replace(/\r\n?/g,'\n')
const path=test?'checks/test.html':'index.html'
if(test)mkdirSync('checks',{recursive:true})
if(!test&&/window\.(?:qa|inspectSchool|runJourney|game)=/.test(html))throw Error('Test hook in release')
if(/<(?:script|iframe|img|audio|video)\b[^>]*\bsrc=["'](?!data:)/i.test(html)||/url\(\s*["']?https?:/i.test(html))throw Error('Non-embedded resource in release')
writeFileSync(path,html)
console.log(path, (Buffer.byteLength(html)/1048576).toFixed(2)+' MiB, '+Object.keys(voices).length+' voices')

