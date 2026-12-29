export type Vec3 = [number, number, number]
export interface Size { label: string; price_bdt: number; scale: number }
export interface Colour {
  label: string
  label_bn?: string
  hex: string
  /** Name of the GLB material to recolour. null = the colour is only shown as text. */
  materialName: string | null
}
export interface Spec { label: string; label_bn?: string; value: string }
export interface Hotspot { label_en: string; label_bn: string; position: Vec3; normal: Vec3 }
export interface Product {
  slug: string
  name_en: string
  name_bn: string
  category: string
  price_bdt: number
  unit: string
  sizes: Size[]
  colours: Colour[]
  specs: Spec[]
  description_en: string
  description_bn: string
  /** First image = card picture and 3D poster. */
  images: string[]
  model: string | null
  hotspots: Hotspot[]
  is3D: boolean
}
export interface Category { slug: string; name_en: string; name_bn: string; desc_en: string; desc_bn: string }
