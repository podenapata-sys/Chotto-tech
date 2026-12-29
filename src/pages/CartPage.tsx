import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { QtyInput } from '../components/QtyInput'
import { useCart } from '../context/cart'
import { useI18n, type Key } from '../context/i18n'
import { newOrderId, normalisePhone, orderMessage, sendOrder, whatsappUrl, type Order } from '../lib/order'

type Field = 'name' | 'phone' | 'point'
type Status = 'saving' | 'saved' | 'notSaved'

export function CartPage() {
  const { t, lang, taka } = useI18n()
  const { lines, total, setQty, remove, clear } = useCart()
  const [errors, setErrors] = useState<Partial<Record<Field, Key>>>({})
  const [done, setDone] = useState<{ order: Order; url: string } | null>(null)
  const [status, setStatus] = useState<Status>('saving')

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const get = (k: string) => String(data.get(k) ?? '').trim()
    const phone = normalisePhone(get('phone'))
    const bad: typeof errors = {}
    if (get('name').length < 2) bad.name = 'error.name'
    if (!phone) bad.phone = 'error.phone'
    if (get('point').length < 2) bad.point = 'error.point'
    setErrors(bad)
    const first = Object.keys(bad)[0]
    if (first || !phone) return (form.elements.namedItem(first ?? 'phone') as HTMLElement | null)?.focus()

    const order: Order = {
      id: newOrderId(), name: get('name'), phone, point: get('point'), payment: get('payment') === 'bkash' ? 'bkash' : 'cod', note: get('note'), total,
      lines: lines.map((l) => ({ slug: l.slug, name: l.product.name_en, size: l.size, colour: l.colour, qty: l.qty, unit: l.product.unit, price: l.price })),
    }
    const url = whatsappUrl(orderMessage(order))
    setStatus('saving')
    setDone({ order, url })
    // Start saving first, then open WhatsApp inside the same tap, or phones block the new window.
    void sendOrder(order).then((ok) => {
      setStatus(ok ? 'saved' : 'notSaved')
      if (ok) clear() // not saved: keep the cart, so nothing is lost if WhatsApp was closed
    })
    window.open(url, '_blank', 'noopener')
    window.scrollTo(0, 0)
  }

  if (done)
    return (
      <div className="wrap max-w-[680px] py-12 text-center">
        <h1 className="section-title">{t(status === 'saved' ? 'done.titleSaved' : 'done.title')}</h1>
        <p className="mt-4">{t('done.ref')}: <b>{done.order.id}</b> · <b>{taka(done.order.total)}</b></p>
        <p role="status" className="mx-auto mt-4 max-w-[34em] text-lg">{t(status === 'saving' ? 'done.saving' : status === 'saved' ? 'done.saved' : 'done.notSaved')}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a className="btn" href={done.url} target="_blank" rel="noreferrer">{t('done.whatsapp')}</a>
          <Link className="btn btn-dark" to="/">{t('done.back')}</Link>
        </div>
      </div>
    )
  if (!lines.length)
    return <div className="wrap py-16 text-center"><h1 className="section-title">{t('cart.title')}</h1><p className="my-5 text-mute">{t('cart.empty')}</p><Link className="btn" to="/category/all">{t('cart.browse')}</Link></div>

  const input = (id: Field, label: Key, extra: Record<string, string>, hint?: Key) => (
    <div>
      <label htmlFor={id} className="mb-1 block font-bold">{t(label)}</label>
      <input id={id} name={id} className="field" maxLength={120} required aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-err` : hint ? `${id}-hint` : undefined} {...extra} />
      {errors[id] ? <p id={`${id}-err`} className="mt-1 font-semibold text-[var(--err)]">{t(errors[id])}</p> : hint && <p id={`${id}-hint`} className="mt-1 text-sm text-mute">{t(hint)}</p>}
    </div>
  )
  return (
    <div className="wrap py-8">
      <h1 className="mb-6 section-title">{t('cart.title')}</h1>
      <div className="grid items-start gap-8 min-[901px]:grid-cols-[1.2fr_1fr]">
        <div>
          <ul className="grid border-t border-line">{lines.map((l) => {
            const name = l.product[`name_${lang}`]
            const colour = l.product.colours.find((c) => c.label === l.colour)
            return (
              <li key={l.key} className="grid grid-cols-[72px_1fr] gap-4 border-b border-line py-5">
                <img src={l.product.images[0]} alt="" width={72} height={72} className="size-[72px] bg-panel object-contain p-1" />
                <div>
                  <h2 className="text-[21px]"><Link to={`/product/${l.slug}`} className="hover:underline">{name}</Link></h2>
                  <p className="text-sm text-mute">{[l.size, (lang === 'bn' && colour?.label_bn) || l.colour, taka(l.price)].filter(Boolean).join(' · ')}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <QtyInput qty={l.qty} onChange={(n) => setQty(l.key, n)} label={`${t('product.qty')}: ${name}`} />
                    <b>{taka(l.qty * l.price)}</b>
                    <button type="button" className="min-h-11 font-semibold underline" aria-label={`${t('cart.remove')}: ${name}`} onClick={() => remove(l.key)}>{t('cart.remove')}</button>
                  </div>
                </div>
              </li>
            )
          })}</ul>
          <p className="mt-5 flex items-baseline justify-between font-head text-[30px] font-bold"><span>{t('cart.total')}</span><span data-testid="cart-total">{taka(total)}</span></p>
          <p className="text-mute">{t('cart.deliveryNote')}</p>
        </div>
        <form noValidate onSubmit={submit} className="grid gap-4 bg-panel p-5">
          <h2 className="text-[28px]">{t('checkout.title')}</h2>
          {input('name', 'checkout.name', { autoComplete: 'name' })}
          {input('phone', 'checkout.phone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel' }, 'checkout.phoneHint')}
          {input('point', 'checkout.point', {}, 'checkout.pointHint')}
          <fieldset>
            <legend className="mb-1 font-bold">{t('checkout.payment')}</legend>
            <div className="grid grid-cols-2 gap-2.5">{(['cod', 'bkash'] as const).map((v) => (
              <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2.5 border-2 border-line bg-bg px-3 leading-tight font-semibold has-checked:border-orange"><input type="radio" name="payment" value={v} defaultChecked={v === 'cod'} className="size-5 shrink-0 accent-orange" />{t(`checkout.${v}`)}</label>
            ))}</div>
          </fieldset>
          <div><label htmlFor="note" className="mb-1 block font-bold">{t('checkout.note')}</label><textarea id="note" name="note" rows={3} maxLength={500} className="field" /></div>
          <button type="submit" className="btn w-full">{t('checkout.submit')} · {taka(total)}</button>
          <p className="text-center text-sm text-mute">{t('checkout.whatsappNote')}</p>
        </form>
      </div>
    </div>
  )
}
