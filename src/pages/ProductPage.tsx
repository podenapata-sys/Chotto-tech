import { useRef, useState, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ProductViewer } from '../components/ProductViewer'
import { QtyInput } from '../components/QtyInput'
import { Unit } from '../components/Unit'
import { site } from '../config/site'
import { clampQty, useCart } from '../context/cart'
import { useI18n } from '../context/i18n'
import { findCategory, findProduct, priceOf } from '../lib/catalog'
import { whatsappUrl } from '../lib/order'
import type { Product } from '../lib/types'
import { NotFound } from './NotFound'

export function ProductPage() {
  const product = findProduct(useParams().slug)
  // key: switching product starts with fresh size, colour and quantity
  return product ? <ProductView key={product.slug} product={product} /> : <NotFound />
}

function Gallery({ images, name }: { images: string[]; name: string }) {
  const { t, num } = useI18n()
  const [i, setI] = useState(0)
  return (
    <div>
      <div className="grid h-[340px] place-items-center bg-panel p-6 min-[901px]:h-[min(72vh,600px)]"><img src={images[i]} alt={name} width={600} height={600} fetchPriority="high" className="size-full object-contain" /></div>
      {images.length > 1 && <div className="mt-3 flex flex-wrap gap-2">{images.map((src, k) => (
        <button key={src} type="button" aria-pressed={k === i} aria-label={t('product.photos', { n: num(k + 1) })} onClick={() => setI(k)} className="size-16 border-2 border-line bg-panel p-1 aria-pressed:border-orange"><img src={src} alt="" className="size-full object-contain" /></button>
      ))}</div>}
    </div>
  )
}

function Tabs({ product }: { product: Product }) {
  const { t, lang } = useI18n()
  const [tab, setTab] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const names = ['product.details', 'product.specs', 'product.delivery'] as const
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? names.length - 1 : 0
    if (!step) return
    const next = (tab + step) % names.length
    setTab(next)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  return (
    <div className="mt-7">
      <div ref={list} role="tablist" aria-label={t('product.info')} onKeyDown={onKeyDown} className="grid grid-cols-3 border border-line">
        {names.map((k, i) => <button key={k} id={`tab-${i}`} type="button" role="tab" aria-selected={tab === i} aria-controls="tab-panel" tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)} className="min-h-12 px-2 text-mute not-last:border-r border-line aria-selected:text-ink aria-selected:shadow-[inset_0_-2px_var(--color-orange)]">{t(k)}</button>)}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0} className="pt-3.5">
        {tab === 0 && <p>{product[`description_${lang}`]}</p>}
        {tab === 1 && <>
          <table className="w-full"><tbody>{product.specs.map((s) => <tr key={s.label} className="border-b border-line"><th scope="row" className="w-[45%] py-2.5 text-start font-normal text-mute">{(lang === 'bn' && s.label_bn) || s.label}</th><td className="py-2.5">{s.value}</td></tr>)}</tbody></table>
          {site.demoMode && <p className="mt-3 text-sm text-mute">{t('product.sampleSpecs')}</p>}
        </>}
        {tab === 2 && <p>{t('product.deliveryText')}</p>}
      </div>
    </div>
  )
}

function ProductView({ product: p }: { product: Product }) {
  const { t, lang, taka, num } = useI18n()
  const { add } = useCart()
  const [size, setSize] = useState(0)
  const [colour, setColour] = useState(0)
  const [qty, setQty] = useState(1)
  const name = p[`name_${lang}`]
  const cat = findCategory(p.category)
  const price = priceOf(p, size)
  const s = p.sizes[size]
  const c = p.colours[colour]
  const choice = [s?.label, c?.label].filter(Boolean).join(', ')
  const quote = `${t('wa.quote')}\n\n${t('wa.sku')}: ${name}${choice ? ` (${choice})` : ''}\n${t('wa.qty')}: ${qty} ${p.unit}\n${site.url}/product/${p.slug}`
  return (
    <div className="wrap">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 py-2 text-sm text-mute">
        <Link className="inline-flex min-h-11 items-center underline" to="/">{t('nav.home')}</Link><span aria-hidden="true">/</span>
        {cat && <><Link className="inline-flex min-h-11 items-center underline" to={`/category/${cat.slug}`}>{cat[`name_${lang}`]}</Link><span aria-hidden="true">/</span></>}
        <span aria-current="page">{name}</span>
      </nav>
      <div className="grid gap-8 pb-12 min-[901px]:grid-cols-[1.25fr_1fr]">
        <div>
          {p.is3D && p.model ? <ProductViewer product={{ ...p, model: p.model }} colour={c} size={s} /> : <Gallery images={p.images} name={name} />}
          {p.is3D && p.images.length > 1 && <div className="mt-3 grid grid-cols-3 gap-2">{p.images.slice(1).map((src, i) => <img key={src} src={src} alt={`${name}, ${t('product.photos', { n: num(i + 1) })}`} loading="lazy" className="aspect-square w-full bg-panel object-contain" />)}</div>}
        </div>
        <div>
          <h1 className="text-[clamp(30px,3.3vw,44px)] tracking-[-.015em]">{name}</h1>
          <p className="mt-3 text-[23px] font-light leading-tight" aria-live="polite">{taka(price * qty)} <small className="font-sans text-[15px] font-normal text-mute">{qty > 1 ? `${num(qty)} × ${taka(price)}` : <Unit unit={p.unit} />}</small></p>
          {p.colours.length > 0 && <fieldset className="mt-5"><legend className="mb-2 text-mute">{t('product.colour')}</legend><div className="flex flex-wrap gap-2.5">{p.colours.map((x, i) => (
            <button key={x.label} type="button" className="pill" aria-pressed={i === colour} onClick={() => setColour(i)}><span aria-hidden="true" className="size-6 border border-black/20" style={{ background: x.hex }} />{(lang === 'bn' && x.label_bn) || x.label}</button>
          ))}</div></fieldset>}
          {p.sizes.length > 0 && <fieldset className="mt-5"><legend className="mb-2 text-mute">{t('product.size')}</legend><div className="flex flex-wrap gap-2.5">{p.sizes.map((x, i) => (
            <button key={x.label} type="button" className="pill" aria-pressed={i === size} onClick={() => setSize(i)}>{x.label}</button>
          ))}</div></fieldset>}
          <div className="mt-6 flex flex-wrap gap-3">
            <QtyInput qty={qty} onChange={(n) => setQty(clampQty(n))} label={t('product.qty')} />
            <button type="button" className="btn flex-[1_1_150px]" onClick={() => add({ slug: p.slug, size: s?.label ?? '', colour: c?.label ?? '', qty }, t('toast.added', { n: num(qty), name }))}>{t('card.add')}</button>
            <a className="btn btn-dark flex-[1_1_150px] whitespace-nowrap" href={whatsappUrl(quote)} target="_blank" rel="noreferrer">{t('product.quote')}</a>
          </div>
          <ul className="mt-4 grid gap-1.5 text-[15px] text-mute"><li>{t('product.ok1')}</li><li>{t('product.ok2')}</li></ul>
          <Tabs product={p} />
        </div>
      </div>
    </div>
  )
}
