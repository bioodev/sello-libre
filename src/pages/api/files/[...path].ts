import type { APIRoute } from 'astro'
import { PRIVATE_CACHE, hasAudioPrefix, isPublishedAudioKey } from '@/lib/audio-access'
import { baseType, isSafeObjectKey, safeServeHeaders } from '@/lib/security'

/**
 * Sirve archivos de R2 (portadas, imágenes, audio).
 *
 * Seguridad:
 * - El audio sin publicar solo se entrega a admin (ver lib/audio-access).
 * - Clave validada (sin `..`, sin barras iniciales ni caracteres de control).
 * - Solo imagen raster y audio se sirven inline con su tipo; cualquier otro tipo guardado
 *   (HTML, SVG, ...) sale como application/octet-stream con Content-Disposition: attachment.
 * - Siempre `X-Content-Type-Options: nosniff` y CSP `default-src 'none'; sandbox`.
 */
export const GET: APIRoute = async ({ params, locals, request }) => {
  const path = params.path

  if (!path || !isSafeObjectKey(path)) {
    return new Response('Not found', { status: 404 })
  }

  const bucket = locals.bucket
  if (!bucket) {
    return new Response('Storage not configured', { status: 500 })
  }

  try {
    const object = await bucket.get(path)

    if (!object) {
      return new Response('File not found', { status: 404 })
    }

    const storedType = baseType(object.httpMetadata?.contentType)
    // Audio por prefijo o por tipo; se responde igual que si no existiera
    let isPrivate = false
    if (hasAudioPrefix(path) || storedType.startsWith('audio/')) {
      isPrivate = !(await isPublishedAudioKey(locals.db, path))
      if (isPrivate && locals.user?.role !== 'admin') {
        return new Response('File not found', { status: 404 })
      }
    }

    const headers = safeServeHeaders(storedType, path.split('/').pop() || 'download')
    const servedType = baseType(headers.get('Content-Type'))
    headers.set('ETag', object.httpEtag)

    if (isPrivate) {
      headers.set('Cache-Control', PRIVATE_CACHE)
    } else if (servedType.startsWith('image/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    } else if (servedType.startsWith('audio/')) {
      headers.set('Cache-Control', 'public, max-age=604800')
    } else {
      headers.set('Cache-Control', 'public, max-age=3600')
    }

    if (servedType.startsWith('audio/')) {
      headers.set('Accept-Ranges', 'bytes')

      const range = request.headers.get('Range')
      const rangeMatch = range?.match(/^bytes=(\d+)-(\d+)?$/)
      if (rangeMatch) {
        const start = parseInt(rangeMatch[1], 10)
        const end = Math.min(rangeMatch[2] ? parseInt(rangeMatch[2], 10) : object.size - 1, object.size - 1)

        if (start >= object.size || end < start) {
          headers.set('Content-Range', `bytes */${object.size}`)
          return new Response(null, { status: 416, headers })
        }

        const rangedObject = await bucket.get(path, {
          range: { offset: start, length: end - start + 1 },
        })

        if (rangedObject) {
          headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`)
          headers.set('Content-Length', String(end - start + 1))
          return new Response(rangedObject.body, { status: 206, headers })
        }
      }
    }

    return new Response(object.body, { headers })
  } catch (error) {
    console.error('Error serving file:', error)
    return new Response('Internal server error', { status: 500 })
  }
}
