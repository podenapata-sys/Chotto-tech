import type { ReactNode } from 'react'
import { site } from '../config/site'
import { useI18n } from '../context/i18n'
import { whatsappUrl } from '../lib/order'

export function Contact() {
  const { t, lang } = useI18n()
  const wa = whatsappUrl(t('wa.hello'))
  const link = 'inline-flex min-h-11 items-center break-all underline underline-offset-4'
  const rows: [string, ReactNode][] = [
    [t('contact.whatsapp'), <a className={link} href={wa} target="_blank" rel="noreferrer">{site.whatsapp ? `+${site.whatsapp}` : t('placeholder.whatsapp')}</a>],
    [t('contact.phone'), site.phone ? <a className={link} href={`tel:${site.phone}`}>{site.phone}</a> : t('placeholder.phone')],
    [t('contact.email'), site.email ? <a className={link} href={`mailto:${site.email}`}>{site.email}</a> : t('placeholder.email')],
    [t('contact.address'), <>{site[`address_${lang}`] || t('placeholder.address')}<br /><a className={link} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapsQuery)}`} target="_blank" rel="noreferrer">{t('contact.map')}</a></>],
  ]
  return (
    <div className="wrap py-10">
      <h1 className="section-title">{t('contact.title')}</h1>
      <p className="mt-2 mb-6 max-w-[36em] text-lg text-mute">{t('contact.sub')}</p>
      <a className="btn" href={wa} target="_blank" rel="noreferrer">{t('contact.chat')}</a>
      <dl className="mt-12 border-t border-line">{rows.map(([k, v]) => <div key={k} className="grid gap-x-8 border-b border-line py-6 min-[701px]:grid-cols-[1fr_2fr]"><dt className="font-head text-[26px] leading-tight font-bold">{k}</dt><dd className="mt-1">{v}</dd></div>)}</dl>
    </div>
  )
}
