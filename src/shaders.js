import * as T from 'three/webgpu'
import {
  Fn,
  Loop,
  If,
  Discard,
  attribute,
  texture,
  uv,
  positionLocal,
  positionWorld,
  positionView,
  normalWorld,
  cameraPosition,
  screenCoordinate,
  dFdx,
  dFdy,
  vec2,
  vec3,
  vec4,
  float,
  int,
  abs,
  max,
  min,
  mix,
  clamp,
  smoothstep,
  step,
  floor,
  fract,
  mod,
  sin,
  cos,
  exp,
  pow,
  sqrt,
  dot,
  length,
  normalize,
} from 'three/tsl'
import { triangularDither } from 'web-fps-engine'

const hash2 = Fn(([p]) => {
  const p3 = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar()
  p3.addAssign(dot(p3, vec3(p3.y, p3.z, p3.x).add(33.33)))
  return fract(p3.x.add(p3.y).mul(p3.z))
})

const hashGrain = Fn(([p]) => fract(fract(dot(p, vec2(0.06711056, 0.00583715))).mul(52.982)))

const sq = (x) => x.mul(x)

const wave2 = Fn(([st, t]) => {
  const p = floor(st)
  const h = hash2(p)
  const age = fract(t.add(h.mul(32.0)))
  const jitter = vec2(hash2(p.add(15.4)), hash2(p.sub(92.1)))
  const delta = fract(st).sub(0.32).sub(jitter.mul(0.36))
  const r = length(delta)
  const q = r.sub(age.mul(0.352)).mul(63.0)
  const wavelet = sin(q).mul(float(1.0).sub(smoothstep(0.35, 4.8, abs(q)))).mul(sq(float(1.0).sub(age)))
  return delta.mul(wavelet).div(r.add(0.013))
})

const atten = (d2) => sq(max(float(0.0), float(1.0).sub(d2.div(101.0)))).div(d2.add(0.84))

const illuminate = Fn(([n, v, l, col, base, r]) => {
  const h = normalize(l.add(v))
  const nl = max(float(0.0), dot(n, l))
  const specPow = sq(float(1.0).sub(r)).mul(120.0).add(4.0)
  const fres = pow(float(1.0).sub(max(float(0.0), dot(h, v))), float(5.0)).mul(0.7).add(0.05)
  const spec = pow(max(float(0.0), dot(n, h)), specPow).mul(fres).mul(specPow.mul(0.081).add(0.25))
  const diff = base.mul(nl.mul(0.925).add(0.075))
  const sp = vec3(spec.mul(float(1.1).sub(r)).mul(smoothstep(-0.12, 0.25, nl)))
  return col.mul(diff.add(sp))
})

/** Linear view-distance depth writer (normalized by 25m) — identical on WebGPU & WebGL2. */
export function createDepthWriteMaterial() {
  const mat = new T.MeshBasicNodeMaterial({ side: T.FrontSide, fog: false })
  mat.colorNode = Fn(() => {
    const d = clamp(positionView.z.negate().div(25.0), 0.0, 1.0)
    return vec4(d, d, d, float(1.0))
  })()
  return mat
}

/**
 * Campus Uber-Shader rewritten in native WebGPU/TSL (`MeshBasicNodeMaterial`).
 * `cut = false` omits Discard for full hardware Early-Z on opaque walls;
 * `cut = true` enables alpha cutouts and mirror clip planes.
 */
