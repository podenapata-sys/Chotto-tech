import { useCallback, useRef, type RefObject } from 'react'
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Hotspot } from '../../lib/types'
import type { Lang } from '../../context/i18n'

const pos = new THREE.Vector3()
const normal = new THREE.Vector3()
const toCamera = new THREE.Vector3()

type Portal = RefObject<HTMLDivElement>

function Spot({ spot, label, portal, visible }: { spot: Hotspot; label: string; portal: Portal; visible: boolean }) {
  const anchor = useRef<THREE.Group>(null)
  const el = useRef<HTMLDivElement>(null)
  const invalidate = useThree((s) => s.invalidate)
  // The label is added after the first draw, so ask for one more to put it in place.
  const attach = useCallback((node: HTMLDivElement | null) => { el.current = node; if (node) invalidate() }, [invalidate])
  useFrame(({ camera, size }) => {
    if (!anchor.current || !el.current) return
    anchor.current.getWorldPosition(pos)
    normal.set(...spot.normal).transformDirection(anchor.current.matrixWorld)
    toCamera.copy(camera.position).sub(pos).normalize()
    el.current.classList.toggle('on', visible && normal.dot(toCamera) > 0.05)
    pos.project(camera)
    // Near the right edge the label moves to the left side of its point.
    const x = ((pos.x + 1) / 2) * size.width
    const needs = 62 + (el.current.lastElementChild as HTMLElement).offsetWidth
    el.current.classList.toggle('flip', x + needs > size.width && x > size.width - x)
  })
  return (
    <group ref={anchor} position={spot.position}>
      <Html portal={portal} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={attach} className="hotspot"><svg aria-hidden="true" width="50" height="34" viewBox="0 0 50 34"><path pathLength={1} d="M46 4H30L4 30" /><circle cx="4" cy="30" r="3.5" /></svg><span>{label}</span></div>
      </Html>
    </group>
  )
}

/** `portal` must be a fixed element. Without it, drei mounts each label twice and throws when it is removed. */
export function Hotspots({ spots, lang, portal, visible }: { spots: Hotspot[]; lang: Lang; portal: Portal; visible: boolean }) {
  return spots.map((s) => <Spot key={s.label_en} spot={s} label={s[`label_${lang}`]} portal={portal} visible={visible} />)
}
