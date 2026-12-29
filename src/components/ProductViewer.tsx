import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useI18n } from '../context/i18n'
import { useIdle, useInView, useReducedMotion, useTouchScreen, webglSupport } from '../lib/hooks'
import type { Colour, Product, Size } from '../lib/types'
import { ErrorBoundary } from './ErrorBoundary'
import type { ViewerApi } from './viewer/ViewerCanvas'

const ViewerCanvas = lazy(() => import('./viewer/ViewerCanvas'))
const ArDialog = lazy(() => import('./ArDialog'))

export function ProductViewer({ product, colour, size }: { product: Product & { model: string }; colour?: Colour; size?: Size }) {
  const { t, lang } = useI18n()
  const name = product[`name_${lang}`]
  const box = useRef<HTMLDivElement>(null)
  const api = useRef<ViewerApi>(null)
  const inView = useInView(box)
  const idle = useIdle()
  const reduced = useReducedMotion()
  const touch = useTouchScreen()
  const [status, setStatus] = useState<'poster' | 'ask' | 'loading' | 'ready' | 'failed'>('poster')
  const [rotate, setRotate] = useState(false)
  const [labels, setLabels] = useState(true)
  const [ar, setAr] = useState(false)
  const scale = size?.scale ?? 1

  useEffect(() => {
    if (idle && inView) setStatus((s) => (s === 'poster' ? ({ none: 'failed', slow: 'ask', fast: 'loading' } as const)[webglSupport()] : s))
  }, [idle, inView])
  const onReady = useCallback(() => setStatus('ready'), [])
  const onError = useCallback(() => setStatus('failed'), [])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const keys: Record<string, () => void> = {
      ArrowLeft: () => api.current?.turn(-0.2, 0), ArrowRight: () => api.current?.turn(0.2, 0),
      ArrowUp: () => api.current?.turn(0, -0.15), ArrowDown: () => api.current?.turn(0, 0.15),
      '+': () => api.current?.zoom(0.85), '=': () => api.current?.zoom(0.85), '-': () => api.current?.zoom(1.18),
    }
    const act = keys[e.key]
    if (act) { e.preventDefault(); act() }
  }
  const live = status === 'loading' || status === 'ready'
  return (
    <div>
      <div ref={box} className="viewer relative h-[430px] overflow-hidden min-[901px]:h-[min(74vh,640px)]" data-status={status}>
        <img src={product.images[0]} alt={live ? '' : name} width={900} height={900} fetchPriority="high" className={`absolute inset-0 size-full object-contain p-8 transition-opacity duration-300 ${status === 'ready' ? 'opacity-0' : ''}`} />
        {live && (
          <div role="application" aria-label={t('viewer.label', { name })} tabIndex={0} onKeyDown={onKeyDown} className={`absolute inset-0 -outline-offset-4 ${status === 'ready' ? '' : 'opacity-0'}`}>
            <ErrorBoundary onError={onError}>
              <Suspense fallback={null}>
                <ViewerCanvas product={product} colour={colour} scale={scale} autoRotate={rotate} showHotspots={labels} still={reduced || webglSupport() === 'slow'} active={inView} lang={lang} onReady={onReady} api={api} />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
        {status === 'ask' && <button type="button" className="btn btn-light absolute bottom-5 left-5" onClick={() => setStatus('loading')}>{t('viewer.open')}</button>}
        <p role="status" className="pointer-events-none absolute top-4 left-5 text-sm text-[#cfdde6]">{t(status === 'ready' ? 'viewer.hint' : status === 'failed' ? 'viewer.failed' : status === 'ask' ? 'viewer.slow' : 'viewer.loading')}</p>
      </div>
      {status === 'ready' && (
        <div className="viewer-bar">
          <button type="button" aria-pressed={rotate} onClick={() => setRotate(!rotate)}>{t('viewer.rotate')}</button>
          <button type="button" aria-pressed={labels} onClick={() => setLabels(!labels)}>{t('viewer.features')}</button>
          <button type="button" onClick={() => api.current?.reset()}>{t('viewer.reset')}</button>
          <button type="button" className="ms-auto text-xl" aria-label={t('viewer.out')} onClick={() => api.current?.zoom(1.18)}>−</button>
          <button type="button" className="text-xl" aria-label={t('viewer.in')} onClick={() => api.current?.zoom(0.85)}>+</button>
        </div>
      )}
      {touch && <button type="button" className="btn btn-dark mt-3 w-full" onClick={() => setAr(true)}>{t('ar.open')}</button>}
      {ar && (
        <ErrorBoundary onError={() => setAr(false)}>
          <Suspense fallback={null}><ArDialog src={product.model} poster={product.images[0]} name={name} colour={colour} scale={scale} onClose={() => setAr(false)} /></Suspense>
        </ErrorBoundary>
      )}
    </div>
  )
}
