import * as T from 'three'
import {AOPass,BloomPass,DynamicResolution,createHdrTarget} from 'web-fps-engine'
import {surfaceVS,surfaceFS,quadVS,postFS} from './shaders.js'
import {V} from './geometry.js'
import {canvas} from './art.js'
import {ROOMS} from './space.js'

const U=value=>({value})
const RT=(w,h,depth=false)=>{
  const r=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:depth})
  if(depth)r.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
  return r
}
function fullScreen(fs,uniforms){
  const scene=new T.Scene()
  const material=new T.ShaderMaterial({vertexShader:quadVS,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false})
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.frustumCulled=false;scene.add(mesh)
  return scene
}
function spriteMap(){
  const c=canvas(128,128),g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [t,a] of [[0,.75],[.11,.32],[.3,.15],[.6,.033],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(c.canvas)
}

// Scene colour target in the probed HDR format (v0.1.3 createHdrTarget handles R11F_G11F_B10F natively).
function hdrTarget(w,h,{depth=false,samples=0,format='RGBA16F'}={}){
  return createHdrTarget(w,h,{depth,samples,format})
}
const FLOOR_AO=2048
// FNV-1a over the packed rectangles: the contact bake is cached per build *and* per floor plan.
function fnv(f32){
  const u=new Uint32Array(f32.buffer,f32.byteOffset,f32.length)
  let h=0x811c9dc5
  for(let i=0;i<u.length;i++){h^=u[i];h=Math.imul(h,16777619)}
  return (h>>>0).toString(36)
}

export class View{
  // engine: web-fps-engine Engine (renderer, probed caps, stats, context guard). bakes: its BakeHost.
  constructor(engine,art,options,bakes=null){
    this.options=options;this.engine=engine;this.art=art;this.bakes=bakes
    const gl=this.gl=engine.renderer
    gl.outputColorSpace=T.LinearSRGBColorSpace;gl.autoClear=false
    gl.info.autoReset=false
    const caps=this.caps=engine.caps
    this.software=caps.software
    this.integrated=caps.integrated
    this.hdr=caps.hdrFormat
    this.scale=this.software?.64:this.integrated?.84:1
    art.renderer=gl
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(67,1,.046,130)
    this.camera.rotation.order='YXZ'
    this.mirrorCam=this.camera.clone()
    this.mirrorCam.layers.enable(3)
    this.spotCam=new T.PerspectiveCamera(78,1,.06,25)
    this.spotCam.layers.set(2)
    this.lightCam=new T.PerspectiveCamera(145,1,.08,16)
    this.lightCam.layers.set(1)
    this.lightCam.rotation.x=-Math.PI/2
    this.zones=new Map();this.zoneList=[];this.lamps=[];this.shadowCount=0;this.sprites=[];this.visibleGroups=[]
    const tile=this.shadowTile=this.software?256:Math.min(640,Math.floor(gl.capabilities.maxTextureSize/6))
    this.shadow=RT(tile*6,tile*6,true)
    this.beam=RT(this.software?512:1024,this.software?512:1024,true)
    this.depthMat=new T.MeshDepthMaterial({side:T.FrontSide})
    // Scene colour is probed HDR (R11F_G11F_B10F, else RGBA16F, else RGBA8): lamps and halos keep their
    // overshoot for the bloom prefilter instead of clipping at 1.
    this.samples=-1;this.screen=null;this.makeScreen(0)
    this.reflect=RT(16,16,true)
    this.bloom=new BloomPass({levels:this.software?2:2,start:2,threshold:.6,knee:.4,format:this.hdr})
    // Half-resolution, depth-aware SSAO with single-pass cross+diagonal bilateral filter (2 FBO passes).
    this.ao=new AOPass({mode:'half',blur:'single',radius:.15,strength:1.3,maxDist:36})
    this.aoMode='half'
    // Quantised dynamic resolution: stays at the device's base scale (1.0) and steps down only under load.
    const steps=[.65,.75,.85,1]
    this.dynres=new DynamicResolution({targetMs:1000/60,steps,window:120,hysteresisSec:2})
    this.sprite=spriteMap()
    this.powers=new Float32Array(128).fill(1)
    const white=this.whiteAO=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
    this.common={
      tiles:U(art.tiles),atlas:U(art.atlas),powers:U(this.powers),floorAO:U(white),
      lightAtlas:U(this.shadow.depthTexture),beamDepth:U(this.beam.depthTexture),reflections:U(null),
      beamMatrix:U(new T.Matrix4()),mirrorMatrix:U(new T.Matrix4()),
      beamPos:U(V()),beamDir:U(V()),fogColor:U(V(.112,.183,.199)),visitor:U(new T.Vector4(0,0,0,0)),
      flashlight:U(0),time:U(0),lightning:U(0),blackout:U(1),shadowPx:U(1/(tile*6)),mirrorPass:U(0),mirrorOn:U(0),mirrorY:U(0)
    }
    this.postUniforms={src:U(this.screen.texture),glow:U(this.bloom.texture),aoTex:U(this.ao.texture),glowGain:U(.085),
      pixel:U(new T.Vector2()),brightness:U(1),fade:U(1),fear:U(0),tick:U(0),grainAmount:U(.049),aoAmount:U(1)}
    this.post=fullScreen(postFS,this.postUniforms)
    this.ortho=new T.Camera()
    this._up=V();this._dir=V()
    this.stats={draws:0,triangles:0,size:[0,0],soft:this.software,hdr:this.hdr,scale:1}
    this.sky()
    this.resize()
    this.frames=0;this.gpuTime=0;this.avg=0;this.lastMirror=-1;this.frame=0;this.mirrorAt=-1
  }
  makeScreen(samples){
    if(samples===this.samples)return
    this.screen?.dispose()
    this.samples=samples
    this.screen=hdrTarget(16,16,{depth:true,samples,format:this.hdr})
    if(this.postUniforms)this.postUniforms.src.value=this.screen.texture
  }
  sky(){
    const m=new T.ShaderMaterial({uniforms:{lightning:this.common.lightning,time:this.common.time,tiles:this.common.tiles},side:T.BackSide,depthWrite:false,
      vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`precision highp sampler2DArray;
      uniform sampler2DArray tiles;
      uniform float lightning,time; varying vec3 v;
      void main(){vec3 d=normalize(v);float h=clamp(d.y*1.65+.015,0.,1.);
      vec3 fog=vec3(.127,.207,.235);
      vec3 c=mix(fog,vec3(.026,.052,.095),pow(h,.65));
      float moon=pow(max(0.,dot(d,normalize(vec3(.46,.66,1.)))),14.);
      // Two cloud decks move at different speeds, fading into the mountain mist.
      vec2 st=d.xz/(max(d.y,0.)+.155);
      vec2 wind=vec2(-.0011,.00037)*time;
      float a=textureLod(tiles,vec3(st*.224+wind,10.),2.5).g;
      float b=textureLod(tiles,vec3(st*.63+wind*3.8,10.),2.1).g;
      float clouds=smoothstep(.56,.958,.69*a+.31*b);
      float contrast=smoothstep(.02,.38,d.y)*(clouds-.52);
      c*=1.+contrast*.48;
      c+=vec3(.096,.123,.145)*moon*(1.+contrast*.68);
      c+=lightning*vec3(.38,.52,.59)*(1.+contrast*.64);
      gl_FragColor=vec4(c,1.);}`
    })
    const sky=this.skyMesh=new T.Mesh(new T.SphereGeometry(104,28,16),m)
    sky.renderOrder=10;sky.frustumCulled=false;this.scene.add(sky)
  }
  resize(){
    const w=Math.max(innerWidth,1),h=Math.max(innerHeight,1)
    const quality=this.options.quality
    // Auto quality: quantised p95-driven steps on top of the device's base scale (no per-frame churn).
    const scale=quality==='high'?1.25:quality==='low'?.64:this.scale*this.dynres.scale
    const k=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt((this.integrated&&quality!=='high'?1740000:2260000)/w/h))*scale
    const W=Math.max(240,Math.round(w*k)),H=Math.max(160,Math.round(h*k))
    const wantSamples=!this.software&&quality==='high'?Math.min(4,this.caps.maxSamples):0
    const aoMode=quality==='low'||this.software?'off':'half'
    const sizeChanged=W!==this.width||H!==this.height||wantSamples!==this.samples
    this.width=W;this.height=H
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
    if(sizeChanged){
      this.gl.setSize(W,H,false)
      this.makeScreen(wantSamples)
      this.screen.setSize(W,H)
      this.reflect.setSize(Math.ceil(W*.33),Math.ceil(H*.33))
      this.bloom.resize(W,H)
      this.lastMirror=-1
    }
    if(aoMode!==this.aoMode){this.aoMode=aoMode;this.ao.setMode(aoMode,W,H)}else if(sizeChanged)this.ao.resize(W,H)
    this.postUniforms.aoTex.value=this.ao.texture
    this.postUniforms.pixel.value.set(1/W,1/H)
    this.stats.size[0]=W;this.stats.size[1]=H
  }
  zone(name,ambient=[.038,.064,.072]){
    if(!this.zones.has(name)){
      const u={...this.common,ambient:U(V(...ambient)),nLamps:U(0),lampPos:U(Array.from({length:10},()=>new T.Vector4())),lampCol:U(Array.from({length:10},()=>V()))}
      // Main opaque material omits `discard` so hardware Early-Z skips occluded rooms; cut/mirror passes use cutMaterial.
      const material=new T.ShaderMaterial({uniforms:u,vertexShader:surfaceVS,fragmentShader:surfaceFS})
      const cutMaterial=new T.ShaderMaterial({uniforms:u,vertexShader:surfaceVS,fragmentShader:'#define USE_DISCARD\n'+surfaceFS})
      const z={name,lamps:[],uniforms:u,material,cutMaterial,opaqueMeshes:[]}
      this.zones.set(name,z);(this.zoneList??=[]).push(z)
    }
    return this.zones.get(name)
  }
  mesh(g,zone,opts){
    let hasCut=false
    if(!opts.glass&&g.attributes?.style){
      const arr=g.attributes.style.array
      for(let i=0;i<arr.length;i+=4){if(arr[i]<-2.5){hasCut=true;break}}
    }
    const zObj=opts.glass?null:this.zone(zone)
    const material=opts.glass?new T.ShaderMaterial({
      uniforms:this.common,vertexShader:surfaceVS,
      fragmentShader:`precision highp sampler2DArray;
      uniform sampler2DArray tiles;
      uniform float lightning,time;
      varying vec3 vP,vN;
      varying vec2 tex;
      void main(){
        vec3 d=normalize(cameraPosition-vP);
        float fres=pow(1.-abs(dot(d,normalize(vN))),3.);
        float q=texture(tiles,vec3(tex*vec2(1.,.66),12.)).r;
        float streak=smoothstep(.877,.998,q);
        vec3 c=vec3(.105,.212,.226)+vec3(.23,.3,.35)*lightning+streak*.38;
        gl_FragColor=vec4(c,.13+.47*fres+streak*.3);
      }`,transparent:true,depthWrite:false
    }):(hasCut?zObj.cutMaterial:zObj.material)
    const mesh=new T.Mesh(g,material)
    if(zObj&&!hasCut)zObj.opaqueMeshes.push(mesh)
    if(opts.static!==false)mesh.layers.enable(1)
    if(opts.beam!==false)mesh.layers.enable(2)
    if(opts.cull)this.visibleGroups.push({mesh,zone,room:ROOMS.find(r=>r.id===zone),range:opts.cull})
    return mesh
  }
  lamp(zone,x,y,z,col,strength,opts={}){
    const lamp={pos:V(x,y,z),col:V(...col).multiplyScalar(strength),gain:1,base:1,zone,shadow:-1,index:this.lamps.length,...opts}
    if(lamp.index>=128)throw Error('Too many lamps')
    lamp.shadow=opts.shadow&&this.shadowCount<36?this.shadowCount++:-1
    this.lamps.push(lamp)
    this.link(zone,lamp)
    return lamp
  }
  link(zone,lamp,falloff=1){
    const v=this.zone(zone)
    if(v.lamps.length>=10)throw Error('Light group overfull '+zone)
    v.lamps.push({lamp,falloff})
    const i=v.lamps.length-1
    v.uniforms.lampPos.value[i].set(lamp.pos.x,lamp.pos.y,lamp.pos.z,lamp.shadow)
    v.uniforms.nLamps.value=i+1
  }
  halo(x,y,z,w,h,color,intensity,lamp=null){
    const s=new T.Sprite(new T.SpriteMaterial({map:this.sprite,transparent:true,color,blending:T.AdditiveBlending,opacity:intensity,depthWrite:false,fog:false}))
    s.position.set(x,y,z);s.scale.set(w,h,1)
    this.sprites.push({s,lamp,intensity})
    this.scene.add(s);return s
  }
  // Floor contact occlusion: rectangles under furniture, blurred twice. Baked off-thread as a single-channel
  // 2048² map (both floors stacked) and cached per build; a white 1×1 stands in until it lands.
  contact(space){
    const list=[]
    for(const [i,floor] of [[0,0],[1,4]]){
      for(const b of space.solids){
        if(b.door||b.minY>floor+.32||b.maxY<floor+.14)continue
        const pad=b.h>1.3?.18:.06
        list.push(i,b.minX-pad,b.minZ-pad,b.w+2*pad,b.d+2*pad,b.h>1.3?0xe2/255:0xb8/255)
      }
    }
    const rects=new Float32Array(list)
    const apply=data=>{
      const tex=new T.DataTexture(data,FLOOR_AO,FLOOR_AO,T.RedFormat,T.UnsignedByteType)
      tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
      this.common.floorAO.value?.dispose?.()
      this.common.floorAO.value=tex
    }
    if(!this.bakes){this.contactReady=Promise.resolve();return}
    this.contactReady=this.bakes.run('contact:'+fnv(rects)+':'+FLOOR_AO,'contact',{rects,size:FLOOR_AO}).then(apply)
  }
  bake(){
    const gl=this.gl,c=this.lightCam,size=this.shadowTile
    // A restored WebGL context can arrive while the player is indoors.
    for(const {mesh} of this.visibleGroups)mesh.visible=true
    this.scene.updateMatrixWorld(true)
    this.scene.overrideMaterial=this.depthMat
    gl.setRenderTarget(this.shadow);gl.clear()
    for(const l of this.lamps)if(l.shadow>=0){
      const x=l.shadow%6,y=Math.floor(l.shadow/6)
      this.shadow.viewport.set(x*size,y*size,size,size)
      gl.setRenderTarget(this.shadow)
      c.position.copy(l.pos)
      gl.render(this.scene,c)
    }
    gl.setRenderTarget(null)
    this.scene.overrideMaterial=null
  }
  shine(flash){
    const gl=this.gl,u=this.common,c=this.spotCam
    u.flashlight.value=flash
    if(flash<.002)return
    c.position.set(.118,-.145,-.024).applyQuaternion(this.camera.quaternion).add(this.camera.position)
    c.quaternion.copy(this.camera.quaternion);c.rotateY(.023);c.rotateX(.032)
    c.updateMatrixWorld()
    u.beamPos.value.copy(c.position)
    c.getWorldDirection(u.beamDir.value)
    u.beamMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    this.scene.overrideMaterial=this.depthMat
    gl.setRenderTarget(this.beam);gl.clear();gl.render(this.scene,c)
    this.scene.overrideMaterial=null
  }
  mirror(mode,y,t){
    const u=this.common,cam=this.camera,c=this.mirrorCam,gl=this.gl
    u.mirrorOn.value=mode;u.mirrorY.value=y
    if(!mode)return
    const dir=cam.getWorldDirection(this._dir)
    if(mode===1&&dir.y>.35&&this.lastMirror===mode)return
    const now=t,interval=mode===2?1/61:1/24
    const refresh=this.lastMirror!==mode||now-this.mirrorAt>=interval||now<this.mirrorAt
    if(!refresh)return
    this.lastMirror=mode;this.mirrorAt=now
    c.projectionMatrix.copy(cam.projectionMatrix)
    c.position.copy(cam.position)
    const up=this._up.set(0,1,0).applyQuaternion(cam.quaternion)
    if(mode===1){c.position.y=y*2-c.position.y;dir.y*=-1;up.y*=-1}
    else{c.position.z=-8.63*2-c.position.z;dir.z*=-1;up.z*=-1}
    c.up.copy(up);c.lookAt(dir.add(c.position));c.updateMatrixWorld()
    u.mirrorMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.mirrorPass.value=mode;u.reflections.value=null
    // Swap opaque meshes to cutMaterial only for the clipped reflection pass, preserving Early-Z in the main pass.
    const zones=this.zoneList
    for(let i=0;i<zones.length;i++){const z=zones[i],ms=z.opaqueMeshes;for(let j=0;j<ms.length;j++)ms[j].material=z.cutMaterial}
    gl.setRenderTarget(this.reflect);gl.clear();gl.render(this.scene,c)
    for(let i=0;i<zones.length;i++){const z=zones[i],ms=z.opaqueMeshes;for(let j=0;j<ms.length;j++)ms[j].material=z.material}
    u.mirrorPass.value=0;u.reflections.value=this.reflect.texture
  }
  render(state){
    const gl=this.gl,u=this.common,p=this.postUniforms,cam=this.camera
    gl.info.reset();this.frame++
    u.time.value=state.time;u.lightning.value=state.lightning||0;u.blackout.value=state.blackout??1
    const lamps=this.lamps,powers=this.powers
    for(let i=0;i<lamps.length;i++)powers[lamps[i].index]=lamps[i].gain
    const zones=this.zoneList
    for(let i=0;i<zones.length;i++){
      const z=zones[i],cols=z.uniforms.lampCol.value
      for(let j=0;j<z.lamps.length;j++){const {lamp,falloff}=z.lamps[j];cols[j].copy(lamp.col).multiplyScalar(lamp.gain*falloff)}
    }
    const sprites=this.sprites
    for(let i=0;i<sprites.length;i++){const q=sprites[i];q.s.material.opacity=q.intensity*(q.lamp?q.lamp.gain:1)}
    const player=cam.position
    this.skyMesh.position.copy(player)
    cam.updateMatrixWorld()
    // Only furniture participates. Keep the opaque room shells and windows,
    // and retain both floors from the court, including their wet reflections.
    const inside=player.z<-.14&&player.z> -8.87
    const gallery=player.z<3.38&&player.z> -8.87
    const groups=this.visibleGroups
    for(let i=0;i<groups.length;i++){
      const {mesh,room,range}=groups[i],r=mesh.geometry.boundingSphere
      mesh.visible=(!room||((!inside||Math.abs(player.x-room.x)<6.12)&&
        (!gallery||Math.abs(player.y-room.y-1.55)<2.76)))&&
        player.distanceToSquared(r.center)<(range+r.radius)**2
    }
    this.shine(state.flash||0)
    const low=this.options.quality==='low'||this.software
    const bathroom=player.x>18&&player.x<30&&player.z<1.2&&player.y>4
    const wet=!low&&(player.z> -1.5||player.z< -6.12&&Math.abs(player.x)<5.8)&&player.z<35&&Math.abs(player.x)<35.95
    this.mirror(bathroom?2:wet?1:0,player.y>4?4:0,state.time)
    gl.setRenderTarget(this.screen);gl.clear();gl.render(this.scene,cam)
    this.bloom.render(gl,this.screen)
    if(!low)this.ao.render(gl,this.screen.depthTexture,cam.near,cam.far)
    p.fade.value=state.fade??1;p.brightness.value=this.options.brightness
    p.tick.value=Math.floor(state.time*31)%2048;p.fear.value=state.fear||0
    p.aoAmount.value=low?0:.94
    p.grainAmount.value=this.options.grain?.051:0
    p.glow.value=this.bloom.texture
    gl.setRenderTarget(null);gl.render(this.post,this.ortho)
    const st=this.stats
    st.draws=gl.info.render.calls;st.triangles=gl.info.render.triangles;st.scale=this.dynres.scale
  }
  // Quantised p95 dynamic resolution (engine Stats ring buffer); only 'auto' quality adapts.
  performance(dt){
    if(this.options.quality!=='auto'||dt>.5||dt<=0)return
    if(this.dynres.update(dt,this.engine.stats))this.resize()
  }
  // After a lost context: three rebuilt its GL state; refill what only lived on the GPU.
  async restoreGPU(){
    const a=this.art
    if(!a.tiles.image.data&&this.rebakeTiles)a.setTiles(await this.rebakeTiles())
    a.tiles.needsUpdate=true;a.atlas.needsUpdate=true;this.sprite.needsUpdate=true
    const ao=this.common.floorAO.value;if(ao)ao.needsUpdate=true
    this.resize()
    this.bake()
    this.lastMirror=-1
  }
}
