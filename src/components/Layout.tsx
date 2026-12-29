import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { site } from '../config/site'
import { useCart } from '../context/cart'
import { useI18n } from '../context/i18n'
import { applySeo, getSeo } from '../lib/seo'
import { whatsappUrl } from '../lib/order'

function Header() {
  const { t, lang, setLang, num } = useI18n()
  const { count } = useCart()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  const links = [['/category/all', 'nav.shop'], ['/#departments', 'nav.categories'], ['/contact', 'nav.contact']] as const
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-deep text-white">
      <div className="wrap flex h-16 items-stretch gap-1 min-[821px]:gap-8">
        <Link to="/" className="flex items-center gap-3 font-head text-[25px] leading-none font-bold whitespace-nowrap">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0"><path d="M0 0h32L0 32z" fill="#ff5a1f" /><path d="M32 0v32H0z" fill="#fff" /></svg>
          Chotto Tech
        </Link>
        <nav aria-label={t('nav.main')} id="menu" className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col border-t border-white/10 bg-deep px-5 pb-6 min-[821px]:static min-[821px]:flex min-[821px]:flex-row min-[821px]:gap-7 min-[821px]:border-0 min-[821px]:p-0`}>
          {links.map(([to, key]) => <Link key={key} to={to} onClick={() => setOpen(false)} className="nav-link">{t(key)}</Link>)}
        </nav>
        <button type="button" lang={lang === 'en' ? 'bn' : 'en'} onClick={() => setLang(lang === 'en' ? 'bn' : 'en')} className="ms-auto min-w-11 px-2 font-semibold text-[#c4d5df] hover:text-white">{lang === 'en' ? 'বাংলা' : 'English'}</button>
        <Link to="/cart" aria-label={t('nav.cart', { n: num(count) })} className="flex min-w-11 items-center justify-center gap-2 px-2 font-semibold hover:text-white">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M3 9.5 12 5l9 4.5v9L12 23l-9-4.5zM3 9.5l9 4.5 9-4.5M12 14v9" /></svg>
          <b className={`min-w-6 px-1.5 text-center leading-6 ${count ? 'bg-orange text-deep' : 'text-[#c4d5df]'}`} data-testid="cart-count">{num(count)}</b>
        </Link>
        <button type="button" aria-label={t('nav.menu')} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="-me-2.5 grid w-11 place-items-center min-[821px]:hidden">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 8h18M3 16h18'} /></svg>
        </button>
      </div>
    </header>
  )
}

function Footer() {
  const { t, lang } = useI18n()
  const link = 'inline-flex min-h-11 items-center underline underline-offset-4'
  return (
    <footer className="bg-deep text-[#c4d5df]">
      <div className="wrap py-14">
        <p className="max-w-[13em] font-head text-[clamp(34px,5vw,60px)] leading-[1.05] font-bold text-white in-lang-bn:leading-tight">{t('footer.about')}</p>
        <a className="btn mt-7" href={whatsappUrl(t('wa.hello'))} target="_blank" rel="noreferrer">{t('contact.chat')}</a>
        <div className="mt-12 grid gap-x-10 border-t border-white/15 pt-5 min-[701px]:grid-cols-4">
          <p className="flex min-h-11 items-center">Chotto Tech, {t('brand.tagline')}</p>
          <p className="flex min-h-11 items-center">WhatsApp: {site.whatsapp ? `+${site.whatsapp}` : t('placeholder.whatsapp')}</p>
          <p className="flex min-h-11 items-center">{site.email ? <a className={link} href={`mailto:${site.email}`}>{site.email}</a> : <>{t('contact.email')}: {t('placeholder.email')}</>}</p>
          <p className="flex min-h-11 items-center">{site[`address_${lang}`] || t('placeholder.address')}</p>
        </div>
      </div>
    </footer>
  )
}

export function Layout() {
  const { t, lang } = useI18n()
  const { toast } = useCart()
  const { pathname, hash } = useLocation()
  useEffect(() => { applySeo(getSeo(pathname, lang)) }, [pathname, lang])
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white p-3 font-bold text-deep focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t('a11y.skip')}</a>
      {site.demoMode && <div className="bg-white px-3 py-1 text-center text-[13px] font-semibold text-deep">{t('demo.bar')}</div>}
      <Header />
      <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none"><Outlet /></main>
      <Footer />
      <div role="status" className={`fixed bottom-6 left-1/2 z-30 w-max max-w-[92vw] -translate-x-1/2 bg-[#0b1c29] px-5 py-3 font-semibold text-white shadow-lg ring-1 ring-white/20 transition-[translate,opacity] duration-300 ${toast ? '' : 'pointer-events-none translate-y-28 opacity-0'}`}>{toast}</div>
    </>
  )
}