export function createSurfaceMaterial(u, { cut = false } = {}) {
  const mat = new T.MeshBasicNodeMaterial({ fog: false })
  const aStyle = attribute('style', 'vec4')
  const aShade = attribute('shade', 'vec3')

  const downShadow = Fn(([l, id, n]) => {
    const out = float(1.0).toVar()
    If(l.y.greaterThan(0.04), () => {
      const l2 = l.sub(n.mul(0.018))
      const xy = vec2(l2.x.negate(), l2.z).div(l2.y).mul(0.15765)
      const fade = smoothstep(0.43, 0.495, max(abs(xy.x), abs(xy.y)))
      If(fade.lessThan(1.0), () => {
        const off = vec2(mod(id, 6.0), floor(id.div(6.0)))
        const t = xy.add(0.5).add(off).div(6.0)
        const ref = l2.y.sub(0.055)
        const sum = float(0.0).toVar()
        const v = vec2(1.0, 0.43).mul(u.shadowPx).toVar()
        Loop(4, () => {
          const dep = texture(u.lightAtlas, clamp(t.add(v), 0.0, 1.0)).r.mul(25.0)
          sum.addAssign(smoothstep(-0.08, 0.12, dep.sub(ref)))
          const nx = v.x.mul(-0.737).sub(v.y.mul(0.676)).mul(1.22)
          const ny = v.x.mul(0.676).sub(v.y.mul(0.737)).mul(1.22)
          v.assign(vec2(nx, ny))
        })
        out.assign(mix(sum.mul(0.228).add(0.088), float(1.0), fade))
      })
    })
    return out
  })

  const beamShadow = Fn(([p, n, dist]) => {
    const out = float(0.0).toVar()
    const q = u.beamMatrix.mul(vec4(p.add(n.mul(0.015)), 1.0))
    const t = q.xy.div(max(q.w, float(0.0001))).mul(0.5).add(0.5)
    const inBounds = q.w.greaterThan(0.0).and(abs(t.x.sub(0.5)).lessThan(0.495)).and(abs(t.y.sub(0.5)).lessThan(0.495))
    If(inBounds, () => {
      const viewDist = dot(p.sub(u.beamPos), u.beamDir)
      const ref = viewDist.sub(float(0.07).add(dist.mul(0.012)))
      const sum = float(0.0).toVar()
      const v = vec2(0.00081, 0.00039).toVar()
      Loop(5, () => {
        const dep = texture(u.beamDepth, clamp(t.add(v), 0.0, 1.0)).r.mul(25.0)
        sum.addAssign(smoothstep(-0.05, 0.09, dep.sub(ref)))
        const nx = v.x.mul(-0.737).sub(v.y.mul(0.676)).mul(1.2)
        const ny = v.x.mul(0.676).sub(v.y.mul(0.737)).mul(1.2)
        v.assign(vec2(nx, ny))
      })
      out.assign(sum.div(5.0).mul(0.955).add(0.045))
    })
    return out
  })

  mat.colorNode = Fn(() => {
    const vP = positionWorld
    const vN = normalize(normalWorld)
    const st = uv()

    if (cut) {
      If(u.mirrorPass.greaterThan(0.5).and(u.mirrorPass.lessThan(1.5)).and(vP.y.lessThan(u.mirrorY.add(0.008))), () => {
        Discard()
      })
      If(u.mirrorPass.greaterThan(1.5).and(vP.z.lessThan(-8.63)), () => {
        Discard()
      })
    }

    const albedo = aShade.toVar()
    const k = floor(aStyle.x.add(0.5))
    const rough = aStyle.y.toVar()
    const emit = aStyle.z.toVar()
    If(aStyle.w.greaterThanEqual(0.0), () => {
      const idx = clamp(int(aStyle.w.add(0.5)), 0, 127)
      emit.mulAssign(u.powers.element(idx))
    })

    const grain = float(0.0).toVar()
    const layer = clamp(k, 0.0, 15.0)
    const tileSample = texture(u.tiles, st).depth(layer).rgb
    const atlasSample = texture(u.atlas, st)
    If(k.greaterThan(-0.5), () => {
      grain.assign(tileSample.g.sub(0.82))
      albedo.mulAssign(tileSample)
    }).ElseIf(k.lessThan(-1.5).and(k.greaterThan(-3.5)), () => {
      if (cut) {
        If(k.lessThan(-2.5).and(atlasSample.a.lessThan(0.35)), () => {
          Discard()
        })
      }
      albedo.mulAssign(atlasSample.rgb)
    })

    const delta = cameraPosition.sub(vP)
    const dist = max(length(delta), float(0.0001))
    const view = delta.div(dist)
    const n = vN.toVar()
    const nh = max(float(0.0), n.y)
    const isFloorK = abs(k.sub(2.0)).lessThan(0.5)
      .or(abs(k.sub(6.0)).lessThan(0.5))
      .or(abs(k.sub(7.0)).lessThan(0.5))
      .or(abs(k.sub(5.0)).lessThan(0.5))
    const floorMat = nh.greaterThan(0.91).and(isFloorK)

    const wet = float(0.0).toVar()
    If(floorMat, () => {
      const w0 = mix(
        mix(mix(float(0.17), float(0.42), step(4.5, k)), float(0.68), step(5.5, k)),
        float(0.78),
        step(6.5, k),
      )
      wet.assign(w0.add(step(0.3, vP.z).mul(0.36)))
    })

    const grad = vec2(dFdx(grain), dFdy(grain))
    const ripple = vec2(0.0, 0.0).toVar()
    const rainZone = floorMat
      .and(vP.z.greaterThan(3.94))
      .and(vP.z.lessThan(29.28))
      .and(vP.y.lessThan(0.121))
      .and(dist.lessThan(19.0))
      .and(u.mirrorPass.lessThan(0.5))
    If(rainZone, () => {
      const wA = wave2(vP.xz.mul(1.733), u.time.mul(1.3))
      const wB = wave2(vec2(vP.z, vP.x).mul(2.369).add(0.33), u.time.mul(1.573))
      const fadeR = float(1.0).sub(smoothstep(5.0, 19.0, dist))
      ripple.assign(wA.add(vec2(wB.y, wB.x)).mul(fadeR))
      n.assign(vec3(n.x.add(ripple.x.mul(0.153)), n.y, n.z.add(ripple.y.mul(0.153))))
      wet.mulAssign(smoothstep(-0.23, 0.11, grain).mul(0.25).add(0.75))
    })

    const ldx = dFdx(vP)
    const ldy = dFdy(vP)
    const bump = normalize(ldx.add(vec3(0.00001))).mul(grad.x).add(normalize(ldy.add(vec3(0.00001))).mul(grad.y))
    n.assign(normalize(n.sub(bump.mul(mix(float(0.91), float(0.62), floorMat.toFloat())))))
    rough.assign(clamp(rough.sub(grain.mul(0.24)).sub(wet.mul(0.26)), 0.095, 1.0))

    const base = albedo.mul(albedo)
    const floorH = clamp(mod(vP.y.add(0.06), 4.0).mul(0.42), 0.0, 1.0)
    const edge = float(1.0).toVar()
    If(vP.z.lessThan(0.03).and(abs(vP.x).lessThan(30.0)), () => {
      const mx = mod(vP.x.add(30.0), 12.0)
      const x0 = min(mx, float(12.0).sub(mx))
      const z0 = min(abs(vP.z), abs(vP.z.add(9.0)))
      const x1 = mix(x0, float(2.0), step(0.9, abs(n.x)))
      const z1 = mix(z0, float(2.0), step(0.9, abs(n.z)))
      edge.mulAssign(smoothstep(0.0, 1.6, min(x1, z1)).mul(0.43).add(0.57))
      If(abs(n.y).lessThan(0.85), () => {
        const my = mod(vP.y, 4.0)
        edge.mulAssign(smoothstep(0.02, 0.75, min(my, float(4.0).sub(my))).mul(0.35).add(0.65))
      })
    })

    const skySide = smoothstep(-4.0, 2.8, vP.z).mul(0.62).add(float(1.0).sub(smoothstep(-9.0, -5.7, vP.z)).mul(0.64))
    const color = base
      .mul(u.ambient)
      .mul(n.y.mul(0.28).add(0.77).add(floorH.mul(0.22)))
      .mul(edge)
      .mul(skySide.mul(0.75).add(0.64))
      .mul(u.blackout)
      .toVar()
    color.addAssign(base.mul(vec3(0.34, 0.58, 0.76)).mul(skySide.mul(0.88).add(0.12)).mul(u.lightning))

    // Up to 10 active zone lamps
    Loop(10, ({ i }) => {
      If(float(i).lessThan(u.nLamps), () => {
        const lc = u.lampCol.element(i)
        If(dot(lc, lc).greaterThan(0.00002), () => {
          const lp = u.lampPos.element(i)
          const l = lp.xyz.sub(vP)
          const d2 = dot(l, l)
          If(d2.lessThan(101.0), () => {
            const lDir = l.div(sqrt(max(d2, float(0.00001))))
            const nl = dot(n, lDir)
            const diff = atten(d2)
            const bounce = max(float(0.0), float(0.00155).sub(d2.mul(0.000025)))
            const shade = float(1.0).toVar()
            If(lp.w.greaterThanEqual(0.0).and(nl.greaterThan(-0.15)), () => {
              shade.assign(downShadow(l, lp.w, n))
            })
            color.addAssign(illuminate(n, view, lDir, lc.mul(shade.mul(diff)), base, rough))
            color.addAssign(base.mul(lc).mul(bounce).mul(edge))
          })
        })
      })
    })

    // Flashlight cone + shadow
    If(u.flashlight.greaterThan(0.01).and(dist.lessThan(22.0)), () => {
      const vec = vP.sub(u.beamPos)
      const d = max(length(vec), float(0.0001))
      const dir = vec.div(d)
      const a = dot(dir, u.beamDir)
      const hot = smoothstep(0.91, 0.997, a)
      const cone = smoothstep(0.79, 0.959, a).mul(0.31).add(hot.mul(0.69)).mul(sin(a.mul(257.0)).mul(0.048).add(0.97))
      If(cone.greaterThan(0.004), () => {
        const sh = beamShadow(vP, n, d)
        const light = vec3(1.0, 0.901, 0.693)
          .mul(hot.mul(0.05).add(0.95))
          .mul(cone)
          .mul(u.flashlight)
          .mul(float(10.0).div(d.mul(d).mul(0.73).add(2.95)))
          .mul(sh)
        color.addAssign(illuminate(n, view, dir.negate(), light, base, rough))
      })
    })

    // Floor contact AO
    const level = step(3.94, vP.y)
    const aoUv = vec2(vP.x.add(37.0).div(74.0), vP.z.add(10.0).div(46.0).mul(0.5).add(level.mul(0.5)))
    const floorAo = texture(u.floorAO, clamp(aoUv, 0.0, 1.0)).r
    If(abs(vP.x).lessThan(36.9).and(vP.z.greaterThan(-10.0)).and(vP.z.lessThan(35.8)), () => {
      color.mulAssign(mix(floorAo, float(1.0), smoothstep(0.015, 0.69, abs(vP.y.sub(level.mul(4.0))))))
    })

    // Visitor contact shadow
    const visActive = u.visitor.w.greaterThan(0.5).or(u.visitor.w.lessThan(-0.5).and(u.mirrorPass.greaterThan(1.5)))
    If(floorMat.and(abs(vP.y.sub(u.visitor.y)).lessThan(0.18)).and(visActive), () => {
      const vd = vP.xz.sub(u.visitor.xz)
      const r2 = dot(vd, vd)
      color.mulAssign(float(1.0).sub(exp(r2.mul(-4.9)).mul(0.45)).sub(exp(r2.mul(-42.0)).mul(0.43)))
    })

    color.addAssign(base.mul(max(float(0.0), emit)))
    // Soft shoulder + HDR emitter overshoot for bloom
    color.assign(vec3(1.0).sub(exp(color.mul(-1.1))))
    color.assign(sqrt(max(color, vec3(0.0))))
    If(u.mirrorPass.lessThan(0.5), () => {
      color.addAssign(base.mul(max(float(0.0), emit.sub(1.0))).mul(0.3))
    })

    // Planar wet-floor / bathroom mirror reflection (only in main opaque pass — never binds reflect RT while rendering into it!)
    if (!cut) {
      const reflMask = u.mirrorOn
        .greaterThan(0.5)
        .and(u.mirrorPass.lessThan(0.5))
        .and(
          u.mirrorOn.lessThan(1.5).and(wet.greaterThan(0.1)).and(abs(vP.y.sub(u.mirrorY)).lessThan(0.05)).or(
            u.mirrorOn.greaterThan(1.5).and(k.lessThan(-3.5)),
          ),
        )
      If(reflMask, () => {
        const q = u.mirrorMatrix.mul(vec4(vP, 1.0))
        const wall = step(1.5, u.mirrorOn)
        const rt = q.xy
          .div(max(q.w, float(0.0001)))
          .mul(0.5)
          .add(0.5)
          .add(grad.mul(mix(float(0.079), float(0.006), wall)))
          .add(ripple.mul(0.045))
        const refl = texture(u.reflections, clamp(rt, 0.0, 1.0)).rgb
        const f = mix(
          pow(float(1.0).sub(max(view.y, float(0.0))), float(2.4)).mul(0.69).add(0.155).mul(min(float(1.0), wet)),
          float(0.84),
          wall,
        )
        color.assign(mix(color, refl.mul(vec3(0.88, 0.99, 1.0)), f))
      })
    }

    color.addAssign(vec3(0.058, 0.081, 0.094).mul(length(ripple)))
    const haze = float(1.0).sub(exp(dist.mul(smoothstep(-6.0, 11.0, vP.z).mul(0.009).add(0.013)).negate()))
    const mist = u.fogColor.add(vec3(0.18, 0.26, 0.32).mul(u.lightning))
    color.assign(mix(color, mist, haze))

    return vec4(color, float(1.0))
  })()

  return mat
}

