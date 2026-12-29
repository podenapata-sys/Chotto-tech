import { curve, step } from '../../lib/motion'

// The page story as curves over the scroll position (0 = top, 1 = end), after Auvane by MotionSites (MIT).
// World units: the screen is 10 high. `s` is the height of the object in those units.
const TAU = Math.PI * 2
export const TILT = -0.54
export const LID_OPEN = -2.15
export const CHEST = { back: curve([[0, 0], [0.12, 2.9]]), y: curve([[0.06, 0], [0.12, -1.6], [0.23, -14]]), roll: curve([[0.1, 0], [0.22, 0.35]]) }
export const SPIN = curve([[0.095, 0], [0.3, TAU], [0.56, TAU + 0.12], [0.82, TAU + 0.45], [1, TAU]])
export const OPEN = curve([[0.66, 0], [0.79, 1], [0.86, 1], [0.94, 0]])
export const RISE = (p: number) => step(0, 0.125, p)
export const AWAY = (p: number, late: number) => step(0.085 + late, 0.235 + late, p)

const wide = {
  chest: { scale: 0.74, x: 1.1, y: -0.75 },
  slot: { ext: 3.5, lamp: 1.5, shackle: 1.75, side: 1.95 },
  hero: {
    x: curve([[0.1, 1], [0.3, 0.45], [0.56, 1.5], [0.82, 0.9], [1, 0]]),
    y: curve([[0.1, 0.3], [0.3, 0.45], [0.56, 0.5], [0.82, 0.35], [1, 0.45]]),
    s: curve([[0.1, 3.2], [0.3, 5.2], [0.56, 11.5], [0.82, 4.9], [0.95, 3.9], [1, 3.5]]),
    roll: curve([[0.08, -0.12], [0.19, 0.1], [0.3, 0], [0.56, -0.16], [0.82, 0.95], [0.98, 0]]),
    head: curve([[0.32, 0], [0.56, 1], [0.8, 0]]),
  },
  side: {
    r: curve([[0.08, 1.8], [0.2, 3.2], [0.3, 2.95], [0.46, 14], [0.88, 13], [1, 2.1]]),
    y: curve([[0.1, 0.2], [0.3, 0.45], [0.9, 0.45], [1, 0.45]]),
    drop: curve([[0.1, 0], [0.3, 0.25], [1, 0]]),
    s: curve([[0.1, 1.5], [0.3, 2.5], [0.9, 2], [1, 1.45]]),
  },
}
/** Phones have their own framing: the subject stays whole and large, above the text. */
const tall: typeof wide = {
  chest: { scale: 0.62, x: 0, y: 0.55 },
  slot: { ext: 3, lamp: 1.3, shackle: 1.5, side: 1.65 },
  hero: {
    x: curve([[0.1, 0], [0.56, 0.05], [0.82, -0.1], [1, 0]]),
    y: curve([[0.1, 1.5], [0.3, 1.6], [0.56, 1.7], [0.82, 1.5], [1, 1.7]]),
    s: curve([[0.1, 2.7], [0.3, 3.3], [0.56, 7.2], [0.82, 3.5], [0.95, 2.8], [1, 2.5]]),
    roll: curve([[0.08, -0.12], [0.19, 0.1], [0.3, 0], [0.56, -0.1], [0.82, 0.3], [0.98, 0]]),
    head: wide.hero.head,
  },
  side: {
    r: curve([[0.08, 1.1], [0.2, 1.5], [0.3, 1.35], [0.46, 7], [0.88, 7], [1, 1.25]]),
    y: curve([[0.1, 1.4], [0.3, 1.6], [0.9, 1.6], [1, 1.7]]),
    drop: curve([[0.1, 0], [0.3, 1.75], [0.46, 1.75], [0.9, 0], [1, 0]]),
    s: curve([[0.1, 1.2], [0.3, 1.5], [0.9, 1.2], [1, 0.95]]),
  },
}
export const STORY = { wide, tall }
