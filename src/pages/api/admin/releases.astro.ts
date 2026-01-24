import { createDB } from '@/db'
import { releases, releaseArtists, tracks } from '@/db/schema'
import { eq, isNull } from 'drizzle-orm'
import { slugify } from '@/lib/utils'
import type { APIRoute } from 'astro'

// POST - Create release
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const db = createDB(locals.db as any)
    const body = await request.json()

    const {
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

    // Check if catalog number already exists
    const existing = await db
      .select()
      .from(releases)
      .where(eq(releases.catalogNumber, catalogNumber))
      .limit(1)

    if (existing.length > 0) {
      return new Response(JSON.stringify({ message: 'Catalog number already exists' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const releaseDateTimestamp = new Date(releaseDate).getTime() / 1000

    // Create release
    const [newRelease] = await db.insert(releases).values({
      title,
      slug: slug || slugify(title),
      catalogNumber,
      type,
      status: status || 'draft',
      releaseDate: releaseDateTimestamp,
      descriptionMarkdown,
      coverUrl,
    }).returning()

    // Link artist
    await db.insert(releaseArtists).values({
      releaseId: newRelease.id,
      artistId: Number(artistId),
      role: 'primary',
    })

    // Create tracks
    if (tracksData && tracksData.length > 0) {
      for (const track of tracksData) {
        await db.insert(tracks).values({
          releaseId: newRelease.id,
          trackNumber: track.trackNumber,
          title: track.title,
          fileKeyR2: track.fileKeyR2 || null,
          duration: track.duration,
        })
      }
    }

    return new Response(JSON.stringify(newRelease), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Create release error:', error)
    return new Response(JSON.stringify({ message: 'Error creating release', error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
