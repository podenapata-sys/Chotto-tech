import { useEffect, useRef, useState } from 'react'
import { ModelViewerElement } from '@google/model-viewer'
import * as THREE from 'three'
import { useI18n } from '../context/i18n'
import type { Colour } from '../lib/types'

// The element reads this global when it is created. Without it, the decoder comes from a Google server.
Object.assign(globalThis, { ModelViewerElement: { dracoDecoderLocation: '/draco/' } })

/** Opens in one tap, starts AR in the next. Phones only allow AR straight from a tap, after the model has loaded. */
export default function ArDialog({ src, poster, name, colour, scale, onClose }: { src: string; poster?: string; name: string; colour?: Colour; scale: number; onClose: () => void }) {
  const { t } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const viewer = useRef<ModelViewerElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'unsupported' | 'failed'>('loading')

  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    const el = new ModelViewerElement()
    el.src = src
    el.alt = name
    el.poster = poster ?? null
    el.ar = true
    el.arModes = 'webxr scene-viewer quick-look'
    el.cameraControls = true
    el.shadowIntensity = 1
    el.scale = `${scale} ${scale} ${scale}`
    el.style.cssText = 'width:100%;height:100%;--poster-color:transparent'
    // We use our own button, so hide the built-in one.
    const slot = document.createElement('span')
    slot.slot = 'ar-button'
    el.append(slot)
    el.addEventListener('load', () => {
      const mat = el.model?.materials.find((m) => m.name === colour?.materialName)
      if (mat && colour) {
        const c = new THREE.Color(colour.hex)
        mat.pbrMetallicRoughness.setBaseColorFactor([c.r, c.g, c.b, 1])
      }
      setState(el.canActivateAR ? 'ready' : 'unsupported')
    })
    el.addEventListener('error', () => setState('failed'))
    el.addEventListener('ar-status', (e) => { if ((e as CustomEvent<{ status: string }>).detail.status === 'failed') setState('failed') })
    viewer.current = el
    stage.current?.append(el)
    return () => el.remove()
  }, [src, poster, name, colour, scale])

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={name} className="m-auto w-[min(94vw,560px)] bg-bg p-4 text-ink backdrop:bg-black/60">
      <div ref={stage} className="viewer h-[56vh] overflow-hidden" />
      <p role="status" className="mt-3 min-h-6 text-mute">{state === 'loading' ? t('viewer.loading') : state === 'ready' ? '' : t(state === 'failed' ? 'ar.failed' : 'ar.unsupported')}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {state === 'ready' && <button type="button" className="btn flex-1" onClick={() => void viewer.current?.activateAR()}>{t('ar.start')}</button>}
        <button type="button" className="btn btn-dark flex-1" onClick={() => dialog.current?.close()}>{t('ar.close')}</button>
      </div>
    </dialog>
  )
}
