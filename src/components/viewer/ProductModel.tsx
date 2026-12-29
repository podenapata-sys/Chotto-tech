import { useMemo, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Colour } from '../../lib/types'

const FIT = 2.6 // every model is scaled so its longest side fills the viewer the same way

/** Children (labels) use the model's own coordinates. */
export function ProductModel({ url, colour, scale, children }: { url: string; colour?: Colour; scale: number; children?: ReactNode }) {
  const { scene } = useGLTF(url, '/draco/')
  const { fit, centre } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    return { fit: FIT / (Math.max(size.x, size.y, size.z) || 1), centre: box.getCenter(new THREE.Vector3()).negate() }
  }, [scene])
  const object = useMemo(() => {
    const copy = scene.clone(true)
    const recolour = (m: THREE.Material) => {
      if (!colour?.materialName || m.name !== colour.materialName || !(m instanceof THREE.MeshStandardMaterial)) return m
      const c = m.clone()
      c.color.set(colour.hex)
      return c
    }
    copy.traverse((o) => { if (o instanceof THREE.Mesh) o.material = Array.isArray(o.material) ? o.material.map(recolour) : recolour(o.material) })
    return copy
  }, [scene, colour])
  return (
    <group scale={fit * scale}>
      <group position={centre}>
        <primitive object={object} dispose={null} />
        {children}
      </group>
    </group>
  )
}
