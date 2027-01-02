import { createDB } from '@/db'
import { tracks, releases } from '@/db/schema'
import { and, eq, isNull } from 'drizzle-orm'
import type { APIRoute } from 'astro'
import { PRIVATE_CACHE, hasAudioPrefix, isPublishedAudioKey } from '@/lib/audio-access'
import { AUDIO_TYPES, allowedRemoteHosts, baseType, envOf, fetchAllowed, isSafeObjectKey } from '@/lib/security'

// Stream audio with R2 primary, archive.org fallback.
// La clave "directa" de R2 solo admite los prefijos que genera la app para audio.
// Sin publicar, solo para admin (ver lib/audio-access).

function audioHeaders(contentType: string | null | undefined, cache: string): Headers {
  const type = baseType(contentType)
  const headers = new Headers()
  // Nunca se refleja un tipo no audio: evita servir HTML/SVG desde el mismo origen
  headers.set('Content-Type', type in AUDIO_TYPES ? type : 'audio/mpeg')
  headers.set('Cache-Control', cache)
  headers.set('Accept-Ranges', 'bytes')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox")
  return headers
}

export const GET: APIRoute = async ({ params, locals, request }) => {
  const key = params.key ?? ''

  if (!key) return new Response('Not Found', { status: 404 })

  if (!/^\d+$/.test(key)) {
    // Acceso directo por clave de R2 (compatibilidad): solo audio bajo prefijos conocidos
    if (!isSafeObjectKey(key) || !hasAudioPrefix(key)) {
      return new Response('Not Found', { status: 404 })
    }
    const isPublic = await isPublishedAudioKey(locals.db, key)
    if (!isPublic && locals.user?.role !== 'admin') return new Response('Not Found', { status: 404 })
    const object = await locals.bucket.get(key)
    if (!object) return new Response('Not Found', { status: 404 })
    return new Response(object.body, {
      headers: audioHeaders(
        object.httpMetadata?.contentType,
        isPublic ? 'public, max-age=31536000, immutable' : PRIVATE_CACHE,
      ),
    })
  }

  const trackId = parseInt(key, 10)
  const db = createDB(locals.db as any)

  // Solo pistas de lanzamientos publicados y no borrados (los admin pueden oír borradores)
  const isAdmin = locals.user?.role === 'admin'
  const [track] = await db
    .select({
      id: tracks.id,
      fileKeyR2: tracks.fileKeyR2,
      fallbackUrl: tracks.fallbackUrl,
      status: releases.status,
      deletedAt: releases.deletedAt,
    })
    .from(tracks)
    .innerJoin(releases, eq(tracks.releaseId, releases.id))
    .where(
      isAdmin
        ? eq(tracks.id, trackId)
        : and(eq(tracks.id, trackId), eq(releases.status, 'published'), isNull(releases.deletedAt)),
    )
    .limit(1)

  if (!track) {
    return new Response('Track not found', { status: 404 })
  }

  const isPublic = track.status === 'published' && track.deletedAt == null

  if (track.fileKeyR2 && isSafeObjectKey(track.fileKeyR2)) {
    try {
      const object = await locals.bucket.get(track.fileKeyR2)
      if (object) {
        return new Response(object.body, {
          headers: audioHeaders(
            object.httpMetadata?.contentType,
            isPublic ? 'public, max-age=31536000, immutable' : PRIVATE_CACHE,
          ),
        })
      }
    } catch (error) {
      console.error(`R2 fetch failed for track ${trackId}, trying fallback:`, error)
    }
  }

  // Respaldo: solo https hacia hosts permitidos (archive.org y subdominios), redirecciones validadas
  if (track.fallbackUrl) {
    try {
      const response = await fetchAllowed(track.fallbackUrl, allowedRemoteHosts(envOf(locals)), {
        headers: request.headers.get('Range') ? { Range: request.headers.get('Range')! } : {},
      })

      if (response && (response.ok || response.status === 206)) {
        const headers = audioHeaders(response.headers.get('Content-Type'), isPublic ? 'public, max-age=86400' : PRIVATE_CACHE)
        for (const h of ['Content-Range', 'Content-Length']) {
          const v = response.headers.get(h)
          if (v) headers.set(h, v)
        }
        return new Response(response.body, { status: response.status, headers })
      }
      console.error(`Fallback rejected or failed for track ${trackId}`)
    } catch (error) {
      console.error(`Fallback fetch failed for track ${trackId}:`, error)
    }
  }

  return new Response('Audio not available', { status: 503 })
}
