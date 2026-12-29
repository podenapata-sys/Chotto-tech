import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { findProduct, priceOf } from '../lib/catalog'
import type { Product } from '../lib/types'

export const MAX_QTY = 9999
/** Only the choice is stored. Names and prices always come from products.json. */
export interface CartItem { slug: string; size: string; colour: string; qty: number }
export interface CartLine extends CartItem { key: string; product: Product; price: number }

const KEY = 'ct-cart'
export const itemKey = (i: Omit<CartItem, 'qty'>) => `${i.slug}|${i.size}|${i.colour}`
export const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n) || 1))

/** Drops anything damaged, or no longer sold, from saved carts. */
export function parseCart(raw: string | null): CartItem[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    return data.flatMap((x: Partial<CartItem> | null) => {
      const p = typeof x?.slug === 'string' ? findProduct(x.slug) : undefined
      if (!x || !p) return []
      const size = x.size ?? '', colour = x.colour ?? ''
      const sizeOk = p.sizes.length ? p.sizes.some((s) => s.label === size) : size === ''
      const colourOk = p.colours.length ? p.colours.some((c) => c.label === colour) : colour === ''
      return sizeOk && colourOk ? [{ slug: p.slug, size, colour, qty: clampQty(Number(x.qty)) }] : []
    })
  } catch {
    return []
  }
}

export function addItem(items: CartItem[], item: CartItem): CartItem[] {
  const k = itemKey(item)
  return items.some((i) => itemKey(i) === k)
    ? items.map((i) => (itemKey(i) === k ? { ...i, qty: clampQty(i.qty + item.qty) } : i))
    : [...items, item]
}

interface Cart {
  lines: CartLine[]
  count: number
  total: number
  toast: string
  add: (i: CartItem, message: string) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
}
const Ctx = createContext<Cart | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const read = () => { try { setItems(parseCart(localStorage.getItem(KEY))) } catch { /* storage blocked */ } }
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) read() }
    read()
    setLoaded(true)
    addEventListener('storage', onStorage)
    return () => removeEventListener('storage', onStorage)
  }, [])
  useEffect(() => {
    if (loaded) try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* storage blocked */ }
  }, [items, loaded])

  const add = useCallback((i: CartItem, message: string) => {
    setItems((s) => addItem(s, i))
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2400)
  }, [])
  const setQty = useCallback((key: string, qty: number) => setItems((s) => s.map((i) => (itemKey(i) === key ? { ...i, qty: clampQty(qty) } : i))), [])
  const remove = useCallback((key: string) => setItems((s) => s.filter((i) => itemKey(i) !== key)), [])
  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<Cart>(() => {
    const lines = items.flatMap((i): CartLine[] => {
      const product = findProduct(i.slug)
      if (!product) return []
      return [{ ...i, key: itemKey(i), product, price: priceOf(product, product.sizes.findIndex((s) => s.label === i.size)) }]
    })
    return { lines, toast, add, setQty, remove, clear, count: lines.reduce((n, l) => n + l.qty, 0), total: lines.reduce((n, l) => n + l.qty * l.price, 0) }
  }, [items, toast, add, setQty, remove, clear])
  return <Ctx value={value}>{children}</Ctx>
}

export function useCart() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCart needs CartProvider')
  return c
}
