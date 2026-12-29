import { site } from '../config/site'
import { translate, type Lang } from '../context/i18n'
import { categories, findCategory, findProduct, minPrice, products } from './catalog'

export interface Seo { title: string; description: string; canonical: string; image: string; type: 'website' | 'product'; noindex: boolean; jsonLd: object | null }

export const paths = ['/', '/category/all', ...categories.map((c) => `/category/${c.slug}`), ...products.map((p) => `/product/${p.slug}`), '/contact']

export function getSeo(pathname: string, lang: Lang): Seo {
  const t = (k: Parameters<typeof translate>[1], v?: Record<string, string>) => translate(lang, k, v)
  const path = pathname.replace(/\/+$/, '') || '/'
  const base: Seo = { title: site.name, description: t('seo.homeDesc'), canonical: site.url + path, image: `${site.url}/og.jpg`, type: 'website', noindex: false, jsonLd: null }
  const [, section, slug] = path.split('/')
  if (path === '/')
    return { ...base, title: t('seo.homeTitle'), jsonLd: { '@context': 'https://schema.org', '@type': 'Store', name: site.name, url: site.url, image: base.image, description: t('seo.homeDesc'), areaServed: 'BD' } }
  if (path === '/contact') return { ...base, title: `${t('contact.title')} | ${site.name}`, description: t('seo.contactDesc') }
  if (path === '/cart') return { ...base, title: `${t('cart.title')} | ${site.name}`, noindex: true }
  if (section === 'category' && slug === 'all') return { ...base, title: `${t('cat.all')} | ${site.name}`, description: t('seo.allDesc') }
  const cat = section === 'category' ? findCategory(slug) : undefined
  if (cat) return { ...base, title: `${cat[`name_${lang}`]} | ${site.name}`, description: t('seo.catDesc', { desc: cat[`desc_${lang}`] }) }
  const p = section === 'product' ? findProduct(slug) : undefined
  if (p) {
    const raster = p.images.find((i) => /\.(webp|jpe?g|png)$/.test(i))
    const image = raster ? site.url + raster : base.image
    const offer = { priceCurrency: 'BDT', availability: 'https://schema.org/InStock', url: base.canonical }
    return {
      ...base, type: 'product', image, title: `${p[`name_${lang}`]} | ${site.name}`, description: p[`description_${lang}`],
      jsonLd: {
        '@context': 'https://schema.org', '@type': 'Product', name: p.name_en, description: p.description_en, sku: p.slug,
        image: p.images.map((i) => site.url + i), category: findCategory(p.category)?.name_en,
        offers: p.sizes.length > 1
          ? { '@type': 'AggregateOffer', ...offer, lowPrice: minPrice(p), highPrice: Math.max(...p.sizes.map((s) => s.price_bdt)), offerCount: p.sizes.length }
          : { '@type': 'Offer', ...offer, price: minPrice(p) },
      },
    }
  }
  return { ...base, title: `${t('notFound.title')} | ${site.name}`, description: t('notFound.body'), noindex: true }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** All tags carry data-seo, so the browser can swap them on navigation. */
export function seoTags(s: Seo): string {
  const meta = (k: string, name: string, v: string) => `<meta data-seo ${k}="${name}" content="${esc(v)}">`
  return [
    `<title>${esc(s.title)}</title>`,
    meta('name', 'description', s.description),
    s.noindex ? meta('name', 'robots', 'noindex') : `<link data-seo rel="canonical" href="${esc(s.canonical)}">`,
    meta('property', 'og:site_name', site.name), meta('property', 'og:type', s.type), meta('property', 'og:title', s.title),
    meta('property', 'og:description', s.description), meta('property', 'og:url', s.canonical), meta('property', 'og:image', s.image),
    meta('name', 'twitter:card', 'summary_large_image'),
    s.jsonLd ? `<script data-seo type="application/ld+json">${JSON.stringify(s.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n    ')
}

export function applySeo(s: Seo) {
  document.title = s.title
  document.head.querySelectorAll('[data-seo]').forEach((e) => e.remove())
  document.head.insertAdjacentHTML('beforeend', seoTags(s).replace(/<title>.*<\/title>/, ''))
}
