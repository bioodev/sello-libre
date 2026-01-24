import { createDB } from '@/db'
import { tracks } from '@/db/schema'
import { eq } from 'drizzle-orm'
import type { APIRoute } from 'astro'

// Stream audio with R2 primary, archive.org fallback
export const GET: APIRoute = async ({ params, locals, request }) => {
  const { key } = params

  // Key can be either:
  // 1. R2 key (tracks/{releaseId}/{trackId}.mp3) - direct R2 access
  // 2. Track ID (numeric) - lookup in DB for R2 or fallback URL

  // Try parsing as track ID first
  const trackId = parseInt(key)

  if (isNaN(trackId)) {
    // Direct R2 key access (legacy support)
    const object = await locals.bucket.get(key)

    if (!object) {
      return new Response('Not Found', { status: 404 })
    }

    const headers = new Headers()
    headers.set('Content-Type', object.httpMetadata?.contentType || 'audio/mpeg')
    headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    headers.set('Accept-Ranges', 'bytes')

    return new Response(object.body, { headers })
  }

  // Track ID lookup - get R2 key or fallback URL
  const db = createDB(locals.db as any)
  const [track] = await db
    .select()
    .from(tracks)
    .where(eq(tracks.id, trackId))
    .limit(1)

  if (!track) {
    return new Response('Track not found', { status: 404 })
  }

  // Try R2 first if we have a key
  if (track.fileKeyR2) {
    try {
      const object = await locals.bucket.get(track.fileKeyR2)

      if (object) {
        const headers = new Headers()
        headers.set('Content-Type', object.httpMetadata?.contentType || 'audio/mpeg')
        headers.set('Cache-Control', 'public, max-age=31536000, immutable')
        headers.set('Accept-Ranges', 'bytes')

        return new Response(object.body, { headers })
      }
    } catch (error) {
      console.error(`R2 fetch failed for track ${trackId}, trying fallback:`, error)
    }
  }

  // Fallback to archive.org URL
  if (track.fallbackUrl) {
    try {
      const response = await fetch(track.fallbackUrl)

      if (!response.ok) {
        throw new Error(`Fallback returned ${response.status}`)
      }

      // Stream the fallback response
      const headers = new Headers()
      headers.set('Content-Type', response.headers.get('Content-Type') || 'audio/mpeg')
      headers.set('Cache-Control', 'public, max-age=86400') // Shorter cache for fallback

      // Proxy the response body
      return new Response(response.body, { headers })
    } catch (error) {
      console.error(`Fallback fetch failed for track ${trackId}:`, error)
    }
  }

  // No source available
  return new Response('Audio not available', { status: 503 })
}
