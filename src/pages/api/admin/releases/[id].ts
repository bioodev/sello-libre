import { createDB } from '@/db'
import { releases, releaseArtists, tracks } from '@/db/schema'
import { eq, sql } from 'drizzle-orm'
import type { APIRoute } from 'astro'

// PUT - Update release
export const PUT: APIRoute = async ({ request, locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  try {
    const db = createDB(locals.db as any)
    const body = await request.json()

    const {
      id,
      title,
      slug,
      catalogNumber,
      type,
      status,
      releaseDate,
      descriptionMarkdown,
      artistId,
      coverUrl,
      tracks: tracksData,
    } = body

    // Check if release exists
    const existing = await db
      .select()
      .from(releases)
      .where(eq(releases.id, Number(id)))
      .limit(1)

    if (existing.length === 0) {
      return new Response(JSON.stringify({ message: 'Release not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const releaseDateTimestamp = releaseDate ? new Date(releaseDate).getTime() / 1000 : undefined

    // Update release
    await db.update(releases)
      .set({
        title,
        slug,
        catalogNumber,
        type,
        status,
        releaseDate: releaseDateTimestamp,
        descriptionMarkdown,
        coverUrl,
        // Portada cambiada: las miniaturas generadas ya no valen (se regeneran con npm run thumbs:generate)
        ...(coverUrl !== existing[0].coverUrl ? { coverThumbUrl: null, coverMediumUrl: null } : {}),
        updatedAt: sql`strftime('%s', 'now')`,
      })
      .where(eq(releases.id, Number(id)))

    // Update artist link if changed
    if (artistId) {
      const existingArtist = await db
        .select()
        .from(releaseArtists)
        .where(eq(releaseArtists.releaseId, Number(id)))
        .limit(1)

      if (existingArtist.length > 0 && existingArtist[0].artistId !== Number(artistId)) {
        await db.delete(releaseArtists)
          .where(eq(releaseArtists.releaseId, Number(id)))
        await db.insert(releaseArtists).values({
          releaseId: Number(id),
          artistId: Number(artistId),
          role: 'primary',
        })
      }
    }

    // Update tracks (simplified - delete and recreate)
    if (tracksData) {
      await db.delete(tracks).where(eq(tracks.releaseId, Number(id)))

      for (const track of tracksData) {
        if (!track.title) continue

        const trackData: any = {
          releaseId: Number(id),
          trackNumber: track.trackNumber,
          title: track.title,
          duration: track.duration,
        }

        if (track.fileKeyR2) {
          trackData.fileKeyR2 = track.fileKeyR2
        }

        await db.insert(tracks).values(trackData)
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Update release error:', error)
    return new Response(JSON.stringify({ message: 'Error updating release' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// DELETE - Soft delete release
export const DELETE: APIRoute = async ({ request, locals }) => {
  try {
    const db = createDB(locals.db as any)
    const { id } = Object.fromEntries(new URL(request.url).searchParams)

    if (!id) {
      return new Response(JSON.stringify({ message: 'Release ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Soft delete
    await db.update(releases)
      .set({ deletedAt: sql`strftime('%s', 'now')` })
      .where(eq(releases.id, Number(id)))

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Delete release error:', error)
    return new Response(JSON.stringify({ message: 'Error deleting release' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
