import { Suspense, useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clamp01, expoInOut, expoOut, follow, mix } from '../../lib/motion'
import { Studio } from './Studio'
import { AWAY, CHEST, LID_OPEN, OPEN, RISE, SPIN, STORY, TILT } from './storyMotion'

const url = (n: string) => `/models/${n}.glb`
const EXT_H = 0.55 // height of the extinguisher model in metres
const DISTANCE = 5 / Math.tan((13 * Math.PI) / 180) // 26° lens, 10 units fill the screen height

/** Points on the extinguisher that the HTML labels follow: [node, x, y, z] in model metres. */
export const ANCHORS = {
  gauge: ['Head', 0.006, 0.475, 0.034], pin: ['Head', -0.004, 0.501, 0.05], handle: ['Head', -0.1, 0.553, 0.012],
  valve: ['Head', -0.02, 0.47, 0.01], tube: ['Core', 0, 0.2, 0.006], cylinder: ['Body', 0.02, 0.3, 0.08],
} as const
export type Anchor = keyof typeof ANCHORS
export interface StoryFrame { p: number; dt: number; since: number; point: (a: Anchor) => { x: number; y: number } }
interface Props { section: RefObject<HTMLElement | null>; active: boolean; still: boolean; onReady: () => void; onFrame: (f: StoryFrame) => void }

function useModel(name: string) {
  const { scene } = useGLTF(url(name), '/draco/')
  return useMemo(() => {
    const model = scene.clone(true)
    const box = new THREE.Box3().setFromObject(model)
    return { model, size: box.getSize(new THREE.Vector3()), centre: box.getCenter(new THREE.Vector3()) }
  }, [scene])
}

