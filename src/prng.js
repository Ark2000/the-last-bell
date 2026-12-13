// Deterministic helpers shared by the main bundle and the bake worker (no DOM, no three).
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export const mix=(a,b,f)=>a+(b-a)*f
export const ease=t=>t*t*(3-2*t)
export function random(seed=1949){
  let s=seed|0
  const f=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
  f.range=(lo,hi)=>lo+(hi-lo)*f()
  f.int=(lo,hi)=>Math.floor(f.range(lo,hi+1))
  f.pick=a=>a[Math.floor(f()*a.length)]
  return f
}
