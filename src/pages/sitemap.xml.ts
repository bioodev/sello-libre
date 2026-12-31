import { createDB } from '@/db'
import { getActiveArtists, getPublishedReleases, getSettings } from '@/lib/catalog'
import { baseUrl, isoDate, localePath, xmlEscape } from '@/lib/seo'
import type { APIRoute } from 'astro'

export const prerender = false

// Sitemap con alternates es/en (xhtml:link). Solo contenido publicado: lanzamientos `published`
// sin borrar y artistas sin borrar.
export const GET: APIRoute = async ({ locals }) => {
  if (!locals.db) return new Response('Service unavailable', { status: 503 })
  const db = createDB(locals.db as any)
  const base = baseUrl((await getSettings(db))?.siteUrl)
  const [rels, arts] = await Promise.all([getPublishedReleases(db), getActiveArtists(db)])

  const entry = (path: string, lastmod?: number | null, changefreq = 'weekly', priority = '0.7') => {
    const es = xmlEscape(`${base}${localePath(path, 'es')}`)
    const en = xmlEscape(`${base}${localePath(path, 'en')}`)
    const mod = isoDate(lastmod)
    const links = `    <xhtml:link rel="alternate" hreflang="es" href="${es}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${es}"/>`
    return [es, en]
      .map(
        (loc) => `  <url>
    <loc>${loc}</loc>${mod ? `\n    <lastmod>${mod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${links}
  </url>`,
      )
      .join('\n')
  }

  const parts = [
    entry('/', null, 'weekly', '1.0'),
    entry('/releases', null, 'weekly', '0.9'),
    entry('/artists', null, 'weekly', '0.9'),
    entry('/about', null, 'monthly', '0.5'),
    ...rels.map((r) => entry(`/releases/${encodeURIComponent(r.slug)}`, r.updatedAt, 'monthly', '0.7')),
    ...arts.map((a) => entry(`/artists/${encodeURIComponent(a.slug)}`, a.updatedAt, 'monthly', '0.6')),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${parts.join('\n')}
</urlset>
`
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
