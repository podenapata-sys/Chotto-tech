// PLACEHOLDERS: replace everything marked "your ..." before launch (see CHECKLIST.md).
export const site = {
  name: 'Chatto Tech',
  /** Shows the "preview site" bar. Set to false once the real products and prices are in. */
  demoMode: true,
  phone: '', // e.g. '+8801XXXXXXXXX'
  email: '', // e.g. 'orders@yourdomain.com'
  address_en: '', // e.g. 'Shop 12, Your Road, Chattogram'
  address_bn: '',
  mapsQuery: 'Chattogram Port, Bangladesh', // what the Google Maps link searches for
  featuredProduct: 'lifebuoy-safety-line', // slug shown in the "real size" band on the home page
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, ''),
  orderWebhook: import.meta.env.VITE_ORDER_WEBHOOK ?? '',
  url: __SITE_URL__,
}
