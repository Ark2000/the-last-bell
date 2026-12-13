// Compare the indoor furniture visibility test against the full room set.
// Read both passes from the back buffer in the same animation frame. All
// world transforms, film grain, shadows and both mirror cameras are frozen.
export async function checkFrames(g){
  const v=g.view,gl=v.gl.getContext(),cam=v.camera
  const original=cam.clone(),groups=v.visibleGroups,hold=g.testHold
  const w=v.width,h=v.height
  const a=new Uint8Array(w*h*4),b=new Uint8Array(a.length)
  const scenes=[
    ['class',.862,5.55,-4.527,1.57,-.08],
    ['front',-4.117,5.53,-1.53,2.548],
    ['window',1.6,5.54,1.61,.464,-.082],
    ['gallery',22,5.53,1.56,1.805,-.107],
    ['ground',-20,1.55,2.74,-1.319,-.111],
    ['court',4,1.5,12,.233,.065],
    ['door',-17,1.53,-.147,-.81],
    ['mirror',21,5.529,-5.46,.012],
    ['stairs',-31,2.715,-4,3.14],
    ['gate',1.8,1.6,-6.53,3.122,-.113]
  ]
  const draw=dst=>{
    v.lastMirror=-1
    v.render({time:41.75,flash:1})
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,dst)
    const error=gl.getError()
    if(error)throw Error('WebGL error '+error)
    return v.stats.triangles
  }
  const results=[]
  try{
    g.testHold=true
    cam.fov=67;cam.updateProjectionMatrix()
    for(const [name,x,y,z,yaw,pitch=0] of scenes){
      await new Promise(requestAnimationFrame)
      if(v.width!==w||v.height!==h)throw Error('Viewport changed during the frame comparison')
      cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ')
      const optimized=draw(a)
      v.visibleGroups=[]
      for(const {mesh,range} of groups){
        const r=mesh.geometry.boundingSphere
        mesh.visible=cam.position.distanceTo(r.center)<r.radius+range
      }
      const original=draw(b)
      v.visibleGroups=groups
      let pixels=0,peak=0
      for(let i=0;i<a.length;i+=4){
        const delta=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
        if(delta>5)pixels++
        if(delta>peak)peak=delta
      }
      results.push({name,original,optimized,pixels,peak})
    }
  }finally{
    v.visibleGroups=groups;v.lastMirror=-1
    cam.copy(original);g.testHold=hold;g.prev=performance.now()
    if(g.mode==='menu')g.drawMenu(0)
    else if(g.state)v.render(g.state)
  }
  return results
}

