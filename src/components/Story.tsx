import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { useI18n, type Key } from '../context/i18n'
import { useIdle, useInView, useReducedMotion, webglSupport } from '../lib/hooks'
import { clamp01 } from '../lib/motion'
import { whatsappUrl } from '../lib/order'
import { ErrorBoundary } from './ErrorBoundary'
import type { Anchor, StoryFrame } from './viewer/StoryCanvas'

const StoryCanvas = lazy(() => import('./viewer/StoryCanvas'))

const TEXTS: { h: Key; c: Key; from: number; to: number }[] = [
  { h: 'story.h1', c: 'story.c1', from: -1, to: 0.06 },
  { h: 'story.h2', c: 'story.c2', from: 0.22, to: 0.4 },
  { h: 'story.h3', c: 'story.c3', from: 0.47, to: 0.66 },
  { h: 'story.h4', c: 'story.c4', from: 0.72, to: 0.91 },
]
/** wide/tall: text position from the stage centre, in thousandths of the stage height (tall: of its width). */
const LABELS: { id: Anchor; from: number; to: number; side: 'left' | 'right'; wide: [number, number]; tall: [number, number] }[] = [
  { id: 'handle', from: 0.52, to: 0.6, side: 'right', wide: [-300, -330], tall: [-440, -760] },
  { id: 'pin', from: 0.527, to: 0.6, side: 'left', wide: [400, -300], tall: [130, -700] },
  { id: 'gauge', from: 0.534, to: 0.6, side: 'left', wide: [420, -90], tall: [150, -150] },
  { id: 'valve', from: 0.79, to: 0.86, side: 'left', wide: [-40, -345], tall: [90, -900] },
  { id: 'tube', from: 0.797, to: 0.86, side: 'left', wide: [260, -170], tall: [130, -520] },
  { id: 'cylinder', from: 0.804, to: 0.86, side: 'left', wide: [390, -30], tall: [170, -80] },
]

