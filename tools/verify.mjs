import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'
import {createHash} from 'node:crypto'
import {lines} from '../src/story.js'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))

const html=readFileSync('index.html','utf8')
const blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
assert.equal(blocks.length,2)
for(const [i,[,code]] of blocks.entries())new Script(code,{filename:'script-'+i+'.js'})
assert(!/(?:window\.qa|window\.game|window\.runJourney|window\.inspectSchool|collision penetration|no button |missing document |[?&]dev=)/.test(html))
assert(html.includes("connect-src 'none'")&&html.includes("default-src 'none'"))
assert(!/<(?:script|audio|video|img|iframe)\b[^>]*\bsrc\s*=/i.test(html))
const fonts=[...html.matchAll(/url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/g)]
assert.equal(fonts.length,2)
for(const [,data] of fonts)assert.equal(Buffer.from(data,'base64').subarray(0,4).toString('ascii'),'wOF2')
assert(html.includes('three.js authors')&&html.includes('SIL OPEN FONT LICENSE'))
const assets=JSON.parse(blocks[1][1].match(/^window\.VOICES=(\{.*?\});\n/)[1])
assert.deepEqual(Object.keys(assets).sort(),Object.keys(lines).sort())
for(const [name,encoded] of Object.entries(assets)){
  assert(Buffer.from(encoded,'base64').equals(readFileSync('assets/'+name+'.mp3')),name+' mismatched')
}
console.log('Release verified • '+Buffer.byteLength(html)+' bytes • '+fonts.length+' offline fonts • '+Object.keys(assets).length+' voices • no debug hooks')
console.log('SHA-256 '+createHash('sha256').update(html).digest('hex'))

