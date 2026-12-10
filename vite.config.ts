import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createNearbyHandler } from './server/nearby'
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

/** Serves POST /api/nearby: reads location wishes in the buyer's notes and finds the matching places (server-side keys). */
function nearbyApi(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const handler = createNearbyHandler({
    OPENROUTER_API_KEY: env.OPENROUTER_API_KEY,
    OPENROUTER_MODEL: env.OPENROUTER_MODEL,
    GOOGLE_MAPS_API_KEY: env.GOOGLE_MAPS_API_KEY || env.GOOGLE_PLACES_API_KEY,
  })
  return {
    name: 'nearby-api',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), whyApi(mode), nearbyApi(mode)],
}))
