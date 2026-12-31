import type { APIRoute } from 'astro'

export const prerender = false

// El sitemap vive en /sitemap.xml; esta ruta se conserva como redirección permanente.
export const GET: APIRoute = () =>
  new Response(null, {
    status: 301,
    headers: { Location: '/sitemap.xml', 'Cache-Control': 'public, max-age=86400' },
  })
