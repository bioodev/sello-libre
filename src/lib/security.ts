/**
 * Utilidades de seguridad compartidas (servidor y cliente).
 * Sin dependencias de Node para que funcionen en Workers.
 */

export function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })
}

/** Variable de entorno de Cloudflare (locals.runtime.env) o Node (dev). */
export function envOf(locals: unknown): Record<string, any> {
  return ((locals as any)?.runtime?.env as Record<string, any>) ?? {}
}

/** Solo el valor exacto "true" activa la bandera. */
export function flag(value: unknown): boolean {
  return value === true || value === 'true'
}

/** Devuelve la URL solo si es http(s); si no (javascript:, data:, ...), null. */
export function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const v = value.trim()
  if (!v) return null
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

/** Escapa texto para insertarlo en HTML (innerHTML, atributos). */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Serializa JSON para incrustarlo en <script> sin poder cerrar la etiqueta. */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/** Hosts desde los que se permite traer imágenes o audio de respaldo. */
export const DEFAULT_REMOTE_HOSTS = [
  'archive.org', // y subdominios (ia800000.us.archive.org, ...)
  'ytimg.com', // i.ytimg.com
  'img.youtube.com',
]

export function allowedRemoteHosts(env?: Record<string, any>): string[] {
  const extra =
    typeof env?.REMOTE_ASSET_HOSTS === 'string'
      ? env.REMOTE_ASSET_HOSTS.split(',').map((h: string) => h.trim().toLowerCase()).filter(Boolean)
      : []
  return [...DEFAULT_REMOTE_HOSTS, ...extra]
}

/** https y host igual a uno permitido o subdominio suyo. */
export function isAllowedRemoteUrl(url: URL, hosts: string[]): boolean {
  if (url.protocol !== 'https:') return false
  if (url.username || url.password) return false
  if (url.port && url.port !== '443') return false
  const host = url.hostname.toLowerCase()
  return hosts.some((h) => host === h || host.endsWith(`.${h}`))
}

/**
 * fetch que solo sigue redirecciones hacia hosts permitidos (máx. 3).
 * Devuelve null si algún salto no está permitido.
 */
export async function fetchAllowed(
  input: string,
  hosts: string[],
  init: RequestInit = {},
): Promise<Response | null> {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    return null
  }
  for (let hop = 0; hop <= 3; hop++) {
    if (!isAllowedRemoteUrl(url, hosts)) return null
    const res = await fetch(url.toString(), { ...init, redirect: 'manual' })
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('Location')
      if (!loc) return null
      try {
        url = new URL(loc, url)
      } catch {
        return null
      }
      continue
    }
    return res
  }
  return null
}

/** Clave de R2 aceptable: sin traversal, sin barras iniciales ni caracteres de control. */
export function isSafeObjectKey(key: string): boolean {
  if (!key || key.length > 512) return false
  if (key.startsWith('/') || key.includes('\\') || key.includes('\0')) return false
  if (/[\u0000-\u001f]/.test(key)) return false
  return !key.split('/').some((seg) => seg === '..' || seg === '.')
}

export const SAFE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif']

export const AUDIO_TYPES: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
  'audio/aac': 'aac',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/webm': 'webm',
}

export const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

/** Content-Type base (sin parámetros), en minúsculas. */
export function baseType(value: string | null | undefined): string {
  return (value ?? '').split(';')[0].trim().toLowerCase()
}

/**
 * Cabeceras seguras para servir un objeto: solo imagen raster y audio van "inline";
 * cualquier otro tipo (HTML, SVG, ...) se fuerza a descarga como octet-stream.
 */
export function safeServeHeaders(storedType: string | null | undefined, fileName = 'download'): Headers {
  const type = baseType(storedType)
  const headers = new Headers()
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox")
  if (SAFE_IMAGE_TYPES.includes(type) || type in AUDIO_TYPES) {
    headers.set('Content-Type', type)
  } else {
    headers.set('Content-Type', 'application/octet-stream')
    headers.set('Content-Disposition', `attachment; filename="${fileName.replace(/[^\w.-]/g, '_')}"`)
  }
  return headers
}

/** true si la petición que modifica estado viene de otro origen (CSRF). */
export function isCrossSiteWrite(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site) return !(site === 'same-origin' || site === 'none')
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      return new URL(origin).origin !== new URL(request.url).origin
    } catch {
      return true
    }
  }
  // Sin Origin ni Sec-Fetch-Site no es un navegador moderno (curl, scripts): no hay riesgo CSRF.
  return false
}
