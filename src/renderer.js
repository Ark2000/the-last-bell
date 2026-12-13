import * as T from 'three'
import {surfaceVS,surfaceFS,quadVS,bloomFS,postFS} from './shaders.js'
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

export class View{
  constructor(el,art,options){
    this.options=options
    const gl=this.gl=new T.WebGLRenderer({canvas:el,alpha:false,antialias:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:false})
    gl.outputColorSpace=T.LinearSRGBColorSpace;gl.autoClear=false
    gl.info.autoReset=false
    const raw=gl.getContext(),ext=raw.getExtension('WEBGL_debug_renderer_info')
    this.software=/swiftshader|llvmpipe|basic render/i.test((ext&&raw.getParameter(ext.UNMASKED_RENDERER_WEBGL))||'')
    this.integrated=/intel/i.test((ext&&raw.getParameter(ext.UNMASKED_RENDERER_WEBGL))||'')
    this.scale=this.software?.64:this.integrated?.84:1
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
    this.zones=new Map();this.lamps=[];this.shadowCount=0;this.sprites=[];this.visibleGroups=[]
    const tile=this.shadowTile=this.software?256:Math.min(640,Math.floor(gl.capabilities.maxTextureSize/6))
    this.shadow=RT(tile*6,tile*6,true)
    this.beam=RT(this.software?512:1024,this.software?512:1024,true)
    this.depthMat=new T.MeshDepthMaterial({side:T.FrontSide})
    this.screen=RT(16,16,true)
    this.reflect=RT(16,16,true)
    this.blurA=RT(16,16);this.blurB=RT(16,16)
    this.sprite=spriteMap()
    this.powers=new Float32Array(128).fill(1)
    this.common={
      tiles:U(art.tiles),atlas:U(art.atlas),powers:U(this.powers),floorAO:U(null),
      lightAtlas:U(this.shadow.depthTexture),beamDepth:U(this.beam.depthTexture),reflections:U(null),
      beamMatrix:U(new T.Matrix4()),mirrorMatrix:U(new T.Matrix4()),
      beamPos:U(V()),beamDir:U(V()),fogColor:U(V(.112,.183,.199)),visitor:U(new T.Vector4(0,0,0,0)),
      flashlight:U(0),time:U(0),lightning:U(0),blackout:U(1),shadowPx:U(1/(tile*6)),mirrorPass:U(0),mirrorOn:U(0),mirrorY:U(0)
    }
    this.blurUniforms={src:U(null),pixel:U(new T.Vector2()),first:U(0)}
    this.postUniforms={src:U(this.screen.texture),depthTex:U(this.screen.depthTexture),glow:U(this.blurB.texture),
      pixel:U(new T.Vector2()),frustum:U(new T.Vector2()),brightness:U(1),fade:U(1),fear:U(0),tick:U(0),grainAmount:U(.049),aoAmount:U(1)}
    this.blur=fullScreen(bloomFS,this.blurUniforms)
    this.post=fullScreen(postFS,this.postUniforms)
    this.ortho=new T.Camera()
    this.sky()
    this.resize()
    this.frames=0;this.gpuTime=0;this.avg=0;this.lastMirror=-1;this.frame=0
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
    const scale=quality==='high'?1.25:quality==='low'?.64:this.scale
    const k=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt((this.integrated&&quality!=='high'?1740000:2260000)/w/h))*scale
    const W=this.width=Math.max(240,Math.round(w*k)),H=this.height=Math.max(160,Math.round(h*k))
    this.gl.setSize(W,H,false)
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
    // A resolution adjustment must never also quadruple the sample count.
    this.screen.samples=!this.software&&quality==='high'?Math.min(4,this.gl.capabilities.maxSamples):0
    this.screen.setSize(W,H)
    this.reflect.setSize(Math.ceil(W*.45),Math.ceil(H*.45))
    this.blurA.setSize(Math.ceil(W/4),Math.ceil(H/4));this.blurB.setSize(this.blurA.width,this.blurA.height)
    this.postUniforms.pixel.value.set(1/W,1/H)
    this.lastMirror=-1
  }
  zone(name,ambient=[.038,.064,.072]){
    if(!this.zones.has(name)){
      const u={...this.common,ambient:U(V(...ambient)),nLamps:U(0),lampPos:U(Array.from({length:10},()=>new T.Vector4())),lampCol:U(Array.from({length:10},()=>V()))}
      this.zones.set(name,{name,lamps:[],uniforms:u,material:new T.ShaderMaterial({uniforms:u,vertexShader:surfaceVS,fragmentShader:surfaceFS})})
    }
    return this.zones.get(name)
  }
  mesh(g,zone,opts){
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
    }):this.zone(zone).material
    const mesh=new T.Mesh(g,material)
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
  contact(space){
    const ctx=canvas(2048,2048)
    ctx.fillStyle='white';ctx.fillRect(0,0,2048,2048)
    for(const floor of [0,4]){
      const d=canvas(2048,1024)
      d.scale(2048/74,1024/46)
      d.translate(37,10)
      for(const b of space.solids){
        if(b.door||b.minY>floor+.32||b.maxY<floor+.14)continue
        const pad=b.h>1.3?.18:.06
        d.fillStyle=b.h>1.3?'#000000e2':'#000000b8'
        d.fillRect(b.minX-pad,b.minZ-pad,b.w+2*pad,b.d+2*pad)
      }
      const yy=floor?1024:0
      for(const [blur,alpha] of [[12,.71],[3,.64]]){
        ctx.filter='blur('+blur+'px)';ctx.globalAlpha=alpha
        ctx.drawImage(d.canvas,0,yy)
      }
    }
    const tex=new T.CanvasTexture(ctx.canvas)
    tex.flipY=false;tex.needsUpdate=true
    this.common.floorAO.value=tex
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
    const refresh=mode===2||this.lastMirror!==mode||this.frame%2===0
    if(!refresh)return
    this.lastMirror=mode
    c.projectionMatrix.copy(cam.projectionMatrix)
    c.position.copy(cam.position)
    const up=V(0,1,0).applyQuaternion(cam.quaternion),dir=cam.getWorldDirection(V())
    if(mode===1){c.position.y=y*2-c.position.y;dir.y*=-1;up.y*=-1}
    else{c.position.z=-8.63*2-c.position.z;dir.z*=-1;up.z*=-1}
    c.up.copy(up);c.lookAt(dir.add(c.position));c.updateMatrixWorld()
    u.mirrorMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.mirrorPass.value=mode;u.reflections.value=null
    gl.setRenderTarget(this.reflect);gl.clear();gl.render(this.scene,c)
    u.mirrorPass.value=0;u.reflections.value=this.reflect.texture
  }
  render(state){
    const gl=this.gl,u=this.common,p=this.postUniforms,cam=this.camera
    gl.info.reset();this.frame++
    u.time.value=state.time;u.lightning.value=state.lightning||0;u.blackout.value=state.blackout??1
    for(const l of this.lamps)this.powers[l.index]=l.gain
    for(const z of this.zones.values()){
      z.lamps.forEach(({lamp,falloff},i)=>z.uniforms.lampCol.value[i].copy(lamp.col).multiplyScalar(lamp.gain*falloff))
    }
    for(const {s,lamp,intensity} of this.sprites)s.material.opacity=intensity*(lamp?lamp.gain:1)
    const player=cam.position
    this.skyMesh.position.copy(player)
    cam.updateMatrixWorld()
    // Only furniture participates. Keep the opaque room shells and windows,
    // and retain both floors from the court, including their wet reflections.
    const inside=player.z<-.14&&player.z> -8.87
    const gallery=player.z<3.38&&player.z> -8.87
    for(const {mesh,room,range} of this.visibleGroups){
      const r=mesh.geometry.boundingSphere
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
    const b=this.blurUniforms
    b.src.value=this.screen.texture;b.first.value=1;b.pixel.value.set(1.26/this.blurA.width,0)
    gl.setRenderTarget(this.blurA);gl.render(this.blur,this.ortho)
    b.src.value=this.blurA.texture;b.first.value=0;b.pixel.value.set(0,1.27/this.blurA.height)
    gl.setRenderTarget(this.blurB);gl.render(this.blur,this.ortho)
    p.fade.value=state.fade??1;p.brightness.value=this.options.brightness
    p.tick.value=Math.floor(state.time*31)%2048;p.fear.value=state.fear||0
    p.aoAmount.value=low?0:.94
    p.grainAmount.value=this.options.grain?.051:0
    const tan=Math.tan(cam.fov*Math.PI/360)
    p.frustum.value.set(tan*cam.aspect,tan)
    gl.setRenderTarget(null);gl.render(this.post,this.ortho)
    this.stats={draws:gl.info.render.calls,triangles:gl.info.render.triangles,size:[this.width,this.height],soft:this.software}
  }
  performance(dt){
    if(this.options.quality!=='auto'||dt>.5||dt<=0)return
    this.avg+=dt;this.frames++
    if(this.frames<90)return
    const avg=this.avg/this.frames
    let val=this.scale
    this.fast=avg<1/57?(this.fast||0)+1:0
    if(avg>1/42)val=Math.max(.58,this.scale-.1)
    else if(this.fast>=2){val=Math.min(1,this.scale+.06);this.fast=0}
    if(val!==this.scale){this.scale=val;this.resize()}
    this.avg=0;this.frames=0
  }
}