export function Story() {
  const { t } = useI18n()
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const arc = useRef<SVGCircleElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const hint = useRef<HTMLParagraphElement>(null)
  const texts = useRef<(HTMLDivElement | null)[]>([])
  const labels = useRef<Partial<Record<Anchor, HTMLDivElement | null>>>({})
  const reveal = useRef<number[]>(TEXTS.map((_, i) => (i ? 0 : 1)))
  const inView = useInView(section)
  const idle = useIdle()
  const still = useReducedMotion()
  const [mode, setMode] = useState<'still' | 'loading' | 'live'>('still')

  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    // The live story makes the section taller, so only switch while the visitor is still at the top.
    if (mode === 'still' && idle && inView && !saveData && scrollY < innerHeight / 3 && webglSupport() === 'fast') setMode('loading')
  }, [idle, inView, mode])
  const onReady = useCallback(() => setMode('live'), [])
  const onError = useCallback(() => setMode('still'), [])

  const onFrame = useCallback(({ p, dt, point }: StoryFrame) => {
    TEXTS.forEach((x, i) => {
      const el = texts.current[i]
      if (!el) return
      const on = p >= x.from && p <= x.to
      const k = (reveal.current[i] = clamp01(reveal.current[i]! + (on ? 1.05 : -2.6) * (dt || 1)))
      const e = 1 - (1 - k) ** 2.2
      // A soft diagonal wipe on the way in, a plain fade on the way out.
      const mask = on && k < 1 ? `linear-gradient(97deg, #000 ${140 * e - 40}%, transparent ${140 * e}%)` : 'none'
      el.style.maskImage = mask
      el.style.setProperty('-webkit-mask-image', mask)
      el.style.opacity = on ? '1' : String(k)
      el.style.visibility = k > 0 ? 'visible' : 'hidden'
    })
    const w = stage.current?.clientWidth ?? 1
    const h = stage.current?.clientHeight ?? 1
    const tall = w < h * 0.95
    for (const l of LABELS) {
      const el = labels.current[l.id]
      if (!el) continue
      const on = p >= l.from && p <= l.to
      el.classList.toggle('on', on)
      if (p < l.from - 0.06 || p > l.to + 0.06) continue
      const unit = tall ? w / 1000 : h / 1000
      const [ox, oy] = tall ? l.tall : l.wide
      const text = el.lastElementChild as HTMLElement
      const tx = Math.min(w - 16 - (l.side === 'left' ? text.offsetWidth : 0), Math.max(16, w / 2 + ox * unit))
      const ty = Math.max(24, h / 2 + oy * unit)
      text.style.transform = `translate(${tx}px, ${ty}px) translateY(-50%)`
      const at = point(l.id)
      const x0 = l.side === 'right' ? tx + text.offsetWidth + 10 : tx - 10
      const bend = at.x - Math.sign(at.x - x0) * Math.min(Math.abs(at.y - ty), Math.abs(at.x - x0))
      el.querySelector('path')?.setAttribute('d', `M${x0} ${ty}L${bend} ${ty}L${at.x} ${at.y}`)
      el.querySelector('circle')?.setAttribute('transform', `translate(${at.x} ${at.y})`)
    }
    if (arc.current) { arc.current.style.strokeDashoffset = String(1 - 0.965 * p); arc.current.style.opacity = String(clamp01((p - 0.1) / 0.06)) }
    if (hint.current) hint.current.style.opacity = String(clamp01(1 - p / 0.04))
    if (end.current) { const on = p > 0.965; end.current.style.opacity = on ? '1' : '0'; end.current.style.visibility = on ? 'visible' : 'hidden' }
  }, [])

  const live = mode === 'live'
  const lines = (k: Key) => t(k).split('|').map((l, i) => <span key={i} className="block">{l}</span>)
  return (
    <section ref={section} className={`relative bg-deep text-[#f2f6f8] ${live ? 'h-[480svh]' : ''}`} data-story={mode}>
      <div ref={stage} className="story-stage sticky top-16 h-[calc(100svh-4rem)] min-h-[520px] overflow-hidden">
        <picture><source media="(max-aspect-ratio: 95/100)" srcSet="/story-tall.webp" /><img src="/story-wide.webp" alt={t('story.label')} width={1440} height={836} fetchPriority="high" className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${live ? 'opacity-0' : ''}`} /></picture>
        {mode !== 'still' && (
          <div aria-hidden="true" className={`absolute inset-0 transition-opacity duration-700 ${live ? '' : 'opacity-0'}`}>
            <ErrorBoundary onError={onError}><Suspense fallback={null}><StoryCanvas section={section as RefObject<HTMLElement | null>} active={inView} still={still} onReady={onReady} onFrame={onFrame} /></Suspense></ErrorBoundary>
          </div>
        )}
        {live && (
          <>
            <svg aria-hidden="true" viewBox="0 0 100 100" className="story-arc pointer-events-none absolute"><circle ref={arc} cx="50" cy="50" r="49" pathLength={1} /></svg>
            <div className="pointer-events-none absolute inset-0">
              {LABELS.map((l) => (
                <div key={l.id} ref={(el) => { labels.current[l.id] = el }} className="story-label">
                  <svg aria-hidden="true" className="absolute inset-0 size-full"><path pathLength={1} /><circle r="3.5" /></svg>
                  <span>{t(`story.${l.id}` as Key)}</span>
                </div>
              ))}
            </div>
          </>
        )}
        <div aria-hidden="true" className="story-scrim" />
        {TEXTS.slice(0, live ? undefined : 1).map((x, i) => {
          const H = i ? 'h2' : 'h1'
          return (
            <div key={x.h} ref={(el) => { texts.current[i] = el }} className="pointer-events-none absolute inset-0" style={i ? { visibility: 'hidden' } : undefined}>
              <H className="story-title">{lines(x.h)}</H>
              <p className="story-copy">{t(x.c)}</p>
            </div>
          )
        })}
        <p ref={hint} aria-hidden="true" className={`story-hint ${live ? '' : 'hidden'}`}>{t('story.scroll')}</p>
        <div ref={end} className={`story-end ${live ? '' : 'hidden'}`} style={{ visibility: 'hidden', opacity: 0 }}>
          <Link className="btn" to="/category/all">{t('story.order')}</Link>
        </div>
        <div className="story-actions">
          <Link className="btn btn-light" to="/category/all">{t('story.shop')}</Link>
          <a className="btn btn-line" href={whatsappUrl(t('wa.hello'))} target="_blank" rel="noreferrer">{t('story.whatsapp')}</a>
        </div>
      </div>
    </section>
  )
}
