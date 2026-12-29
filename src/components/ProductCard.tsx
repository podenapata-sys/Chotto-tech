import { Link } from 'react-router'
import { useCart } from '../context/cart'
import { useI18n } from '../context/i18n'
import { hasOptions, minPrice } from '../lib/catalog'
import type { Product } from '../lib/types'
import { Unit } from './Unit'

export function ProductCard({ product: p }: { product: Product }) {
  const { t, lang, taka, num } = useI18n()
  const { add } = useCart()
  const name = p[`name_${lang}`]
  const to = `/product/${p.slug}`
  const many = p.sizes.length > 1
  return (
    <article className="tile group">
      <Link to={to} tabIndex={-1} aria-hidden="true" className="tile-pic"><img src={p.images[0]} alt="" loading="lazy" width={300} height={300} /></Link>
      <h3><Link to={to}>{name}</Link></h3>
      <p>
        {many && lang === 'en' && `${t('card.from')} `}<b>{taka(minPrice(p))}</b> {many && lang === 'bn' ? t('card.from') : <Unit unit={p.unit} />}
      </p>
      {hasOptions(p)
        ? <Link to={to} className="tile-act" aria-label={`${t('card.options')}: ${name}`}>{t('card.options')}</Link>
        : <button type="button" className="tile-act" aria-label={`${t('card.add')}: ${name}`} onClick={() => add({ slug: p.slug, size: p.sizes[0]?.label ?? '', colour: p.colours[0]?.label ?? '', qty: 1 }, t('toast.added', { n: num(1), name }))}>{t('card.add')}</button>}
    </article>
  )
}
