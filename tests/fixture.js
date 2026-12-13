import * as T from 'three'
import {School} from '../src/world.js'
import {View} from '../src/renderer.js'
import {paint} from '../src/art.js'
import {fresh,defaultOptions} from '../src/run.js'
import {Director} from '../src/director.js'

// Keep the actual school meshes, animated objects, colliders, light budgets
// and navigation. A WebGL context and painted bitmap surfaces aren't needed
// to check spatial behavior in Node.
export function schoolFixture(){
  const initial=globalThis.document
  const paintContext=new Proxy({},{get:(target,key)=>target[key]??(()=>{})})
  const sheet={getContext:()=>paintContext}
  paintContext.canvas=sheet
  globalThis.document={createElement:()=>sheet}
  const art={label:()=>paint(0xffffff),sign:()=>paint(0xffffff),vertical:()=>paint(0xffffff)}
  const renderer=Object.assign(Object.create(View.prototype),{
    scene:new T.Scene(),zones:new Map(),lamps:[],shadowCount:0,sprites:[],visibleGroups:[],
    common:{time:{value:0},lightning:{value:0},flashlight:{value:0},visitor:{value:new T.Vector4()}},
    contact(){},bake(){},halo(){return new T.Object3D()}
  })
  try{
    const world=new School(renderer,art,0)
    world.reset(fresh(0))
    return world
  }finally{
    if(initial===undefined)delete globalThis.document
    else globalThis.document=initial
  }
}
export function gameFixture(world,stage=1,seed=45){
  const run=fresh(seed)
  run.stage=stage;world.reset(run)
  const calls=[]
  const audio=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])})
  const g={world,run,space:world.space,player:run.player,dir:new T.Vector3(-1,0,0),audio,calls,options:{...defaultOptions},
    time:1,sprinting:false,leaving:false,transition:null,
    enter(place){if(!run.visits.includes(place))run.visits.push(place)},
    caught(){run.catches++},voiceActive(){return false},say(id){calls.push(['say',id])},
    delay(t,callback){callback()},notice(s){calls.push(['notice',s])},
    give(id){if(!run.found.includes(id))run.found.push(id)},checkpoint(){},resume(){},
    advance(n){run.stage=n;g.director.milestone(n)},afterPuzzle(value){calls.push(['puzzle',value])},
    exitSchool(){g.leaving=true},choose(choice){run.choice=choice;g.advance(9)},
    ui:{open(name,p){calls.push(['panel',name,p])}}
  }
  g.director=new Director(g)
  return g
}
