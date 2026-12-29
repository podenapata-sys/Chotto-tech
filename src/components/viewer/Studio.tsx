import { Environment, Lightformer } from '@react-three/drei'

/** Auvane's light setup (large warm box above left, tall right, thin strip behind) in a neutral grey room. Nothing is downloaded. */
export function Studio() {
  return (
    <>
      <directionalLight position={[-4, 6, 7]} color="#fff0e4" intensity={1.4} />
      <directionalLight position={[8, 2, -3]} color="#ffffff" intensity={1.1} />
      <Environment resolution={128} frames={1} environmentIntensity={0.75}>
        <color attach="background" args={['#3a424b']} />
        <Lightformer intensity={7.5} color="#fff4e8" position={[-4, 5, 4]} scale={[6, 4, 1]} />
        <Lightformer intensity={5} position={[6, 1, 2]} scale={[2, 7, 1]} />
        <Lightformer intensity={3.2} color="#eef3f8" position={[-6, 0, 0]} scale={[1, 6, 1]} />
        <Lightformer intensity={1.5} color="#c9d2da" position={[0, -5, 2]} scale={[6, 3, 1]} />
        <Lightformer intensity={5.5} position={[0, 4, -6]} scale={[8, 1.2, 1]} />
      </Environment>
    </>
  )
}
