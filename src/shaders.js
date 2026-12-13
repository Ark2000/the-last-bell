export const surfaceVS=`
attribute vec4 style;
attribute vec3 shade;
uniform float powers[128];
varying vec3 vP,vN,vAlbedo;
varying vec2 tex;
varying vec3 prop;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  vP=p.xyz;
  vN=normalize(mat3(modelMatrix)*normal);
  vAlbedo=shade;
  tex=uv;
  prop=style.xyz;
  if(style.w>=0.)prop.z*=powers[int(style.w+.5)];
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
export const surfaceFS=`
precision highp sampler2DArray;
uniform sampler2DArray tiles;
uniform sampler2D atlas,lightAtlas,beamDepth,reflections,floorAO;
uniform mat4 beamMatrix,mirrorMatrix;
uniform vec4 lampPos[10];
uniform vec4 visitor;
uniform vec3 lampCol[10];
uniform vec3 ambient,beamPos,beamDir,fogColor;
uniform float time,flashlight,thunder,blackout,shadowPx,mirrorOn,mirrorPass,mirrorY,sky,lightning;
uniform int nLamps;
varying vec3 vP,vN,vAlbedo;
varying vec2 tex;
varying vec3 prop;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float sq(float a){return a*a;}
// Concentric waves on the playing field catch the corridor lights.
vec2 wave(vec2 st,float t){
  vec2 p=floor(st);
  float h=hash(p),age=fract(t+h*32.);
  vec2 delta=fract(st)-.32-.36*vec2(hash(p+15.4),hash(p-92.1));
  float r=length(delta);
  float q=(r-age*.352)*63.;
  float wavelet=sin(q)*(1.-smoothstep(.35,4.8,abs(q)))*sq(1.-age);
  return wavelet*delta/(r+.013);
}
float atten(float d2){return sq(max(0.,1.-d2/101.))/(.84+d2);}
float downShadow(vec3 l,float id,vec3 n){
  if(l.y<=.04)return 1.;
  vec3 l2=l-n*.018;
  vec2 xy=vec2(-l2.x,l2.z)/l2.y*.15765;
  float fade=smoothstep(.43,.495,max(abs(xy.x),abs(xy.y)));
  if(fade>=1.)return 1.;
  vec2 off=vec2(mod(id,6.),floor(id/6.));
  vec2 t=(xy+.5+off)/6.;
  float ref=1.0050251256*(1.-.08/(l2.y-.017));
  float sum=0.;
  vec2 v=vec2(1.0,.43)*shadowPx;
  for(int i=0;i<4;i++){
    float dep=textureLod(lightAtlas,t+v,0.).x;
    sum+=smoothstep(-.00024,.00045,dep-ref);
    v=mat2(-.737,.676,-.676,-.737)*v*1.22;
  }
  return mix(.088+.228*sum,1.,fade);
}
float beamShadow(vec3 p,vec3 n,float dist){
  vec4 q=beamMatrix*vec4(p+n*.012,1.);
  vec3 t=(q.xyz/q.w)*.5+.5;
  if(q.w<=0.||any(greaterThan(abs(t.xy-.5),vec2(.495))))return 0.;
  float sum=0.;
  vec2 v=vec2(.00081,.00039);
  for(int i=0;i<5;i++){
    float dep=textureLod(beamDepth,t.xy+v,0.).r;
    sum+=smoothstep(-.0001,.00012,dep-t.z+.00006+.00056/(1.+dist));
    v=mat2(-.737,.676,-.676,-.737)*v*1.20;
  }
  return .045+.955*sum/5.;
}
vec3 illuminate(vec3 n, vec3 v,vec3 l,vec3 col,vec3 base,float r){
  vec3 h=normalize(l+v);
  float nl=max(.0,dot(n,l)),nv=clamp(dot(n,v),0.,1.);
  float specPow=4.+120.*sq(1.-r);
  float spec=pow(max(0.,dot(n,h)),specPow)*(.05+.70*pow(1.-max(0.,dot(h,v)),5.));
  spec*=.25+specPow*.081;
  return col*(base*(.075+nl*.925)+spec*(1.1-r)*smoothstep(-.12,.25,nl));
}
void main(){
  #ifdef USE_DISCARD
  if(mirrorPass>.5&&mirrorPass<1.5&&vP.y<mirrorY+.008)discard;
  if(mirrorPass>1.5&&vP.z< -8.63)discard;
  #endif
  vec3 albedo=vAlbedo;
  float k=floor(prop.x+.5);
  float rough=prop.y;
  float grain=.0;
  vec2 st=tex;
  vec2 dx=dFdx(st),dy=dFdy(st);
  if(k>-.5){
    vec3 tx=textureGrad(tiles,vec3(st,k),dx,dy).rgb;
    grain=tx.g-.82;
    albedo*=tx;
  }else if(k< -1.5&&k> -3.5){
    vec4 tx=texture2D(atlas,st);
    #ifdef USE_DISCARD
    if(k< -2.5&&tx.a<.35)discard;
    #endif
    albedo*=tx.rgb;
  }
  vec3 delta=cameraPosition-vP;
  float dist=length(delta);
  vec3 view=delta/dist;
  vec3 n=normalize(vN);
  float nh=max(0.,n.y);
  bool floorMat=nh>.91&&(k==2.||k==6.||k==7.||k==5.);
  float wet=0.;
  if(floorMat){
    wet=k==7.?.78:k==6.?.68:(k==5.?.42:.17);
    if(vP.z>.3)wet+=.36;
  }
  vec2 grad=vec2(dFdx(grain),dFdy(grain));
  vec2 ripple=vec2(0.);
  if(floorMat&&vP.z>3.94&&vP.z<29.28&&vP.y<.121&&dist<19.&&mirrorPass<.5){
    ripple=(wave(vP.xz*1.733,time*1.3)+wave(vP.zx*2.369+.33,time*1.573).yx)*(1.-smoothstep(5.,19.,dist));
    n.xz+=ripple*.153;
    wet*=.75+.25*smoothstep(-.23,.11,grain);
  }
  vec3 ldx=dFdx(vP),ldy=dFdy(vP);
  vec3 bump=normalize(ldx+vec3(.00001))*grad.x+normalize(ldy+vec3(.00001))*grad.y;
  n=normalize(n-bump*(floorMat?.62:.91));
  rough=clamp(rough-grain*.24-wet*.26,.095,1.);
  vec3 base=albedo*albedo;
  float floorH=clamp(mod(vP.y+.06,4.)*.42,.0,1.);
  float edge=1.;
  if(vP.z<.03&&abs(vP.x)<30.){
    float x=min(mod(vP.x+30.,12.),12.-mod(vP.x+30.,12.));
    float z=min(abs(vP.z),abs(vP.z+9.));
    if(abs(n.x)>.9)x=2.;
    if(abs(n.z)>.9)z=2.;
    edge*=.57+.43*smoothstep(0.,1.6,min(x,z));
    if(abs(n.y)<.85)edge*=.65+.35*smoothstep(.02,.75,min(mod(vP.y,4.),4.-mod(vP.y,4.)));
  }
  float skySide=smoothstep(-4.,2.8,vP.z)*.62+(1.-smoothstep(-9.,-5.7,vP.z))*.64;
  vec3 color=base*ambient*(.77+.28*n.y+.22*floorH)*edge*(.64+.75*skySide)*blackout;
  color+=base*vec3(.34,.58,.76)*(skySide*.88+.12)*lightning;
  // Keep a little reflected light on the inside of the window reveals.
  for(int i=0;i<10;i++){
    if(i>=nLamps)break;
    vec3 lc=lampCol[i];
    if(dot(lc,lc)<.00002)continue;
    vec3 l=lampPos[i].xyz-vP;
    float d2=dot(l,l);
    if(d2>101.)continue;
    float invD=inversesqrt(max(d2,1e-5));
    vec3 lDir=l*invD;
    float nl=dot(n,lDir);
    float diff=atten(d2);
    float bounce=max(0.,.00155-d2*.000025);
    float id=lampPos[i].w;
    float shade=1.;
    if(id>=0.&&nl>-.15)shade=downShadow(l,id,n);
    color+=illuminate(n,view,lDir,lc*(shade*diff),base,rough);
    color+=base*lc*bounce*edge;
  }
  if(flashlight>.01&&dist<22.){
    vec3 vec=vP-beamPos;
    float d=length(vec);
    float a=dot(normalize(vec),beamDir);
    float hot=smoothstep(.91,.997,a);
    float cone=.31*smoothstep(.79,.959,a)+hot*.69;
    cone*=.97+.048*sin(a*257.);
    if(cone>.004){
      float sh=beamShadow(vP,n,d);
      vec3 light=vec3(1.,.901,.693)*(.95+.05*hot)*cone*flashlight*(10./(2.95+d*d*.73))*sh;
      color+=illuminate(n,view,-normalize(vec),light,base,rough);
    }
  }
  float level=step(3.94,vP.y);
  vec2 aoUv=vec2((vP.x+37.)/74.,(vP.z+10.)/46.*.5+.5*level);
  float ao=texture2D(floorAO,aoUv).r;
  if(abs(vP.x)<36.9&&vP.z> -10.&&vP.z<35.8){
    color*=mix(ao,1.,smoothstep(.015,.69,abs(vP.y-level*4.)));
  }
  if(floorMat&&abs(vP.y-visitor.y)<.18&&(visitor.w>.5||(visitor.w<-.5&&mirrorPass>1.5))){
    vec2 d=vP.xz-visitor.xz;
    float r2=dot(d,d);
    color*=1.-.45*exp(-r2*4.9)-.43*exp(-r2*42.);
  }
  color+=base*max(0.,prop.z);
  // Soft shoulder. Reflection target stores the same display-referred values.
  color=1.-exp(-color*1.1);
  color=sqrt(max(color,0.));
  // HDR target: strong emitters keep their overshoot past the shoulder so the bloom prefilter sees them.
  if(mirrorPass<.5)color+=base*max(0.,prop.z-1.)*.3;
  if(mirrorOn>.5&&mirrorPass<.5&&((mirrorOn<1.5&&wet>.1&&abs(vP.y-mirrorY)<.05)||(mirrorOn>1.5&&k< -3.5))){
    vec4 q=mirrorMatrix*vec4(vP,1.);
    vec2 t=q.xy/q.w*.5+.5;
    float wall=step(1.5,mirrorOn);
    t+=grad*mix(.079,.006,wall)+ripple*.045;
    vec3 reflection=texture2D(reflections,t).rgb;
    float f=mix((.155+.69*pow(1.-max(view.y,0.),2.4))*min(1.,wet),.84,wall);
    color=mix(color,reflection*vec3(.88,.99,1.),f);
  }
  color+=length(ripple)*vec3(.058,.081,.094);
  float haze=1.-exp(-dist*(.013+.009*smoothstep(-6.,11.,vP.z)));
  vec3 mist=fogColor+vec3(.18,.26,.32)*lightning;
  color=mix(color,mist,haze);
  gl_FragColor=vec4(color,1.);
}
`

export const quadVS=`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const postFS=`
varying vec2 vUv;
uniform sampler2D src,glow,aoTex;
uniform vec2 pixel;
uniform float tick,brightness,fear,fade,grainAmount,aoAmount,glowGain;
float hash(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
void main(){
  vec2 uv=vUv,center=uv-.5;
  float grain=hash(gl_FragCoord.xy+vec2(tick*5.723,tick*.31));
  float v=dot(center,center);
  if(fear>.02)uv.x+=fear*(sin(uv.y*48.+tick*.22)*.0018+(grain-.5)*.0009);
  vec3 c=texture2D(src,uv).rgb;
  if(fear>.02){
    c.r=texture2D(src,uv+center*vec2(.019,.004)*fear).r;
    c.b=texture2D(src,uv-center*vec2(.021,.003)*fear).b;
  }
  // Half-resolution bilateral SSAO from the engine's AOPass.
  if(aoAmount>.1)c*=mix(1.,texture2D(aoTex,vUv).r,aoAmount);
  c+=texture2D(glow,uv).rgb*glowGain;
  c=min(c,vec3(1.6));
  c=(c-.125)*1.10+.118;
  float l=dot(c,vec3(.3,.58,.12));
  c=mix(vec3(l),c,.89);
  c*=vec3(.961,1.01,1.015);
  c*=brightness*(1.-smoothstep(.055,.54,v)*(.52+fear*.44));
  c+=vec3(.005,.009,.012);
  c=mix(c,c*vec3(1.18,.65,.53),fear*.68);
  c+=(grain-.5)*grainAmount*(.44+min(.8,l*2.5)+fear);
  gl_FragColor=vec4(max(c*fade,vec3(0.)),1.);
}
`
