import { createDB } from '@/db'
import { tracks, releases } from '@/db/schema'
import { eq, isNull } from 'drizzle-orm'
import type { APIRoute } from 'astro'

// Migrate tracks from archive.org fallback URL to R2
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const db = createDB(locals.db as any)
    const bucket = locals.bucket as R2Bucket

    const body = await request.json()
    const { releaseId, trackId, limit = 5 } = body

    // Find tracks that have fallbackUrl but no fileKeyR2
    let tracksToMigrate = await db
      .select({
        id: tracks.id,
        title: tracks.title,
        fallbackUrl: tracks.fallbackUrl,
        releaseId: tracks.releaseId,
      })
      .from(tracks)
      .where(isNull(tracks.fileKeyR2))
      .limit(Math.min(limit, 10)) // Max 10 at a time

    // Filter by specific release or track if provided
    if (releaseId) {
      tracksToMigrate = tracksToMigrate.filter(t => t.releaseId === releaseId)
    }
    if (trackId) {
      tracksToMigrate = tracksToMigrate.filter(t => t.id === trackId)
    }

    if (tracksToMigrate.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        migrated: 0,
        message: 'No tracks to migrate'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const results = []
    let migrated = 0
    let failed = 0

    for (const track of tracksToMigrate) {
      try {
        if (!track.fallbackUrl) {
          results.push({ id: track.id, error: 'No fallback URL' })
          failed++
          continue
        }

        // Download from archive.org
        const response = await fetch(track.fallbackUrl)
        if (!response.ok) {
          throw new Error(`Failed to fetch: ${response.statusText}`)
        }

        const audioData = await response.arrayBuffer()

        // Generate R2 key: tracks/{releaseId}/{trackId}.mp3
        const r2Key = `tracks/${track.releaseId}/${track.id}.mp3`

        // Upload to R2
        await bucket.put(r2Key, audioData, {
          httpMetadata: {
            contentType: 'audio/mpeg',
          },
        })

        // Update track with R2 key
        await db.update(tracks)
          .set({ fileKeyR2: r2Key })
          .where(eq(tracks.id, track.id))

        results.push({
          id: track.id,
          title: track.title,
          r2Key,
          size: audioData.byteLength
        })
        migrated++

      } catch (error) {
        results.push({
          id: track.id,
          title: track.title,
          error: String(error)
        })
        failed++
      }
    }

    return new Response(JSON.stringify({
      success: true,
      migrated,
      failed,
      results,
      message: `Migrated ${migrated} track(s) to R2${failed > 0 ? `, ${failed} failed` : ''}`
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Migration error:', error)
    return new Response(JSON.stringify({
      success: false,
      error: String(error)
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// GET returns status of pending migrations
export const GET: APIRoute = async ({ locals }) => {
  try {
    const db = createDB(locals.db as any)

    const [totalResult, pendingResult] = await Promise.all([
      db.select({ count: tracks.id }).from(tracks),
      db.select({ count: tracks.id }).from(tracks).where(isNull(tracks.fileKeyR2))
    ])

    const total = totalResult.length
    const pending = pendingResult.length
    const migrated = total - pending

    return new Response(JSON.stringify({
      total,
      migrated,
      pending,
      progress: total > 0 ? Math.round((migrated / total) * 100) : 0
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (error) {
    return new Response(JSON.stringify({
      error: String(error)
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
