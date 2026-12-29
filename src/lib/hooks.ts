import { useEffect, useState, type RefObject } from 'react'

export function useInView(ref: RefObject<Element | null>, margin = '0px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref, margin])
  return inView
}

function useMedia(query: string) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const m = matchMedia(query)
    const update = () => setOn(m.matches)
    update()
    m.addEventListener('change', update)
    return () => m.removeEventListener('change', update)
  }, [query])
  return on
}
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
export const useTouchScreen = () => useMedia('(pointer: coarse)')

/** True once the page has loaded and the browser is idle, so 3D never delays the first view. */
export function useIdle() {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let cancel = () => {}
    const go = () => {
      if ('requestIdleCallback' in window) {
        const id = requestIdleCallback(() => setIdle(true), { timeout: 2500 })
        cancel = () => cancelIdleCallback(id)
      } else {
        const id = setTimeout(() => setIdle(true), 400)
        cancel = () => clearTimeout(id)
      }
    }
    if (document.readyState === 'complete') go()
    else window.addEventListener('load', go, { once: true })
    return () => { window.removeEventListener('load', go); cancel() }
  }, [])
  return idle
}

let support: 'none' | 'slow' | 'fast' | undefined
/** 'slow' = the browser draws 3D without a graphics chip, so constant motion would freeze the page. */
export function webglSupport() {
  if (support) return support
  const works = (attrs?: WebGLContextAttributes) => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2', attrs)
      if (!gl) return false
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      return !attrs || !/swiftshader|llvmpipe|software|basic render/i.test(name)
    } catch { return false }
  }
  support = works({ failIfMajorPerformanceCaveat: true }) ? 'fast' : works() ? 'slow' : 'none'
  return support
}
