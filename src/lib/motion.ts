// Ported to TypeScript from github.com/Motionsites-AI/claude-skill
// (3d-website-builder/assets/stage.js) and auvane-hearing-aids. MIT License, Copyright (c) 2026 MotionSites.

export type Keys = [number, number][]

/** One smooth line through all keys: no stop at a key, never past a key's value. */
export function curve(list: Keys): (p: number) => number {
  const n = list.length
  const x = list.map((k) => k[0])
  const y = list.map((k) => k[1])
  const d: number[] = []
  const m = new Array<number>(n).fill(0)
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1]! - y[i]!) / (x[i + 1]! - x[i]!)
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1]! * d[i]! <= 0) continue
    const a = x[i]! - x[i - 1]!
    const b = x[i + 1]! - x[i]!
    m[i] = (3 * (a + b)) / ((2 * b + a) / d[i - 1]! + (b + 2 * a) / d[i]!)
  }
  return (p) => {
    if (p <= x[0]!) return y[0]!
    if (p >= x[n - 1]!) return y[n - 1]!
    let i = 0
    while (p > x[i + 1]!) i++
    const h = x[i + 1]! - x[i]!
    const t = (p - x[i]!) / h
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * y[i]! + (t3 - 2 * t2 + t) * h * m[i]! + (3 * t2 - 2 * t3) * y[i + 1]! + (t3 - t2) * h * m[i + 1]!
  }
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const step = (a: number, b: number, p: number) => { const t = clamp01((p - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const expoOut = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * clamp01(t)))
export const expoInOut = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : 1 - 2 ** (-20 * t + 10) / 2)
/** Frame-rate independent easing towards a target. */
export const follow = (value: number, target: number, dt: number, speed: number) => value + (target - value) * (1 - Math.exp(-dt * speed))