/** Rain-streaked campus glass material (native TSL). */
export function createGlassMaterial(u) {
  const mat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false })
  mat.colorNode = Fn(() => {
    const d = normalize(cameraPosition.sub(positionWorld))
    const fres = pow(float(1.0).sub(abs(dot(d, normalize(normalWorld)))), float(3.0))
    const q = texture(u.tiles, uv().mul(vec2(1.0, 0.66))).depth(12.0).r
    const streak = smoothstep(0.877, 0.998, q)
    const c = vec3(0.105, 0.212, 0.226).add(vec3(0.23, 0.3, 0.35).mul(u.lightning)).add(streak.mul(0.38))
    return vec4(c, fres.mul(0.47).add(0.13).add(streak.mul(0.3)))
  })()
  return mat
}

/** Mountain night sky with dual drifting cloud decks and lightning (native TSL). */
export function createSkyMaterial(u) {
  const mat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false })
  mat.colorNode = Fn(() => {
    const d = normalize(positionLocal)
    const h = clamp(d.y.mul(1.65).add(0.015), 0.0, 1.0)
    const fog = vec3(0.127, 0.207, 0.235)
    let c = mix(fog, vec3(0.026, 0.052, 0.095), pow(h, float(0.65)))
    const moonDir = normalize(vec3(0.46, 0.66, 1.0))
    const moon = pow(max(float(0.0), dot(d, moonDir)), float(14.0))
    const st = d.xz.div(max(d.y, float(0.0)).add(0.155))
    const wind = vec2(-0.0011, 0.00037).mul(u.time)
    const a = texture(u.tiles, st.mul(0.224).add(wind)).depth(10.0).g
    const b = texture(u.tiles, st.mul(0.63).add(wind.mul(3.8))).depth(10.0).g
    const clouds = smoothstep(0.56, 0.958, a.mul(0.69).add(b.mul(0.31)))
    const contrast = smoothstep(0.02, 0.38, d.y).mul(clouds.sub(0.52))
    c = c.mul(contrast.mul(0.48).add(1.0))
    c = c.add(vec3(0.096, 0.123, 0.145).mul(moon).mul(contrast.mul(0.68).add(1.0)))
    c = c.add(vec3(0.38, 0.52, 0.59).mul(u.lightning).mul(contrast.mul(0.64).add(1.0)))
    return vec4(c, float(1.0))
  })()
  return mat
}

