import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ProductCard } from '../components/ProductCard'
import { useI18n } from '../context/i18n'
import { categories, findCategory, minPrice, products } from '../lib/catalog'
import { NotFound } from './NotFound'

export function CategoryPage() {
  const { slug } = useParams()
  const { t, lang, num } = useI18n()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('')
  const cat = findCategory(slug)
  if (!cat && slug !== 'all') return <NotFound />

  const q = query.trim().toLowerCase()
  const list = products
    .filter((p) => (!cat || p.category === cat.slug) && (!q || p.name_en.toLowerCase().includes(q) || p.name_bn.includes(q)))
    .sort((a, b) => (sort === 'low' ? minPrice(a) - minPrice(b) : sort === 'high' ? minPrice(b) - minPrice(a) : 0))
  const chips = [{ slug: 'all', name: t('cat.all') }, ...categories.map((c) => ({ slug: c.slug, name: c[`name_${lang}`] }))]
  return (
    <div className="wrap py-10">
      <h1 className="section-title">{cat ? cat[`name_${lang}`] : t('cat.all')}</h1>
      {cat && <p className="mt-1 text-mute">{cat[`desc_${lang}`]}</p>}
      <nav aria-label={t('cat.filter')} className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1.5 min-[821px]:mx-0 min-[821px]:flex-wrap min-[821px]:px-0">
        {chips.map((c) => <Link key={c.slug} to={`/category/${c.slug}`} className="pill shrink-0" aria-current={c.slug === slug ? 'page' : undefined}>{c.name}</Link>)}
      </nav>
      <div className="mt-4 grid gap-3 min-[600px]:grid-cols-[1fr_240px]">
        <input type="search" className="field" placeholder={t('cat.search')} aria-label={t('cat.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field" aria-label={t('cat.sort')} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">{t('cat.sort')}: {t('cat.sortDefault')}</option><option value="low">{t('cat.sortLow')}</option><option value="high">{t('cat.sortHigh')}</option>
        </select>
      </div>
      <h2 className="my-4 font-sans text-base font-normal text-mute"><span role="status">{t('cat.count', { n: num(list.length) })}</span></h2>
      {list.length
        ? <div className="tiles">{list.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
        : <div className="bg-panel p-8 text-center"><p className="mb-4">{t('cat.none')}</p><button type="button" className="btn" onClick={() => setQuery('')}>{t('cat.clear')}</button></div>}
    </div>
  )
}
