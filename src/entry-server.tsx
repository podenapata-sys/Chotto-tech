import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { App } from './App'
import { site } from './config/site'
import { getSeo, paths, seoTags } from './lib/seo'

export { paths }
export const siteUrl = site.url
export const render = (path: string) => ({
  html: renderToString(<StrictMode><StaticRouter location={path}><App /></StaticRouter></StrictMode>),
  head: seoTags(getSeo(path, 'en')),
})
