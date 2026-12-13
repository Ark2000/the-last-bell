// Host the unmodified shipping document in an opaque origin. No relative
// resource URLs, parent DOM access, cookies, localStorage or pointer capture.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const app=readFileSync('index.html','utf8')
const escaped=app.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
assert.equal(escaped.replaceAll('&lt;','<').replaceAll('&quot;','"').replaceAll('&amp;','&'),app)
assert(app.includes("default-src 'none'")&&app.includes('worker-src blob:')&&!/connect-src[^;]*(?:https?:|\*)/.test(app))
const html=`<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="connect-src data: blob:; img-src data: blob:; font-src data: blob:; media-src data: blob:; worker-src blob:">
<title>Offline smoke test · The Last Bell</title>
<style>body{margin:0;background:#000}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style>
</head><body><iframe title="The Last Bell" sandbox="allow-scripts" srcdoc="${escaped}"></iframe></body></html>`
mkdirSync('checks',{recursive:true})
writeFileSync('checks/test.html',html)
console.log('Offline smoke test at /test. Rebuild with npm run test:build to restore the regular browser harness.')

