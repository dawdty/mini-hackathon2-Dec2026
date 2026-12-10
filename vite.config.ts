import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createWhyHandler } from './server/why'

/** Serves POST /api/why server-side so the OpenRouter key never reaches the browser bundle. */
function whyApi(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const handler = createWhyHandler({
    OPENROUTER_API_KEY: env.OPENROUTER_API_KEY,
    OPENROUTER_MODEL: env.OPENROUTER_MODEL,
  })
  return {
    name: 'why-api',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), whyApi(mode)],
}))
