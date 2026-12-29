// After `vite build`: writes one HTML file per page, so WhatsApp, Facebook and Google
// see the right title, picture and text without running JavaScript. Also writes sitemap.xml and robots.txt.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'

const { paths, render, siteUrl } = await import(pathToFileURL('.ssr/entry-server.js').href)
const template = await readFile('dist/index.html', 'utf8')
const fill = (head, html, attr) => template
  .replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => head)
  .replace('<div id="root"><!--app--></div>', () => `<div id="root"${attr}>${html}</div>`)

for (const path of paths) {
  const { html, head } = render(path)
  const file = `dist${path === '/' ? '' : path}/index.html`
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, fill(head, html, ` data-path="${path}"`))
}
// Shell for /cart and unknown addresses (see the rewrite in vercel.json).
await writeFile('dist/app.html', fill('<title>Chatto Tech</title>\n    <meta data-seo name="robots" content="noindex">', '', ''))
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: /cart\n\nSitemap: ${siteUrl}/sitemap.xml\n`)
await rm('.ssr', { recursive: true })
console.log(`Prerendered ${paths.length} pages for ${siteUrl}`)
if (siteUrl.includes('localhost')) console.warn('VITE_SITE_URL is not set: SEO links point to localhost. Fine for local tests, not for launch.')
