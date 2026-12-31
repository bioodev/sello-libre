import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'
import { execSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'

// Versión del service worker por build: reemplaza __BUILD_ID__ en dist/sw.js por el commit corto y
// la hora del build. Así cada despliegue cambia sw.js (el navegador detecta la actualización) y el
// SW nuevo borra las cachés anteriores al activarse, sin tener que renombrar CACHE_NAME a mano.
function swBuildId() {
  return {
    name: 'sw-build-id',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let commit = process.env.CF_PAGES_COMMIT_SHA?.slice(0, 7) || 'local'
        try {
          commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
        } catch {}
        const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 13)
        const id = `${commit}-${stamp}`
        const file = new URL('sw.js', dir)
        try {
          const src = await readFile(file, 'utf8')
          if (!src.includes('__BUILD_ID__')) return logger.warn('sw.js sin marcador __BUILD_ID__')
          await writeFile(file, src.replaceAll('__BUILD_ID__', id))
          logger.info(`service worker: caché sello-libre-${id}`)
        } catch (e) {
          logger.warn(`no se pudo versionar sw.js: ${e?.message ?? e}`)
        }
      },
    },
  }
}

export default defineConfig({
  // Site URL is set dynamically from database (site_settings table)
  // This fallback is only used during build time, not at runtime
  site: 'https://localhost:8788',
  output: 'server',
  adapter: cloudflare({
    mode: 'directory',
    image: {
      service: 'compile'
    }
  }),
  integrations: [react(), swBuildId()],
  vite: {
    plugins: [tailwindcss()],
  },
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: {
      prefixDefaultLocale: false
    }
  },
  // Precarga al pasar el ratón (hover); se excluyen /admin, /login, /api y descargas con data-astro-prefetch="false"
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover'
  },
  experimental: {
    clientPrerender: true
  },
  image: {
    service: { entrypoint: "astro/assets/services/sharp", config: {} }
  }
})
