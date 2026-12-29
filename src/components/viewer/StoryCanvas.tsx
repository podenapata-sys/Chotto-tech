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

/** Water ripples and passing light, drawn behind everything. Colours are screen colours, so they match the page. */
const backdrop = {
  vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `
    varying vec2 v; uniform float t, p, aspect, cy, spread;
    float n(vec2 q){ return sin(q.x*1.7+sin(q.y*2.1+t*.13))*sin(q.y*1.3-t*.11); }
    void main(){
      vec2 q = vec2(v.x*aspect, v.y - cy)*.5; float r = length(q) + n(q*3.)*.035;
      vec3 c = mix(vec3(.047,.208,.322), vec3(.027,.137,.22), smoothstep(.0,.95,length(q*vec2(.8,1.))));
      float w = pow(.5+.5*sin(25.*r-.7*t), 3.) * smoothstep(.13,.34,r) * (1.-smoothstep(.62,1.22,r));
      w *= (.45+.55*abs(q.x)/(length(q)+.001)) * (1.-smoothstep(.08,.2,p)*.72) * smoothstep(r-.25, r, spread*1.4);
      c += w*vec3(.03,.105,.15);
      for (int i=0;i<4;i++){ float f=float(i), k=fract(t/9.+f*.27); float y=q.y-(.32-f*.2)-.16*sin(q.x*1.3+f*1.9);
        float head=mix(-1.6,1.6,k); float tail=smoothstep(head-.9,head,q.x)*(1.-smoothstep(head,head+.02,q.x));
        for (int j=0;j<3;j++) c += tail*exp(-abs(y+float(j)*.012)*900.)*vec3(.5,.27,.16)*.5; }
      gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)*.012, 1.);
    }`,
}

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
  const refs = { chest: useRef<THREE.Group>(null), ext: useRef<THREE.Group>(null), extIn: useRef<THREE.Group>(null), lamp: useRef<THREE.Group>(null), shackle: useRef<THREE.Group>(null), glow: useRef<THREE.Sprite>(null), lean: useRef<THREE.Group>(null) }
  const node = useMemo(() => {
    const get = (m: THREE.Object3D, n: string) => m.getObjectByName(n) ?? new THREE.Object3D()
    return { Lid: get(chest.model, 'Lid'), Body: get(ext.model, 'Body'), Head: get(ext.model, 'Head'), Core: get(ext.model, 'Core') }
  }, [chest, ext])
  const uniforms = useMemo(() => ({ t: { value: 0 }, p: { value: 0 }, aspect: { value: 1 }, cy: { value: 0 }, spread: { value: 0 } }), [])
  const glowMap = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,214,170,1)'); grad.addColorStop(0.25, 'rgba(255,140,80,.55)'); grad.addColorStop(1, 'rgba(255,90,31,0)')
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(c)
  }, [])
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
    const { chest: gChest, ext: gExt, extIn, lamp: gLamp, shackle: gShackle, glow, lean } = refs
    if (!el || !gChest.current || !gExt.current || !extIn.current || !gLamp.current || !gShackle.current || !glow.current || !lean.current) return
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
    glow.current.position.set(0, 0.43, 0)
    glow.current.scale.setScalar(0.5)
    glow.current.material.opacity = open * (0.8 + 0.1 * Math.sin(t * 2))

    uniforms.t.value = t
    uniforms.p.value = p
    uniforms.aspect.value = size.width / size.height
    uniforms.cy.value = set === STORY.tall ? 0.25 : 0
    uniforms.spread.value = still ? 2 : clamp01((s.since - 0.6) / 1.6) * 1.2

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
      <mesh renderOrder={-10} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial args={[{ ...backdrop, uniforms }]} depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <Studio />
      <group ref={refs.lean}>
        <group ref={refs.chest}><primitive object={chest.model} /></group>
        <group ref={refs.ext}>
          <group ref={refs.extIn}>
            <primitive object={ext.model} />
            <sprite ref={refs.glow}><spriteMaterial map={glowMap} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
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
    <Canvas dpr={[1, 1.5]} frameloop={props.active ? 'demand' : 'never'} camera={{ fov: 26, near: 1, far: 60 }} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.1 }}>
      <Suspense fallback={null}><Scene {...props} /></Suspense>
    </Canvas>
  )
}
