# Before launch: replace the placeholders

**Needed from the client**
- [ ] WhatsApp number: `VITE_WHATSAPP_NUMBER`
- [ ] Phone, email, address in English and Bangla, map location: `src/config/site.ts`
- [ ] Products, prices, specs, photos: `src/data/products.json`, `public/products/`. All 12 are samples.
- [ ] Logo: redrawn from a small picture in `src/components/Logo.tsx` and `public/favicon.svg`. Ask the client for the original file (SVG, AI or PDF) and check it. Share picture: `public/og.jpg` (1200 × 630)
- [ ] Spelling of the name: the logo says CHATTO, the brief said Chotto. The site follows the logo.
- [ ] Domain: `VITE_SITE_URL`
- [ ] 3D models: all 12 are samples drawn in code. Their sizes are not the real products' sizes.

**The client must confirm**
- [ ] Delivery to jetty, port and anchorage
- [ ] Cash on delivery and bKash are both offered
- [ ] Bulk and ship-account prices are offered
- [ ] No approval or certificate is claimed for safety gear. Add one only with the document in hand.

**Setup**
- [ ] Order sheet live, owner email set in `apps-script/Code.gs`, `VITE_ORDER_WEBHOOK` set
- [ ] Place one real test order: check the sheet, the email and WhatsApp
- [ ] Try "View in your space" on one Android phone and one iPhone
- [ ] A native speaker reads the Bangla text
- [ ] Set `demoMode: false` in `src/config/site.ts`
