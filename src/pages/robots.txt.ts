import { createDB } from '@/db'
import { getSettings } from '@/lib/catalog'
import { baseUrl } from '@/lib/seo'
import type { APIRoute } from 'astro'

export const prerender = false

// robots.txt dinámico (sustituye al estático de public/). Con DEMO_MODE el noindex va por la
// cabecera X-Robots-Tag (middleware): los rastreadores deben poder leerla, así que se permite todo.
export const GET: APIRoute = async ({ locals }) => {
  const s = locals.db ? await getSettings(createDB(locals.db as any)) : undefined
  const body = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /en/admin/
Disallow: /artist/
Disallow: /login
Disallow: /register-artist
Disallow: /api/
# Portadas e imágenes (Open Graph, buscadores de imágenes)
Allow: /api/files/
Allow: /api/image/

Sitemap: ${baseUrl(s?.siteUrl)}/sitemap.xml
`
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
