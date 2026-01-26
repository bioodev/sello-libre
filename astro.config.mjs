import { defineConfig } from 'astro/config'
// Forced restart check
import react from '@astrojs/react'
import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'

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
  integrations: [react()],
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
  experimental: {
    clientPrerender: true
  },
  image: {
    service: { entrypoint: "astro/assets/services/sharp", config: {} }
  }
})
