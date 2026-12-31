/** Selección de fuentes de portada (compartida por CoverImage.astro y el preload de la home). */
export interface CoverLike {
  coverUrl?: string | null
  coverThumbUrl?: string | null
  coverMediumUrl?: string | null
}

/** Miniatura de archive.org (https://archive.org/download/<id>/...) -> https://archive.org/services/img/<id> */
export function archiveThumb(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    if (u.hostname !== 'archive.org' && !u.hostname.endsWith('.archive.org')) return null
    const m = u.pathname.match(/^\/download\/([^/]+)\//)
    return m ? `https://archive.org/services/img/${m[1]}` : null
  } catch {
    return null
  }
}

/**
 * Orden de respaldo: miniatura 400 > 800 > miniatura de archive.org (180 px) > original > placeholder.
 * `variant` 'medium' prefiere la de 800 px.
 */
export function coverSources(c: CoverLike, variant: 'thumb' | 'medium' = 'thumb', placeholder = '/placeholder-cover.svg') {
  const thumb = c.coverThumbUrl ?? null
  const medium = c.coverMediumUrl ?? null
  const own = variant === 'medium' ? (medium ?? thumb) : (thumb ?? medium)
  const src = own ?? archiveThumb(c.coverUrl) ?? c.coverUrl ?? placeholder
  const srcset = thumb && medium ? `${thumb} 400w, ${medium} 800w` : undefined
  const dim = own === thumb && own ? 400 : own ? 800 : 400
  return { src, srcset, dim }
}
