/**
 * Consultas del catálogo público y generadores de Markdown (agentes de IA, llms.txt).
 * Solo contenido publicado: lanzamientos `published` sin borrar y artistas sin borrar.
 */
import { createDB } from '@/db'
import { artists, releases, releaseArtists, tracks, siteSettings } from '@/db/schema'
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import {
  absoluteUrl,
  baseUrl,
  ccLicense,
  clock,
  isoDate,
  localePath,
  oneLine,
  safeMarkdown,
  type Locale,
} from '@/lib/seo'

type DB = ReturnType<typeof createDB>

const published = and(eq(releases.status, 'published'), isNull(releases.deletedAt))

export async function getSettings(db: DB) {
  const rows = await db.select().from(siteSettings).limit(1)
  return rows[0]
}

/** Lanzamientos publicados con la lista de sus artistas (más recientes primero). */
export async function getPublishedReleases(db: DB) {
  const rows = await db.select().from(releases).where(published).orderBy(desc(releases.releaseDate))
  const links = await db
    .select({ releaseId: releaseArtists.releaseId, slug: artists.slug, name: artists.name })
    .from(releaseArtists)
    .innerJoin(artists, eq(releaseArtists.artistId, artists.id))
    .where(isNull(artists.deletedAt))
  return rows.map((r) => ({ ...r, artists: links.filter((l) => l.releaseId === r.id) }))
}

export async function getActiveArtists(db: DB) {
  return db.select().from(artists).where(isNull(artists.deletedAt)).orderBy(asc(artists.name))
}

export async function getPublishedRelease(db: DB, slug: string) {
  const rows = await db
    .select()
    .from(releases)
    .where(and(eq(releases.slug, slug), published))
    .limit(1)
  const release = rows[0]
  if (!release) return null
  const rel_artists = await db
    .select({ id: artists.id, slug: artists.slug, name: artists.name })
    .from(releaseArtists)
    .innerJoin(artists, eq(releaseArtists.artistId, artists.id))
    .where(and(eq(releaseArtists.releaseId, release.id), isNull(artists.deletedAt)))
  const rel_tracks = await db
    .select({ trackNumber: tracks.trackNumber, title: tracks.title, duration: tracks.duration })
    .from(tracks)
    .where(eq(tracks.releaseId, release.id))
    .orderBy(tracks.trackNumber)
  return { release, artists: rel_artists, tracks: rel_tracks }
}

export async function getActiveArtist(db: DB, slug: string) {
  const rows = await db
    .select()
    .from(artists)
    .where(and(eq(artists.slug, slug), isNull(artists.deletedAt)))
    .limit(1)
  const artist = rows[0]
  if (!artist) return null
  const artistReleases = await db
    .select({
      slug: releases.slug,
      title: releases.title,
      catalogNumber: releases.catalogNumber,
      releaseDate: releases.releaseDate,
      type: releases.type,
    })
    .from(releaseArtists)
    .innerJoin(releases, eq(releaseArtists.releaseId, releases.id))
    .where(and(eq(releaseArtists.artistId, artist.id), published))
    .orderBy(desc(releases.releaseDate))
  return { artist, releases: artistReleases }
}

type Settings = Awaited<ReturnType<typeof getSettings>>

const L = {
  es: {
    artists: 'Artistas',
    date: 'Fecha',
    catalog: 'Número de catálogo',
    type: 'Tipo',
    license: 'Licencia',
    tracks: 'Pistas',
    links: 'Enlaces',
    page: 'Página HTML',
    source: 'Fuente',
    releases: 'Lanzamientos',
    bio: 'Biografía',
    cover: 'Portada',
    attribution: 'Atribución del catálogo',
  },
  en: {
    artists: 'Artists',
    date: 'Date',
    catalog: 'Catalog number',
    type: 'Type',
    license: 'License',
    tracks: 'Tracks',
    links: 'Links',
    page: 'HTML page',
    source: 'Source',
    releases: 'Releases',
    bio: 'Biography',
    cover: 'Cover',
    attribution: 'Catalog attribution',
  },
} as const

function footer(s: Settings, locale: Locale): string {
  const text = s?.catalogAttribution?.trim()
  if (!text) return ''
  const url = absoluteUrl(s?.catalogAttributionUrl, s?.siteUrl ?? '')
  return `\n---\n\n${L[locale].attribution}: ${safeMarkdown(text)}${url ? ` (${url})` : ''}\n`
}

