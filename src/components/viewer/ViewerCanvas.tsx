import { Suspense, useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Lang } from '../../context/i18n'
import { expoOut } from '../../lib/motion'
import type { Colour, Product } from '../../lib/types'
import { Hotspots } from './Hotspots'
import { ProductModel } from './ProductModel'
import { Studio } from './Studio'

export interface ViewerApi { reset: () => void; turn: (x: number, y: number) => void; zoom: (factor: number) => void }
export interface ViewerCanvasProps {
  product: Product & { model: string }
  colour?: Colour
  scale: number
  autoRotate: boolean
  showHotspots: boolean
  still: boolean
  active: boolean
  lang: Lang
  onReady: () => void
  api: Ref<ViewerApi>
}
const MIN = 4.4
const MAX = 11
const START = new THREE.Vector3(-2.6, 1.7, 6.6)

function Scene({ product, colour, scale, autoRotate, showHotspots, still, active, lang, onReady, api, portal }: ViewerCanvasProps & { portal: RefObject<HTMLDivElement> }) {
  const moved = useRef(false)
  const { invalidate, camera } = useThree()
  const portrait = useThree((s) => s.size.width < s.size.height)
  const home = () => {
    camera.position.copy(START).multiplyScalar(portrait ? 1.16 : 1)
    camera.lookAt(0, 0, 0)
    invalidate()
  }
  useEffect(() => { if (!moved.current) home() }, [portrait])
  // frameloop="demand": draw again whenever something the visitor can see has changed.
  useEffect(() => { if (active) invalidate() }, [active, autoRotate, showHotspots, colour, scale, lang, invalidate])
  // The first steps of auto-rotate are too small for the controls to ask for the next frame themselves.
  useFrame(() => { if (autoRotate) invalidate() })
  useImperativeHandle(api, () => ({
    reset: () => { moved.current = false; home() },
    turn: (x, y) => {
      moved.current = true
      const s = new THREE.Spherical().setFromVector3(camera.position)
      s.theta += x
      s.phi = Math.min(Math.PI - 0.1, Math.max(0.1, s.phi + y))
      camera.position.setFromSpherical(s)
      invalidate()
    },
    zoom: (f) => {
      moved.current = true
      camera.position.setLength(Math.min(MAX, Math.max(MIN, camera.position.length() * f)))
      invalidate()
    },
  }))
  return (
    <>
      <Studio />
      {/* The wheel keeps scrolling the page. Zoom is a pinch or the buttons. */}
      <OrbitControls enablePan={false} enableZoom minDistance={MIN} maxDistance={MAX} autoRotate={autoRotate} autoRotateSpeed={1.4} onStart={() => { moved.current = true }} />
      <Suspense fallback={null}>
        <Entrance still={still} onReady={onReady}>
          <ProductModel url={product.model} colour={colour} scale={scale}>
            <Hotspots spots={product.hotspots} lang={lang} portal={portal} visible={showHotspots} />
          </ProductModel>
        </Entrance>
        <ContactShadows key={product.slug} position-y={-1.42} scale={7} blur={2.6} opacity={0.5} far={3.2} resolution={256} frames={1} />
      </Suspense>
    </>
  )
}

/** The product rises from below while turning into place, then stands still. */
function Entrance({ still, onReady, children }: { still: boolean; onReady: () => void; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null)
  const time = useRef(still ? 9 : 0)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => { invalidate(); const id = setTimeout(onReady, 60); return () => clearTimeout(id) }, [invalidate, onReady])
  useFrame((_, delta) => {
    if (!group.current || time.current > 1.6) return
    time.current += Math.min(delta, 0.05)
    const k = expoOut(time.current / 1.5)
    group.current.position.y = -2.2 * (1 - k)
    group.current.rotation.y = -2.4 * (1 - k)
    invalidate()
  })
  return <group ref={group}>{children}</group>
}

export default function ViewerCanvas(props: ViewerCanvasProps) {
  const labels = useRef<HTMLDivElement>(null!)
  return (
    <>
      <Canvas dpr={[1, 2]} frameloop={props.active ? 'demand' : 'never'} camera={{ fov: 26, near: 0.1, far: 50, position: START }} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.1 }}>
        <Scene {...props} portal={labels} />
      </Canvas>
      <div ref={labels} className="pointer-events-none absolute inset-0" />
    </>
  )
}
