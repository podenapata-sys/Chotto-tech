import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { categories, products } from './catalog'
import { addItem, parseCart } from '../context/cart'

describe('products.json', () => {
  it('has unique slugs', () => expect(new Set(products.map((p) => p.slug)).size).toBe(products.length))
  it.each(products.map((p) => [p.slug, p] as const))('%s is complete', (_, p) => {
    expect(p.slug).toMatch(/^[a-z0-9-]+$/)
    expect(categories.some((c) => c.slug === p.category)).toBe(true)
    expect(p.price_bdt).toBeGreaterThan(0)
    expect(p.name_en && p.name_bn && p.description_en && p.description_bn && p.unit).toBeTruthy()
    expect(p.images.length).toBeGreaterThan(0)
    for (const i of p.images) expect(existsSync(`public${i}`), i).toBe(true)
    for (const s of p.sizes) expect(s.price_bdt > 0 && s.scale > 0).toBe(true)
    for (const h of p.hotspots) expect([...h.position, ...h.normal].filter(Number.isFinite)).toHaveLength(6)
    if (p.model) {
      expect(p.is3D).toBe(true)
      expect(statSync(`public${p.model}`).size, 'keep each GLB under 3 MB').toBeLessThan(3 * 1024 * 1024)
    }
  })
})

describe('cart', () => {
  const rope = { slug: 'mooring-rope-8-strand', size: '', colour: '', qty: 2 }
  it('merges the same choice', () => expect(addItem([rope], rope)).toEqual([{ ...rope, qty: 4 }]))
  it('drops damaged or unknown items', () => {
    expect(parseCart('not json')).toEqual([])
    expect(parseCart('{"a":1}')).toEqual([])
    expect(parseCart(JSON.stringify([rope, null, { slug: 'gone' }, { ...rope, size: 'x' }, { ...rope, qty: -5 }]))).toEqual([rope, { ...rope, qty: 1 }])
  })
})
