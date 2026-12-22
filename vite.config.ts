import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { DEFAULT_TILE_URL, tileOrigin } from './src/lib/tileUrl.ts'

// The first tiles are the largest paint on the map page; connecting to their server while the JS downloads gets them sooner.
function preconnectTiles(tileUrl: string): Plugin {
  const origin = tileOrigin(tileUrl)
  return {
    name: 'preconnect-tiles',
    transformIndexHtml: () =>
      origin ? [{ tag: 'link', attrs: { rel: 'preconnect', href: origin }, injectTo: 'head' }] : [],
  }
}

export default defineConfig(({ mode }) => {
  const tileUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_TILE_URL ?? DEFAULT_TILE_URL
  return {
    plugins: [react(), tailwindcss(), preconnectTiles(tileUrl)],
  }
})
