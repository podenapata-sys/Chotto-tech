import categoriesJson from '../data/categories.json'
import productsJson from '../data/products.json'
import type { Category, Product } from './types'

export const categories: Category[] = categoriesJson
// JSON has no tuple types, so the [x, y, z] lists need this cast. catalog.test.ts checks the data.
export const products = productsJson.products as unknown as Product[]

export const findProduct = (slug: string | undefined) => products.find((p) => p.slug === slug)
export const findCategory = (slug: string | undefined) => categories.find((c) => c.slug === slug)
export const priceOf = (p: Product, size = 0) => p.sizes[size]?.price_bdt ?? p.price_bdt
export const minPrice = (p: Product) => (p.sizes.length ? Math.min(...p.sizes.map((s) => s.price_bdt)) : p.price_bdt)
export const hasOptions = (p: Product) => p.sizes.length > 1 || p.colours.length > 1
