import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL
  const siteUrl = (env.VITE_SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:5173')).replace(/\/+$/, '')
  return {
    plugins: [react(), tailwindcss()],
    define: { __SITE_URL__: JSON.stringify(siteUrl) },
    // The 3D libraries are big, but they are lazy chunks that never block the page.
    build: { chunkSizeWarningLimit: 1100 },
  }
})
