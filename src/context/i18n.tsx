import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import en from '../i18n/en.json'
import bn from '../i18n/bn.json'

export type Lang = 'en' | 'bn'
export type Key = keyof typeof en
const dict: Record<Lang, Record<Key, string>> = { en, bn }

export function translate(lang: Lang, key: Key, vars: Record<string, string | number> = {}): string {
  return dict[lang][key].replace(/\{(\w+)\}/g, (_, v: string) => String(vars[v] ?? ''))
}

interface I18n {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: Key, vars?: Record<string, string | number>) => string
  num: (n: number) => string
  taka: (n: number) => string
}
const Ctx = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  // Always start in English so the prerendered HTML matches, then apply the saved choice.
  const [lang, set] = useState<Lang>('en')
  useEffect(() => {
    try { if (localStorage.getItem('ct-lang') === 'bn') set('bn') } catch { /* storage blocked */ }
  }, [])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const setLang = useCallback((l: Lang) => {
    set(l)
    try { localStorage.setItem('ct-lang', l) } catch { /* storage blocked */ }
  }, [])
  const value = useMemo<I18n>(() => {
    const num = (n: number) => n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN')
    return { lang, setLang, num, taka: (n) => `৳${num(n)}`, t: (k, v) => translate(lang, k, v) }
  }, [lang, setLang])
  return <Ctx value={value}>{children}</Ctx>
}

export function useI18n() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useI18n needs I18nProvider')
  return c
}
