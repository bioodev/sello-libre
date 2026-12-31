import { createDB } from '@/db'
import { getActiveArtists, getPublishedReleases, getSettings } from '@/lib/catalog'
import { baseUrl, ccLicense, oneLine, safeMarkdown } from '@/lib/seo'
import { flag, envOf } from '@/lib/security'
import type { APIRoute } from 'astro'

export const prerender = false

// Convención llms.txt (https://llmstxt.org): resumen del sitio y enlaces a versiones Markdown.
export const GET: APIRoute = async ({ locals }) => {
  if (!locals.db) return new Response('Service unavailable', { status: 503 })
  const db = createDB(locals.db as any)
  const s = await getSettings(db)
  const base = baseUrl(s?.siteUrl)
  const name = s?.siteName || 'Sello Libre'
  const demo = flag(envOf(locals).DEMO_MODE)
  const [rels, arts] = await Promise.all([getPublishedReleases(db), getActiveArtists(db)])
  const summary = oneLine(s?.metaDescription || s?.description || 'Netlabel de música libre con catálogo abierto.')

  const out: string[] = [`# ${oneLine(name)}`, '', `> ${summary}`, '']
  out.push(
    `${oneLine(name)} es un netlabel: sitio web para publicar, escuchar y descargar música bajo licencias Creative Commons.`,
  )
  if (demo) {
    out.push(
      'Este sitio es una demostración técnica (portafolio): el catálogo es de ejemplo, con música Creative Commons de terceros, y no se indexa.',
    )
  }
  const attr = s?.catalogAttribution?.trim()
  if (attr) out.push(`Atribución del catálogo: ${safeMarkdown(attr)}${s?.catalogAttributionUrl ? ` (${s.catalogAttributionUrl})` : ''}.`)
  out.push('')

  out.push('## Lanzamientos', '')
  for (const r of rels) {
    const by = r.artists.map((a) => a.name).join(', ')
    out.push(`- [${oneLine(r.title)}${by ? ` — ${oneLine(by)}` : ''}](${base}/releases/${encodeURIComponent(r.slug)}.md)`)
  }
  out.push('', '## Artistas', '')
  for (const a of arts) out.push(`- [${oneLine(a.name)}](${base}/artists/${encodeURIComponent(a.slug)}.md)`)

  out.push(
    '',
    '## Páginas',
    '',
    `- [Inicio](${base}/)`,
    `- [Lanzamientos](${base}/releases)`,
    `- [Artistas](${base}/artists)`,
    `- [Acerca de](${base}/about)`,
    `- [Mapa del sitio](${base}/sitemap.xml)`,
    '',
    '## Notas',
    '',
    '- Cada lanzamiento declara su propia licencia Creative Commons (ver su página o su versión Markdown); respétala al reutilizar el contenido.',
    `- Versión Markdown de cualquier lanzamiento o artista: añade \`.md\` a la URL (\`${base}/releases/<slug>.md\`, \`${base}/artists/<slug>.md\`). En inglés: prefijo \`/en/\`.`,
    `- Todo el catálogo en un solo archivo: [llms-full.txt](${base}/llms-full.txt).`,
  )
  const lics = [...new Set(rels.map((r) => ccLicense(r.licenseUrl)?.label).filter(Boolean))]
  if (lics.length) out.push(`- Licencias presentes en el catálogo: ${lics.join(', ')}.`)

  return new Response(out.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