export function releaseMarkdown(
  data: NonNullable<Awaited<ReturnType<typeof getPublishedRelease>>>,
  s: Settings,
  locale: Locale,
): string {
  const t = L[locale]
  const base = baseUrl(s?.siteUrl)
  const { release, artists: arts, tracks: trs } = data
  const lic = ccLicense(release.licenseUrl)
  const out: string[] = [`# ${oneLine(release.title)}`, '']
  if (arts.length) out.push(`- ${t.artists}: ${arts.map((a) => oneLine(a.name)).join(', ')}`)
  const date = isoDate(release.releaseDate)
  if (date) out.push(`- ${t.date}: ${date}`)
  out.push(`- ${t.catalog}: ${release.catalogNumber}`)
  if (release.type) out.push(`- ${t.type}: ${release.type}`)
  if (lic) out.push(`- ${t.license}: ${lic.label} (${lic.url})`)
  const desc = safeMarkdown(release.descriptionMarkdown || release.description)
  if (desc) out.push('', desc)
  if (trs.length) {
    out.push('', `## ${t.tracks}`, '')
    for (const tr of trs) out.push(`${tr.trackNumber}. ${oneLine(tr.title)} (${clock(tr.duration)})`)
  }
  out.push('', `## ${t.links}`, '')
  out.push(`- ${t.page}: ${base}${localePath(`/releases/${encodeURIComponent(release.slug)}`, locale)}`)
  const cover = absoluteUrl(release.coverMediumUrl || release.coverUrl, base)
  if (cover) out.push(`- ${t.cover}: ${cover}`)
  if (s?.siteName) out.push(`- ${t.source}: ${oneLine(s.siteName)} (${base}/)`)
  return out.join('\n') + '\n' + footer(s, locale)
}

export function artistMarkdown(
  data: NonNullable<Awaited<ReturnType<typeof getActiveArtist>>>,
  s: Settings,
  locale: Locale,
): string {
  const t = L[locale]
  const base = baseUrl(s?.siteUrl)
  const { artist, releases: rels } = data
  const out: string[] = [`# ${oneLine(artist.name)}`, '']
  const bio = safeMarkdown(artist.bioMarkdown)
  if (bio) out.push(`## ${t.bio}`, '', bio, '')
  if (rels.length) {
    out.push(`## ${t.releases}`, '')
    for (const r of rels) {
      const d = isoDate(r.releaseDate)
      const href = `${base}${localePath(`/releases/${encodeURIComponent(r.slug)}.md`, locale)}`
      out.push(`- [${oneLine(r.title)}](${href}) (${r.catalogNumber}${d ? `, ${d}` : ''})`)
    }
    out.push('')
  }
  out.push(`## ${t.links}`, '')
  out.push(`- ${t.page}: ${base}${localePath(`/artists/${encodeURIComponent(artist.slug)}`, locale)}`)
  const img = absoluteUrl(artist.imageUrl, base)
  if (img) out.push(`- ${t.cover}: ${img}`)
  if (s?.siteName) out.push(`- ${t.source}: ${oneLine(s.siteName)} (${base}/)`)
  return out.join('\n') + '\n' + footer(s, locale)
}

/** Respuesta Markdown con caché corta; el middleware añade el resto de cabeceras. */
export function markdownResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store',
    },
  })
}

/** Rutas `[slug].md` (es y en): lanzamiento o artista en Markdown; 404 si no está publicado. */
export function mdEndpoint(kind: 'release' | 'artist', locale: Locale) {
  return async ({ params, locals }: { params: { slug?: string }; locals: any }) => {
    const slug = params.slug
    if (!slug || !locals.db) return markdownResponse('# 404\n', 404)
    const db = createDB(locals.db)
    const s = await getSettings(db)
    if (kind === 'release') {
      const data = await getPublishedRelease(db, slug)
      return data ? markdownResponse(releaseMarkdown(data, s, locale)) : markdownResponse('# 404\n', 404)
    }
    const data = await getActiveArtist(db, slug)
    return data ? markdownResponse(artistMarkdown(data, s, locale)) : markdownResponse('# 404\n', 404)
  }
}