function Scene({ section, active, still, onReady, onFrame }: Props) {
  const { camera, size, invalidate } = useThree()
  const chest = useModel('story-chest')
  const ext = useModel('dry-powder-extinguisher-6kg')
  const lamp = useModel('led-deck-floodlight')
  const shackle = useModel('bow-shackle-screw-pin')
  const refs = { chest: useRef<THREE.Group>(null), ext: useRef<THREE.Group>(null), extIn: useRef<THREE.Group>(null), lamp: useRef<THREE.Group>(null), shackle: useRef<THREE.Group>(null), lean: useRef<THREE.Group>(null) }
  const node = useMemo(() => {
    const get = (m: THREE.Object3D, n: string) => m.getObjectByName(n) ?? new THREE.Object3D()
    return { Lid: get(chest.model, 'Lid'), Body: get(ext.model, 'Body'), Head: get(ext.model, 'Head'), Core: get(ext.model, 'Core') }
  }, [chest, ext])
  const state = useRef({ p: -1, time: 0, since: 0, px: 0, py: 0 })
  const pointer = useRef({ x: 0, y: 0 })
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), tilt: new THREE.Euler(TILT, 0, 0), out: new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT)) }), [])

  useEffect(() => { camera.position.set(0, 0, DISTANCE); camera.lookAt(0, 0, 0) }, [camera])
  useEffect(() => {
    const redraw = () => invalidate()
    const move = (e: PointerEvent) => { if (e.pointerType !== 'touch') pointer.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 } }
    addEventListener('scroll', redraw, { passive: true })
    addEventListener('pointermove', move, { passive: true })
    return () => { removeEventListener('scroll', redraw); removeEventListener('pointermove', move) }
  }, [invalidate])
  useEffect(() => { if (active) invalidate() }, [active, invalidate, size])
  useEffect(() => { const id = requestAnimationFrame(() => onReady()); return () => cancelAnimationFrame(id) }, [onReady])

  useFrame((_, delta) => {
    const s = state.current
    const el = section.current
    const { chest: gChest, ext: gExt, extIn, lamp: gLamp, shackle: gShackle, lean } = refs
    if (!el || !gChest.current || !gExt.current || !extIn.current || !gLamp.current || !gShackle.current || !lean.current) return
    const dt = Math.min(delta, 0.05)
    s.time += dt
    s.since = still ? 99 : s.since + dt
    const box = el.getBoundingClientRect()
    const target = clamp01((64 - box.top) / Math.max(1, box.height - size.height))
    s.p = s.p < 0 || still ? target : follow(s.p, target, dt, 7)
    const p = s.p
    const set = size.width < size.height * 0.95 ? STORY.tall : STORY.wide
    const t = still ? 0 : s.time

    s.px = follow(s.px, still ? 0 : pointer.current.x, dt, 4)
    s.py = follow(s.py, still ? 0 : pointer.current.y, dt, 4)
    lean.current.rotation.set(s.py * 0.035, s.px * 0.05, 0)

    // Chest: rises, opens, backs away along its own opening direction, then drops.
    const rise = expoOut((s.since - 0.15) / 1.25)
    const lid = expoInOut((s.since - 0.75) / 1.15)
    const float = Math.sin(t * 0.9) * 0.035
    gChest.current.visible = p < 0.235
    gChest.current.scale.setScalar(set.chest.scale)
    gChest.current.rotation.set(TILT, 0, CHEST.roll(p))
    gChest.current.position.set(set.chest.x, set.chest.y + mix(-9, 0, rise) + CHEST.y(p) + float, 0).addScaledVector(tmp.out, -CHEST.back(p))
    node.Lid.position.set(0, 2.3, 0.1)
    node.Lid.rotation.x = LID_OPEN * lid

    // Every item starts in its place in the chest, lifts straight out, then blends into free flight.
    const place = (g: THREE.Group, slotX: number, slotSize: number, fx: number, fy: number, fz: number, freeSize: number, unit: number, spin: number, roll: number, late: number) => {
      const away = AWAY(p, late)
      tmp.a.set(slotX * set.chest.scale, -0.05, 0.05).applyEuler(tmp.tilt)
      tmp.a.x += set.chest.x
      tmp.a.y += set.chest.y + mix(-9, 0, rise) + float
      tmp.a.addScaledVector(tmp.out, RISE(p) * 1.9)
      g.position.copy(tmp.a).lerp(tmp.b.set(fx, fy, fz), away)
      g.rotation.set(mix(TILT, 0, away), spin * away, roll * away)
      g.scale.setScalar(mix(slotSize, freeSize, away) / unit)
    }
    const a = SPIN(p)
    const { hero, side, slot } = set
    const bob = Math.sin(t * 1.1) * 0.05 * AWAY(p, 0)
    place(gExt.current, 0, slot.ext * set.chest.scale, hero.x(p), hero.y(p) + bob, 0, hero.s(p), EXT_H, a, hero.roll(p), 0)
    const r = side.r(p)
    const shape = (m: { size: THREE.Vector3 }) => Math.max(m.size.x, m.size.y)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * Math.min(r, 3) * 0.8
    place(gLamp.current, -slot.side, slot.lamp * set.chest.scale, hero.x(p) - x, side.y(p) + side.drop(p) - bob, -z, side.s(p), shape(lamp), a + 0.35, 0, 0.008)
    place(gShackle.current, slot.side, slot.shackle * set.chest.scale, hero.x(p) + x, side.y(p) - side.drop(p) - bob, z, side.s(p) * 0.95, shape(shackle), a - 0.4, 0, 0.014)

    // The extinguisher opens along its own axis: head and siphon tube slide out of the cylinder.
    const open = OPEN(p)
    const breathe = open * Math.sin(t * 1.1) * 0.004
    node.Head.position.y = open * 0.42 + breathe
    node.Core.position.y = open * 0.375 + breathe * 0.6
    const centre = mix(EXT_H / 2, 0.468, hero.head(p)) + open * 0.21
    extIn.current.position.set(-0.012, -centre, 0)


    lean.current.updateMatrixWorld(true)
    onFrame({
      p, dt, since: s.since,
      point: (name) => {
        const [part, px, py, pz] = ANCHORS[name]
        node[part].localToWorld(tmp.b.set(px, py, pz)).project(camera)
        return { x: ((tmp.b.x + 1) / 2) * size.width, y: ((1 - tmp.b.y) / 2) * size.height }
      },
    })
    if (!still) invalidate()
  })

  return (
    <>
      <Studio />
      <group ref={refs.lean}>
        <group ref={refs.chest}><primitive object={chest.model} /></group>
        <group ref={refs.ext}>
          <group ref={refs.extIn}>
            <primitive object={ext.model} />
          </group>
        </group>
        <group ref={refs.lamp}><group position={[-lamp.centre.x, -lamp.centre.y, -lamp.centre.z]}><primitive object={lamp.model} /></group></group>
        <group ref={refs.shackle}><group position={[-shackle.centre.x, -shackle.centre.y, -shackle.centre.z]}><primitive object={shackle.model} /></group></group>
      </group>
    </>
  )
}

export default function StoryCanvas(props: Props) {
  return (
    <Canvas dpr={[1, 1.5]} frameloop={props.active ? 'demand' : 'never'} camera={{ fov: 26, near: 1, far: 60 }} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.1 }}>
      <Suspense fallback={null}><Scene {...props} /></Suspense>
    </Canvas>
  )
}
