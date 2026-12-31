import { createDB } from '@/db'
import { getPublishedRelease, getPublishedReleases, getSettings, releaseMarkdown } from '@/lib/catalog'
import type { APIRoute } from 'astro'

export const prerender = false

// Catálogo completo en Markdown (lanzamientos publicados concatenados), con tope de tamaño.
const MAX_RELEASES = 100
const MAX_BYTES = 400_000

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.db) return new Response('Service unavailable', { status: 503 })
  const db = createDB(locals.db as any)
  const s = await getSettings(db)
  const rels = (await getPublishedReleases(db)).slice(0, MAX_RELEASES)
  const chunks: string[] = []
  let size = 0
  for (const r of rels) {
    const data = await getPublishedRelease(db, r.slug)
    if (!data) continue
    const md = releaseMarkdown(data, { ...s, catalogAttribution: null } as any, 'es')
    if (size + md.length > MAX_BYTES) {
      chunks.push('<!-- Contenido truncado por tamaño; ver /llms.txt para el resto -->')
      break
    }
    chunks.push(md)
    size += md.length
  }
  const attr = s?.catalogAttribution?.trim()
  const tail = attr ? `\n---\n\nAtribución del catálogo: ${attr}${s?.catalogAttributionUrl ? ` (${s.catalogAttributionUrl})` : ''}\n` : ''
  return new Response(chunks.join('\n---\n\n') + tail, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