/** Bell's post-processing grade node for `web-fps-engine` RenderPipeline (native TSL). */
export function createPostGrade(p) {
  return (ctx) =>
    Fn(() => {
      const uv0 = ctx.uv
      const center = uv0.sub(0.5)
      const grain = hashGrain(screenCoordinate.xy.add(vec2(p.tick.mul(5.723), p.tick.mul(0.31))))
      const v = dot(center, center)
      const fearOn = step(0.02, p.fear)
      const shiftX = p.fear.mul(sin(uv0.y.mul(48.0).add(p.tick.mul(0.22))).mul(0.0018).add(grain.sub(0.5).mul(0.0009))).mul(fearOn)
      const uvT = vec2(clamp(uv0.x.add(shiftX), 0.0, 1.0), uv0.y)

      let c = ctx.color.sample(uvT).rgb
      const cr = ctx.color.sample(clamp(uvT.add(center.mul(vec2(0.019, 0.004)).mul(p.fear)), 0.0, 1.0)).r
      const cb = ctx.color.sample(clamp(uvT.sub(center.mul(vec2(0.021, 0.003)).mul(p.fear)), 0.0, 1.0)).b
      c = mix(c, vec3(cr, c.g, cb), fearOn)

      c = c.mul(mix(float(1.0), ctx.ao, ctx.aoStrength.mul(p.aoAmount)))
      c = c.add(ctx.bloom.rgb.mul(p.glowGain))
      c = min(c, vec3(1.6))
      c = c.sub(0.125).mul(1.1).add(0.118)
      const l = dot(c, vec3(0.3, 0.58, 0.12))
      c = mix(vec3(l), c, 0.89)
      c = c.mul(vec3(0.961, 1.01, 1.015))
      c = c.mul(p.brightness).mul(float(1.0).sub(smoothstep(0.055, 0.54, v).mul(p.fear.mul(0.44).add(0.52))))
      c = c.add(vec3(0.005, 0.009, 0.012))
      c = mix(c, c.mul(vec3(1.18, 0.65, 0.53)), p.fear.mul(0.68))
      c = c.add(grain.sub(0.5).mul(p.grainAmount).mul(min(float(0.8), l.mul(2.5)).add(0.44).add(p.fear)))
      c = clamp(max(c.mul(p.fade), vec3(0.0)).add(triangularDither(uv0, ctx.time)), 0.0, 1.0)
      return vec4(c, float(1.0))
    })()
}
