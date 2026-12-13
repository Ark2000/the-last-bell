// Release audit for the single-file build produced by `wfe build` (web-fps-engine).
// Re-checks, independently of the builder, what the offline promise depends on.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'
import {createHash} from 'node:crypto'
import {lines} from '../src/story.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))

const html=readFileSync('index.html','utf8')
const MB=1048576
assert(Buffer.byteLength(html)<=2.5*MB,'index.html over the 2.5 MB budget')

// Exactly two executable scripts (boot guard + game), both parse, both CSP-hashed.
const exec=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1])
assert.equal(exec.length,2)
for(const [i,code] of exec.entries())new Script(code,{filename:'script-'+i+'.js'})
const csp=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1]
const policy=Object.fromEntries(csp.split(';').map(s=>s.trim().split(/\s+/)).map(([k,...v])=>[k,v]))
assert.deepEqual(policy['default-src'],["'none'"])
assert.deepEqual(policy['worker-src'],['blob:'])
assert(!policy['script-src'].includes("'unsafe-inline'")&&!policy['script-src'].includes("'unsafe-eval'"))
for(const code of exec)assert(policy['script-src'].includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`),'script not CSP-hashed')
for(const d of ['connect-src','img-src','media-src','font-src'])for(const v of policy[d])assert(['data:','blob:',"'none'"].includes(v),d+' allows '+v)

// No test hooks, no external resources.
assert(!/(?:window\.(?:qa|QA|game|live|runJourney|inspectSchool)\s*=|collision penetration|no button |missing document |[?&]dev=)/.test(html),'test hook in release')
assert(!/<(?:script|audio|video|img|iframe|link|source)\b[^>]*\b(?:src|href)\s*=\s*(?:"(?!data:)|'(?!data:)|(?!["']|data:))/i.test(html),'external element in release')
assert(!/url\(\s*["']?(?:https?:)?\/\//i.test(html)&&!/@import/i.test(html),'external CSS reference in release')

// Two subset fonts, inline as WOFF2.
const fonts=[...html.matchAll(/url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/g)]
assert.equal(fonts.length,2)
for(const [,data] of fonts)assert.equal(Buffer.from(data,'base64').subarray(0,4).toString('ascii'),'wOF2')
assert(html.includes('three.js authors')&&html.includes('SIL OPEN FONT LICENSE'))

// Every voice line ships byte-identical in an inert wfe-asset block and is listed in the manifest.
const manifest=JSON.parse(html.match(/<script type="application\/wfe-manifest">([\s\S]*?)<\/script>/)[1])
const voices=Object.fromEntries([...html.matchAll(/<script type="application\/wfe-asset" id="a:voice\/([\w-]+)" data-mime="audio\/mpeg">([\s\S]*?)<\/script>/g)].map(m=>[m[1],m[2].replace(/\s+/g,'')]))
assert.deepEqual(Object.keys(voices).sort(),Object.keys(lines).sort())
for(const [name,encoded] of Object.entries(voices)){
  const file=readFileSync('assets/'+name+'.mp3')
  assert(Buffer.from(encoded,'base64').equals(file),name+' mismatched')
  assert.equal(manifest.assets['voice/'+name]?.bytes,file.length,name+' manifest size')
}
assert(/<script type="application\/wfe-bake" id="wfe-bake">/.test(html),'bake worker payload missing')

console.log('Release verified • '+(Buffer.byteLength(html)/MB).toFixed(2)+' MiB • '+fonts.length+' subset fonts • '+Object.keys(voices).length+' voices • strict CSP • no debug hooks')
console.log('SHA-256 '+createHash('sha256').update(html).digest('hex'))
