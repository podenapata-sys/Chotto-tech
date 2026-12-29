# Chotto Tech

Online shop for marine and ship supplies: 3D product viewer, AR on phones, cart, and orders by Google Sheet and WhatsApp. English and Bangla.

Built with Vite, React, TypeScript, Tailwind CSS and React Three Fiber. No paid services.

## Run it

Needs Node.js 20.19 or newer.

```
npm install
npm run dev        # http://localhost:5173
npm test           # checks the product data, cart and order code
npm run build      # makes the live site in dist/
```

## Settings

Copy `.env.example` to `.env.local` and fill it in. Restart `npm run dev` after a change.

| Name | What it is |
|---|---|
| `VITE_WHATSAPP_NUMBER` | Number that receives orders, country code first, digits only: `8801XXXXXXXXX`. If empty, WhatsApp asks the visitor who to send to. |
| `VITE_ORDER_WEBHOOK` | Google Apps Script URL (ends in `/exec`). If empty, orders go through WhatsApp only. |
| `VITE_SITE_URL` | Live address without a slash at the end, for SEO links. |

These values are visible in the browser. Never put a password or secret key in them.

Phone, email, address and the preview bar are in `src/config/site.ts`.

## Order sheet

Follow the steps at the top of `apps-script/Code.gs`. It takes about 5 minutes and is free.

A customer only sees "Order received" after the sheet confirms it. If the sheet cannot be reached, the page tells them to send the order on WhatsApp and keeps their cart.

## Add a product

1. Put the picture in `public/products/`. Use WebP or JPG, about 800 × 800, under 150 KB.
2. Copy a product in `src/data/products.json` and change it.
3. Run `npm test`. It finds missing pictures, wrong categories and prices.

| Field | Notes |
|---|---|
| `slug` | Address of the page. Small letters, numbers and dashes. Must be unique. |
| `category` | A `slug` from `src/data/categories.json`. |
| `price_bdt`, `unit` | Price per unit: `piece`, `metre`, `sheet`, `drum`, `set`. For a new unit, add the Bangla word in `src/components/Unit.tsx`. |
| `sizes` | `[]` if there is one size. Each size has its own price. `scale` changes the size of the 3D model (1 = normal). |
| `colours` | `materialName` is the material in the GLB to recolour. `label_bn` is optional. |
| `specs` | `label_bn` is optional. |
| `images` | The first one is the card picture, and the poster while the 3D loads. |
| `is3D`, `model` | `false` and `null` for a normal product with pictures. |

The products on the home page are listed in `src/pages/Home.tsx`. The one in the "real size" band is `featuredProduct` in `src/config/site.ts`.

## Add a 3D model

1. **Make the GLB.** Blender: File > Export > glTF 2.0, format GLB. Polycam or Meshy: export as GLB. Use real size in metres, or AR shows it too big or too small. Give the part that changes colour its own material, with a clear name such as `Body`.
2. **Compress it.** Keep it under 3 MB:
   ```
   npx @gltf-transform/cli resize in.glb small.glb --width 1024 --height 1024
   npx @gltf-transform/cli draco small.glb my-product.glb
   ```
3. **Put it in** `public/models/my-product.glb`.
4. **Set the product:** `"model": "/models/my-product.glb"`, `"is3D": true`, and `materialName` in `colours`.
5. **Labels (optional).** Open the GLB in the [model-viewer editor](https://modelviewer.dev/editor/), add a hotspot, and copy its position and normal as `[x, y, z]` lists into `hotspots`.
6. Run `npm test`, then look at the product page.

The "View in your space" button shows on touch screens. AR needs HTTPS, so test it on the live site.

The 12 sample models and the supply chest are drawn in code. `npm run make-models` builds them again and overwrites the files with the same names in `public/models/`.

## The scroll story on the home page

The chest opens, three products lift out, and the fire extinguisher comes apart.

- Movement: `src/components/viewer/storyMotion.ts`. Each line is a list of `[scroll position 0 to 1, value]`, with one set for wide screens and one for phones.
- Text: the `story.` lines in `src/i18n/`.
- It needs the parts named `Body`, `Head` and `Core` in the extinguisher GLB. If you replace that file with a model without them, keep a copy of the old one for the story and change the name in `StoryCanvas.tsx`.
- Devices without fast 3D, or in data-saver mode, see the still pictures `public/story-wide.webp` and `public/story-tall.webp`. Product pages then show a picture and an "Open the 3D view" button.

## Put it live on Vercel

1. In Vercel: Add New > Project, and import this GitHub repository. The settings come from `vercel.json`.
2. Add the three settings above under Settings > Environment Variables.
3. Deploy. After changing a setting, deploy again.
4. Add your domain under Settings > Domains, then update `VITE_SITE_URL`.

Vercel's free Hobby plan is for personal, non-commercial use, so check their terms before a real shop goes live on it.

The build writes one HTML file per page, so shared links show the right title and picture, and also makes `sitemap.xml` and `robots.txt`.

## Where things are

```
src/data/          products and categories
src/i18n/          all text, English and Bangla
src/config/        phone, address, demo bar
src/components/viewer/   3D scenes and labels
src/lib/           order, SEO, catalogue
apps-script/       Google Sheet order script
scripts/           sample models, page builder
```

## Credits

The 3D story, its motion curves and the leader-line labels are based on Auvane and the 3D Website Builder skill by MotionSites (github.com/Motionsites-AI), MIT License. Copyright (c) 2026 MotionSites. Full text in `THIRD_PARTY.md`.
