import { Link } from 'react-router'
import { ProductCard } from '../components/ProductCard'
import { Story } from '../components/Story'
import { site } from '../config/site'
import { useI18n } from '../context/i18n'
import { categories, findProduct, products } from '../lib/catalog'

const picked = ['dry-powder-extinguisher-6kg', 'led-deck-floodlight', 'bow-shackle-screw-pin', 'foam-life-jacket', 'mooring-rope-8-strand', 'galley-stock-pot', 'deck-paint-20l', 'fire-hose-20m']

export function Home() {
  const { t, lang } = useI18n()
  const list = picked.flatMap((s) => findProduct(s) ?? [])
  const featured = findProduct(site.featuredProduct) ?? products[0]!
  return (
    <>
      <Story />
      <section aria-label={t('trust.title')} className="border-b border-line">
        <ul className="wrap grid min-[701px]:grid-cols-2 min-[1101px]:grid-cols-4">
          {(['trust.1', 'trust.2', 'trust.3', 'trust.4'] as const).map((k) => <li key={k} className="border-line py-4 font-head text-xl leading-snug font-bold not-last:border-b min-[701px]:py-6 min-[1101px]:not-last:border-r min-[1101px]:not-last:border-b-0 min-[1101px]:not-first:pl-6">{t(k)}</li>)}
        </ul>
      </section>

      <section id="departments" className="wrap grid gap-x-14 gap-y-8 py-16 min-[901px]:grid-cols-[.8fr_1.6fr] min-[901px]:py-24">
        <div className="min-[901px]:sticky min-[901px]:top-28 min-[901px]:self-start">
          <h2 className="section-title">{t('home.cats')}</h2>
          <p className="mt-3 max-w-[26em] text-lg text-mute">{t('home.catsSub')}</p>
        </div>
        <ul className="border-t border-line">
          {categories.map((c) => {
            const image = products.find((p) => p.category === c.slug)?.images[0]
            return (
              <li key={c.slug} className="border-b border-line">
                <Link to={`/category/${c.slug}`} className="dept group">
                  <span className="min-w-0"><b>{c[`name_${lang}`]}</b><small>{c[`desc_${lang}`]}</small></span>
                  {image && <img src={image} alt="" loading="lazy" width={96} height={96} />}
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="wrap pb-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="section-title">{t('home.popular')}</h2><p className="mt-3 text-lg text-mute">{t('home.popularSub')}</p></div>
          <Link className="btn btn-dark" to="/category/all">{t('home.all')}</Link>
        </div>
        <div className="tiles">{list.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
      </section>

      <section className="overflow-hidden bg-panel">
        <div className="wrap grid items-center min-[821px]:grid-cols-[1.1fr_1fr]">
          <div className="pt-12 min-[821px]:py-20">
            <h2 className="section-title">{t('band.title')}</h2>
            <p className="mt-4 mb-7 max-w-[32em] text-lg text-mute">{t('band.body')}</p>
            <Link className="btn btn-dark" to={`/product/${featured.slug}`}>{t('band.cta')}</Link>
          </div>
          <img src={featured.images[0]} alt={featured[`name_${lang}`]} loading="lazy" width={900} height={900} className="mx-auto -mb-16 w-full max-w-[460px] min-[821px]:-my-10 min-[821px]:max-w-none" />
        </div>
      </section>
    </>
  )
}
