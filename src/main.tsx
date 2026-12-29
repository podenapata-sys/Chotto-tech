import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import './index.css'

const root = document.getElementById('root')!
const app = <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>
// Prerendered pages carry their path. Any other address starts from an empty page.
if (root.dataset.path === (location.pathname.replace(/\/+$/, '') || '/')) hydrateRoot(root, app)
else {
  root.replaceChildren()
  createRoot(root).render(app)
}
