/**
 * Utilidades de SEO compartidas por Layout, sitemap, llms.txt y las versiones Markdown.
 * Sin dependencias de Node (corre en Workers).
 */

export type Locale = 'es' | 'en'

/** URL base sin barra final. */
export function baseUrl(siteUrl: string | null | undefined): string {
  return (siteUrl || 'https://localhost:8788').replace(/\/+$/, '')
}

/** Ruta localizada: `/releases/x` en es, `/en/releases/x` en en. */
export function localePath(path: string, locale: Locale): string {
  if (locale === 'es') return path
  return path === '/' ? '/en' : `/en${path}`
}

/** URL absoluta a partir de una ruta o URL relativa; null si no es http(s) válida. */
export function absoluteUrl(url: string | null | undefined, siteUrl: string): string | null {
  if (!url) return null
  try {
    const u = new URL(url, `${baseUrl(siteUrl)}/`)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

/** Usuario de X/Twitter (`@usuario`) derivado de una URL x.com / twitter.com; null si no aplica. */
export function twitterHandle(url: string | null | undefined): string | null {
  if (!url) return null
  const v = url.trim()
  if (/^@[A-Za-z0-9_]{1,15}$/.test(v)) return v
  try {
    const u = new URL(v)
    if (!/^(www\.|mobile\.)?(x|twitter)\.com$/i.test(u.hostname)) return null
    const name = u.pathname.split('/').filter(Boolean)[0]
    return name && /^[A-Za-z0-9_]{1,15}$/.test(name) ? `@${name}` : null
  } catch {
    return null
  }
}

/** Licencia Creative Commons a partir de su URL (solo https://creativecommons.org). */
export function ccLicense(url: string | null | undefined): { url: string; label: string } | null {
  if (!url) return null
  const m = url.match(/^https:\/\/creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)\/(\d\.\d)\/?/i)
  if (!m) return null
  const label = m[1] === 'publicdomain' ? `CC0 ${m[3]}` : `CC ${m[2].toUpperCase()} ${m[3]}`
  return { url, label }
}

/** Duración en segundos a ISO 8601 (`PT3M25S`); null si no hay dato. */
export function isoDuration(seconds: number | null | undefined): string | null {
  if (!seconds || seconds <= 0) return null
  const s = Math.round(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${sec || (!h && !m) ? `${sec}S` : ''}`
}

/** `m:ss` para mostrar. */
export function clock(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '--:--'
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

/** Fecha ISO (YYYY-MM-DD) desde un timestamp en segundos. */
export function isoDate(ts: number | null | undefined): string | undefined {
  if (!ts) return undefined
  const d = new Date(Number(ts) * 1000)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().split('T')[0]
}

/** Miniatura de archive.org derivada de https://archive.org/download/<id>/... */
export function archiveCover(url: string | null | undefined): string | null {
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

export interface OgImage {
  url: string
  width?: number
  height?: number
}

/**
 * Portada para Open Graph: 800 px propia > 400 px propia > archive.org > original (si es raster).
 * Devuelve null si no hay nada utilizable (se usa la imagen por defecto).
 */
export function coverOgImage(
  r: { coverMediumUrl?: string | null; coverThumbUrl?: string | null; coverUrl?: string | null },
  siteUrl: string,
): OgImage | null {
  const medium = absoluteUrl(r.coverMediumUrl, siteUrl)
  if (medium) return { url: medium, width: 800, height: 800 }
  const thumb = absoluteUrl(r.coverThumbUrl, siteUrl)
  if (thumb) return { url: thumb, width: 400, height: 400 }
  const arch = archiveCover(r.coverUrl)
  if (arch) return { url: arch }
  const orig = absoluteUrl(r.coverUrl, siteUrl)
  if (orig && !/\.svg(\?|$)/i.test(orig)) return { url: orig }
  return null
}

/** Quita HTML crudo del Markdown y neutraliza enlaces `javascript:`/`data:`/`vbscript:`. */
export function safeMarkdown(md: string | null | undefined): string {
  if (!md) return ''
  return md
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/\]\(\s*(?:javascript|data|vbscript):[^)]*\)/gi, '](#)')
    .replace(/\r\n/g, '\n')
    .trim()
}

/** Escapa texto para XML. */
export function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Texto en una sola línea para listas Markdown (títulos, nombres). */
export function oneLine(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([\[\]])/g, '\\$1')
    .trim()
}
