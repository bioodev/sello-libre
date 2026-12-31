import type { APIRoute } from 'astro'
import {
  SAFE_IMAGE_TYPES,
  allowedRemoteHosts,
  baseType,
  envOf,
  fetchAllowed,
  isSafeObjectKey,
} from '@/lib/security'

// Proxy de imágenes con caché.
//   /api/image/r2/<clave>            imagen guardada en R2
//   /api/image/https://host/ruta.jpg imagen externa (solo hosts de la lista blanca)
//
// Controles: https únicamente; hosts permitidos (archive.org y subdominios, ytimg.com, y los de
// REMOTE_ASSET_HOSTS); redirecciones solo hacia hosts permitidos; máx. 10 MB; solo
// image/jpeg|png|gif|webp|avif (nunca SVG); nosniff y CSP sandbox.
const MAX_BYTES = 10 * 1024 * 1024

function imageHeaders(type: string, cache: string): Headers {
  const headers = new Headers()
  headers.set('Content-Type', type)
  headers.set('Cache-Control', cache)
  headers.set('Vary', 'Accept-Encoding')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox")
  return headers
}

function limitStream(body: ReadableStream<Uint8Array>, max: number): ReadableStream<Uint8Array> {
  let seen = 0
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        seen += chunk.byteLength
        if (seen > max) {
          controller.error(new Error('Image too large'))
          return
        }
        controller.enqueue(chunk)
      },
    }),
  )
}

export const GET: APIRoute = async ({ params, locals, url }) => {
  const path = params.path

  if (!path) {
    return new Response('Image path required', { status: 400 })
  }

  if (path.startsWith('r2/')) {
    const r2Key = path.slice(3)
    if (!isSafeObjectKey(r2Key)) return new Response('Image not found', { status: 404 })

    try {
      const object = await locals.bucket.get(r2Key)
      if (!object) return new Response('Image not found', { status: 404 })

      const type = baseType(object.httpMetadata?.contentType)
      if (!SAFE_IMAGE_TYPES.includes(type)) return new Response('Not an image', { status: 415 })

      return new Response(object.body, { headers: imageHeaders(type, 'public, max-age=31536000, immutable') })
    } catch (error) {
      console.error('R2 image fetch error:', error)
      return new Response('Error fetching image', { status: 500 })
    }
  }

  // URL externa. Astro/Cloudflare pueden colapsar "https://" en "https:/": se restituye.
  // Se toma de la URL cruda para conservar la query string (?a=b) de la imagen.
  const rawTail = url.pathname.replace(/^\/api\/image\//, '') + url.search
  let decoded = rawTail
  try {
    decoded = decodeURIComponent(rawTail)
  } catch {
    return new Response('Invalid URL', { status: 400 })
  }
  const target = decoded.replace(/^https?:\/(?!\/)/i, (m) => `${m}/`)

  if (!/^https:\/\//i.test(target)) {
    return new Response('Only https image URLs are allowed', { status: 400 })
  }

  try {
    const response = await fetchAllowed(target, allowedRemoteHosts(envOf(locals)), {
      headers: { 'User-Agent': 'SelloLibre/1.0', Accept: 'image/*' },
    })

    if (!response) return new Response('Host not allowed', { status: 403 })
    if (!response.ok || !response.body) return new Response('Image not found', { status: 404 })

    const type = baseType(response.headers.get('Content-Type'))
    if (!SAFE_IMAGE_TYPES.includes(type)) {
      return new Response('Not an allowed image type', { status: 415 })
    }

    const declared = Number(response.headers.get('Content-Length') ?? 0)
    if (declared > MAX_BYTES) return new Response('Image too large', { status: 413 })

    return new Response(limitStream(response.body, MAX_BYTES), {
      headers: imageHeaders(type, 'public, max-age=604800'),
    })
  } catch (error) {
    console.error('Image proxy error:', error)
    return new Response('Error fetching image', { status: 500 })
  }
}
