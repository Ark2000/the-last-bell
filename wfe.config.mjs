// web-fps-engine build config: `wfe build` → index.html, `wfe build --test` → checks/test.html.
const MB = 1024 * 1024
// Bell ships no glTF: AssetManager's lazy GLTFLoader/Meshopt path would otherwise inline ~70 KB of three/examples.
const noGltf = {
  name: 'bell-no-gltf',
  setup(b) {
    b.onResolve({ filter: /examples\/jsm\/(loaders\/GLTFLoader|libs\/meshopt_decoder)/ }, (a) => ({ path: a.path, namespace: 'bell-stub' }))
    b.onLoad({ filter: /.*/, namespace: 'bell-stub' }, () => ({
      contents: 'const no=()=>{throw new Error("glTF is not bundled in The Last Bell")};export const GLTFLoader=no,MeshoptDecoder=no',
    }))
  },
}
export default {
  id: 'the-last-bell',
  entry: 'src/game.js',
  bakeEntry: 'src/bakes.js',
  html: 'src/page.html',
  css: ['src/style.css'],
  out: 'index.html',
  testOut: 'checks/test.html',
  target: ['chrome113', 'safari17', 'firefox121'],
  // Voice recordings ship as inert <script type="application/wfe-asset"> blocks after the bundle and are
  // decoded off-thread on demand (AssetManager → AudioEngine context), never as JS string literals.
  assets: [{ dir: 'assets', match: /\.mp3$/, idPrefix: 'voice/', prio: 1 }],
  // Both CJK faces are subset to the characters the game can display (critical: inline @font-face so the
  // title screen and canvas-painted signs have them before the first frame).
  fonts: [
    { family: 'Ming', src: 'node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-chinese-traditional-700-normal.woff2', critical: true, display: 'block' },
    { family: 'Pen', src: 'node_modules/@fontsource/lxgw-wenkai-tc/files/lxgw-wenkai-tc-chinese-traditional-400-normal.woff2', critical: true, display: 'block' },
  ],
  subsetCorpus: ['src/**/*.{js,html,css}', 'tools/voices.json'],
  subsetExtra: '０１２３４５６７８９〇一二三四五六七八九十百年月日時分秒點號班高中霧川末鐘聲',
  licenses: [
    'node_modules/three/LICENSE',
    'node_modules/web-fps-engine/LICENSE',
    'node_modules/@fontsource/noto-serif-tc/LICENSE',
    'node_modules/@fontsource/lxgw-wenkai-tc/LICENSE',
  ],
  csp: true,
  budgets: { html: 3.5 * MB },
  esbuild: { plugins: [noGltf] },
  verify: { noTestHooks: /window\.(?:qa|QA|inspectSchool|runJourney|game|live)\s*=/ },
}
