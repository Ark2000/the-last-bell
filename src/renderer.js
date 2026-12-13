import * as T from 'three/webgpu'
import { uniform, uniformArray } from 'three/tsl'
import { RenderPipeline, DynamicResolution } from 'web-fps-engine'
import {
  createDepthWriteMaterial,
  createSurfaceMaterial,
  createGlassMaterial,
  createSkyMaterial,
  createPostGrade,
} from './shaders.js'
import { V } from './geometry.js'
import { canvas } from './art.js'
import { ROOMS } from './space.js'

const RT = (w, h, halfFloat = false) =>
  new T.RenderTarget(w, h, {
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
    type: halfFloat ? T.HalfFloatType : T.UnsignedByteType,
  })

function spriteMap() {
  const c = canvas(128, 128)
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, a] of [
    [0, 0.75],
    [0.11, 0.32],
    [0.3, 0.15],
    [0.6, 0.033],
    [1, 0],
  ]) {
    g.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  }
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c.canvas)
}

const FLOOR_AO = 2048
function fnv(f32) {
  const u = new Uint32Array(f32.buffer, f32.byteOffset, f32.length)
  let h = 0x811c9dc5
  for (let i = 0; i < u.length; i++) {
    h ^= u[i]
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

export class View {
  constructor(engine, art, options, bakes = null) {
    this.options = options
    this.engine = engine
    this.art = art
    this.bakes = bakes
    const gl = (this.gl = engine.renderer)
    gl.autoClear = false
    gl.info.autoReset = false
    const caps = (this.caps = engine.caps)
    this.software = caps.software
    this.integrated = caps.integrated
    this.hdr = caps.hdrFormat
    this.scale = this.software ? 0.64 : this.integrated ? 0.84 : 1
    art.renderer = gl

    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(67, 1, 0.046, 130)
    this.camera.rotation.order = 'YXZ'
    this.mirrorCam = this.camera.clone()
    this.mirrorCam.layers.enable(3)
    this.spotCam = new T.PerspectiveCamera(78, 1, 0.06, 25)
    this.spotCam.layers.set(2)
    this.lightCam = new T.PerspectiveCamera(145, 1, 0.08, 16)
    this.lightCam.layers.set(1)
    this.lightCam.rotation.x = -Math.PI / 2

    this.zones = new Map()
    this.zoneList = []
    this.lamps = []
    this.shadowCount = 0
    this.sprites = []
    this.visibleGroups = []

    const tile = (this.shadowTile = this.software ? 256 : Math.min(512, Math.floor(caps.maxTexture / 6)))
    this.shadow = RT(tile * 6, tile * 6, true)
    this.beam = RT(this.software ? 512 : 1024, this.software ? 512 : 1024, true)
    this.depthMat = createDepthWriteMaterial()
    this.reflect = RT(16, 16, false)

    const steps = [0.65, 0.75, 0.85, 1]
    this.dynres = new DynamicResolution({ targetMs: 1000 / 60, steps, window: 120, hysteresisSec: 2 })
    this.sprite = spriteMap()
    this.powers = new Float32Array(128).fill(1)
    const aoTex = (this.floorAOTex = new T.DataTexture(
      new Uint8Array(FLOOR_AO * FLOOR_AO).fill(255),
      FLOOR_AO,
      FLOOR_AO,
      T.RedFormat,
      T.UnsignedByteType,
    ))
    aoTex.magFilter = T.LinearFilter
    aoTex.minFilter = T.LinearMipmapLinearFilter
    aoTex.generateMipmaps = true
    aoTex.needsUpdate = true
    const black = (this.blackTex = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1))
    black.needsUpdate = true

    this.common = {
      tiles: art.tiles,
      atlas: art.atlas,
      powers: uniformArray(this.powers, 'float'),
      floorAO: aoTex,
      lightAtlas: this.shadow.texture,
      beamDepth: this.beam.texture,
      reflections: this.reflect.texture,
      beamMatrix: uniform(new T.Matrix4()),
      mirrorMatrix: uniform(new T.Matrix4()),
      beamPos: uniform(V()),
      beamDir: uniform(V(0, 0, -1)),
      fogColor: uniform(V(0.112, 0.183, 0.199)),
      visitor: uniform(new T.Vector4(0, 0, 0, 0)),
      flashlight: uniform(0),
      time: uniform(0),
      lightning: uniform(0),
      blackout: uniform(1),
      shadowPx: uniform(1 / (tile * 6)),
      mirrorPass: uniform(0),
      mirrorOn: uniform(0),
      mirrorY: uniform(0),
    }

    this.postUniforms = {
      glowGain: uniform(0.085),
      brightness: uniform(1),
      fade: uniform(1),
      fear: uniform(0),
      tick: uniform(0),
      grainAmount: uniform(0.049),
      aoAmount: uniform(1),
    }

    this.pipe = new RenderPipeline(engine, {
      scene: this.scene,
      camera: this.camera,
      gradeNode: createPostGrade(this.postUniforms),
      bloom: { strength: 1.0, radius: 0.45, threshold: 0.6, smoothWidth: 0.4 },
      ao: { radius: 0.25, scale: 1.2, samples: 8, resolutionScale: 0.5 },
      dynamicResolution: false,
    })

    this._up = V()
    this._dir = V()
    this.stats = { draws: 0, triangles: 0, size: [0, 0], soft: this.software, hdr: this.hdr, backend: engine.backend, scale: 1 }
    this.sky()
    this.resize()
    this.frames = 0
    this.gpuTime = 0
    this.avg = 0
    this.lastMirror = -1
    this.frame = 0
    this.mirrorAt = -1
  }

  sky() {
    const m = createSkyMaterial(this.common)
    const sky = (this.skyMesh = new T.Mesh(new T.SphereGeometry(104, 28, 16), m))
    sky.renderOrder = -1
    sky.frustumCulled = false
    this.scene.add(sky)
  }

  resize() {
    const w = Math.max(innerWidth, 1)
    const h = Math.max(innerHeight, 1)
    const quality = this.options.quality
    const scale = quality === 'high' ? 1.25 : quality === 'low' ? 0.64 : this.scale * this.dynres.scale
    const k =
      Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt((this.integrated && quality !== 'high' ? 1740000 : 2260000) / w / h),
      ) * scale
    const W = Math.max(240, Math.round(w * k))
    const H = Math.max(160, Math.round(h * k))
    const sizeChanged = W !== this.width || H !== this.height
    this.width = W
    this.height = H
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (sizeChanged) {
      this.gl.setPixelRatio(1)
      this.gl.setSize(W, H, false)
      this.reflect.setSize(Math.ceil(W * 0.33), Math.ceil(H * 0.33))
      this.lastMirror = -1
    }
    this.stats.size[0] = W
    this.stats.size[1] = H
  }

  zone(name, ambient = [0.038, 0.064, 0.072]) {
    if (!this.zones.has(name)) {
      const lampPosArr = Array.from({ length: 10 }, () => new T.Vector4())
      const lampColArr = Array.from({ length: 10 }, () => V())
      const u = {
        ...this.common,
        ambient: uniform(V(...ambient)),
        nLamps: uniform(0),
        lampPos: uniformArray(lampPosArr, 'vec4'),
        lampCol: uniformArray(lampColArr, 'vec3'),
        lampPosArr,
        lampColArr,
      }
      const material = createSurfaceMaterial(u, { cut: false })
      const cutMaterial = createSurfaceMaterial(u, { cut: true })
      const z = { name, lamps: [], uniforms: u, material, cutMaterial, opaqueMeshes: [] }
      this.zones.set(name, z)
      ;(this.zoneList ??= []).push(z)
    }
    return this.zones.get(name)
  }

  mesh(g, zone, opts) {
    let hasCut = false
    if (!opts.glass && g.attributes?.style) {
      const arr = g.attributes.style.array
      for (let i = 0; i < arr.length; i += 4) {
        if (arr[i] < -2.5) {
          hasCut = true
          break
        }
      }
    }
    const zObj = opts.glass ? null : this.zone(zone)
    const material = opts.glass ? createGlassMaterial(this.common) : hasCut ? zObj.cutMaterial : zObj.material
    const mesh = new T.Mesh(g, material)
    if (zObj && !hasCut) zObj.opaqueMeshes.push(mesh)
    if (opts.static !== false) mesh.layers.enable(1)
    if (opts.beam !== false) mesh.layers.enable(2)
    if (opts.cull) this.visibleGroups.push({ mesh, zone, room: ROOMS.find((r) => r.id === zone), range: opts.cull })
    return mesh
  }

  lamp(zone, x, y, z, col, strength, opts = {}) {
    const lamp = {
      pos: V(x, y, z),
      col: V(...col).multiplyScalar(strength),
      gain: 1,
      base: 1,
      zone,
      shadow: -1,
      index: this.lamps.length,
      ...opts,
    }
    if (lamp.index >= 128) throw Error('Too many lamps')
    lamp.shadow = opts.shadow && this.shadowCount < 36 ? this.shadowCount++ : -1
    this.lamps.push(lamp)
    this.link(zone, lamp)
    return lamp
  }

  link(zone, lamp, falloff = 1) {
    const v = this.zone(zone)
    if (v.lamps.length >= 10) throw Error('Light group overfull ' + zone)
    v.lamps.push({ lamp, falloff })
    const i = v.lamps.length - 1
    v.uniforms.lampPosArr[i].set(lamp.pos.x, lamp.pos.y, lamp.pos.z, lamp.shadow)
    v.uniforms.nLamps.value = i + 1
  }

  halo(x, y, z, w, h, color, intensity, lamp = null) {
    const s = new T.Sprite(
      new T.SpriteNodeMaterial({
        map: this.sprite,
        transparent: true,
        color,
        blending: T.AdditiveBlending,
        opacity: intensity,
        depthWrite: false,
        fog: false,
      }),
    )
    s.position.set(x, y, z)
    s.scale.set(w, h, 1)
    this.sprites.push({ s, lamp, intensity })
    this.scene.add(s)
    return s
  }

  contact(space) {
    const list = []
    for (const [i, floor] of [
      [0, 0],
      [1, 4],
    ]) {
      for (const b of space.solids) {
        if (b.door || b.minY > floor + 0.32 || b.maxY < floor + 0.14) continue
        const pad = b.h > 1.3 ? 0.18 : 0.06
        list.push(i, b.minX - pad, b.minZ - pad, b.w + 2 * pad, b.d + 2 * pad, b.h > 1.3 ? 0xe2 / 255 : 0xb8 / 255)
      }
    }
    const rects = new Float32Array(list)
    const aoTex = this.floorAOTex
    if (!this.bakes) {
      this.contactReady = Promise.resolve()
      return
    }
    this.contactReady = this.bakes.run('contact:' + fnv(rects) + ':' + FLOOR_AO, 'contact', { rects, size: FLOOR_AO }).then((data) => {
      aoTex.image.data.set(data)
      aoTex.needsUpdate = true
    })
  }

  bake() {
    const gl = this.gl
    const c = this.lightCam
    const size = this.shadowTile
    for (const { mesh } of this.visibleGroups) mesh.visible = true
    this.scene.updateMatrixWorld(true)
    const prevOverride = this.scene.overrideMaterial
    const prevClear = gl.getClearColor(new T.Color()).clone()
    const prevAlpha = gl.getClearAlpha()
    this.scene.overrideMaterial = this.depthMat
    gl.setClearColor(0xffffff, 1)
    gl.setRenderTarget(this.shadow)
    gl.clear()
    for (const l of this.lamps) {
      if (l.shadow >= 0) {
        const x = l.shadow % 6
        const y = Math.floor(l.shadow / 6)
        this.shadow.viewport.set(x * size, y * size, size, size)
        gl.setRenderTarget(this.shadow)
        c.position.copy(l.pos)
        gl.render(this.scene, c)
      }
    }
    this.shadow.viewport.set(0, 0, size * 6, size * 6)
    gl.setRenderTarget(null)
    gl.setClearColor(prevClear, prevAlpha)
    this.scene.overrideMaterial = prevOverride
  }

  shine(flash) {
    const gl = this.gl
    const u = this.common
    const c = this.spotCam
    u.flashlight.value = flash
    if (flash < 0.002) return
    c.position.set(0.118, -0.145, -0.024).applyQuaternion(this.camera.quaternion).add(this.camera.position)
    c.quaternion.copy(this.camera.quaternion)
    c.rotateY(0.023)
    c.rotateX(0.032)
    c.updateMatrixWorld()
    u.beamPos.value.copy(c.position)
    c.getWorldDirection(u.beamDir.value)
    u.beamMatrix.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    const prevClear = gl.getClearColor(new T.Color()).clone()
    const prevAlpha = gl.getClearAlpha()
    this.scene.overrideMaterial = this.depthMat
    gl.setClearColor(0xffffff, 1)
    gl.setRenderTarget(this.beam)
    gl.clear()
    gl.render(this.scene, c)
    gl.setRenderTarget(null)
    gl.setClearColor(prevClear, prevAlpha)
    this.scene.overrideMaterial = null
  }

  mirror(mode, y, t) {
    const u = this.common
    const cam = this.camera
    const c = this.mirrorCam
    const gl = this.gl
    u.mirrorOn.value = mode
    u.mirrorY.value = y
    if (!mode) return
    const dir = cam.getWorldDirection(this._dir)
    if (mode === 1 && dir.y > 0.35 && this.lastMirror === mode) return
    const now = t
    const interval = mode === 2 ? 1 / 61 : 1 / 24
    const refresh = this.lastMirror !== mode || now - this.mirrorAt >= interval || now < this.mirrorAt
    if (!refresh) return
    this.lastMirror = mode
    this.mirrorAt = now
    c.projectionMatrix.copy(cam.projectionMatrix)
    c.position.copy(cam.position)
    const up = this._up.set(0, 1, 0).applyQuaternion(cam.quaternion)
    if (mode === 1) {
      c.position.y = y * 2 - c.position.y
      dir.y *= -1
      up.y *= -1
    } else {
      c.position.z = -8.63 * 2 - c.position.z
      dir.z *= -1
      up.z *= -1
    }
    c.up.copy(up)
    c.lookAt(dir.add(c.position))
    c.updateMatrixWorld()
    u.mirrorMatrix.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    u.mirrorPass.value = mode
    const zones = this.zoneList
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i]
      const ms = z.opaqueMeshes
      for (let j = 0; j < ms.length; j++) ms[j].material = z.cutMaterial
    }
    gl.setRenderTarget(this.reflect)
    gl.clear()
    gl.render(this.scene, c)
    gl.setRenderTarget(null)
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i]
      const ms = z.opaqueMeshes
      for (let j = 0; j < ms.length; j++) ms[j].material = z.material
    }
    u.mirrorPass.value = 0
  }

  render(state) {
    const gl = this.gl
    const u = this.common
    const p = this.postUniforms
    const cam = this.camera
    gl.info.reset()
    this.frame++
    u.time.value = state.time
    u.lightning.value = state.lightning || 0
    u.blackout.value = state.blackout ?? 1
    const lamps = this.lamps
    const powers = this.powers
    for (let i = 0; i < lamps.length; i++) powers[lamps[i].index] = lamps[i].gain
    const zones = this.zoneList
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i]
      const cols = z.uniforms.lampColArr
      for (let j = 0; j < z.lamps.length; j++) {
        const { lamp, falloff } = z.lamps[j]
        cols[j].copy(lamp.col).multiplyScalar(lamp.gain * falloff)
      }
    }
    const sprites = this.sprites
    for (let i = 0; i < sprites.length; i++) {
      const q = sprites[i]
      q.s.material.opacity = q.intensity * (q.lamp ? q.lamp.gain : 1)
    }
    const player = cam.position
    this.skyMesh.position.copy(player)
    cam.updateMatrixWorld()

    const inside = player.z < -0.14 && player.z > -8.87
    const gallery = player.z < 3.38 && player.z > -8.87
    const groups = this.visibleGroups
    for (let i = 0; i < groups.length; i++) {
      const { mesh, room, range } = groups[i]
      const r = mesh.geometry.boundingSphere
      mesh.visible =
        (!room || ((!inside || Math.abs(player.x - room.x) < 6.12) && (!gallery || Math.abs(player.y - room.y - 1.55) < 2.76))) &&
        player.distanceToSquared(r.center) < (range + r.radius) ** 2
    }

    this.shine(state.flash || 0)
    const low = this.options.quality === 'low' || this.software
    const bathroom = player.x > 18 && player.x < 30 && player.z < 1.2 && player.y > 4
    const wet = !low && (player.z > -1.5 || (player.z < -6.12 && Math.abs(player.x) < 5.8)) && player.z < 35 && Math.abs(player.x) < 35.95
    this.mirror(bathroom ? 2 : wet ? 1 : 0, player.y > 4 ? 4 : 0, state.time)

    p.fade.value = state.fade ?? 1
    p.brightness.value = this.options.brightness
    p.tick.value = Math.floor(state.time * 31) % 2048
    p.fear.value = state.fear || 0
    p.aoAmount.value = low ? 0 : 0.94
    p.grainAmount.value = this.options.grain ? 0.051 : 0

    this.pipe.render(0, state.time)
    const st = this.stats
    const ri = gl.info.render
    st.draws = ri.drawCalls ?? ri.calls ?? 0
    st.triangles = ri.triangles ?? 0
    st.scale = this.dynres.scale
  }

  performance(dt) {
    if (this.options.quality !== 'auto' || dt > 0.5 || dt <= 0) return
    if (this.dynres.update(dt, this.engine.stats)) this.resize()
  }

  async restoreGPU() {
    const a = this.art
    if (!a.tiles.image.data && this.rebakeTiles) a.setTiles(await this.rebakeTiles())
    a.tiles.needsUpdate = true
    a.atlas.needsUpdate = true
    this.sprite.needsUpdate = true
    if (this.common.floorAO) this.common.floorAO.needsUpdate = true
    this.resize()
    this.bake()
    this.lastMirror = -1
  }
}
