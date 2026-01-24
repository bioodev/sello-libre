import { createDB } from '@/db'
import { releases, releaseArtists, tracks } from '@/db/schema'
import { slugify, generateCatalogNumber } from '@/lib/utils'
import { eq, and, desc, isNull } from 'drizzle-orm'
import type { APIRoute } from 'astro'

export const GET: APIRoute = async ({ locals, url }) => {
  // Check authentication for admin, public for others
  const isAdmin = locals.user !== null

  const db = createDB(locals.db)

  // For admin, include deleted items; for public, only active
  const releasesData = await db
    .select()
    .from(releases)
    .where(isAdmin ? undefined : isNull(releases.deletedAt))
    .orderBy(desc(releases.releaseDate))

  return Response.json(releasesData)
}

export const POST: APIRoute = async ({ request, locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const db = createDB(locals.db)

  try {
    const data = await request.json()
    const {
      title,
      artistIds,
      coverUrl,
      releaseDate,
      type,
      tracks: tracksData
    } = data

    if (!title) {
      return new Response('Title is required', { status: 400 })
    }

    // Get the next catalog number
    const existingReleases = await db
      .select()
      .from(releases)
      .orderBy(desc(releases.id))
      .limit(1)

    const catalogNumber = generateCatalogNumber(existingReleases.length)

    // Generate unique slug
    let slug = slugify(title)
    const existing = await db
      .select()
      .from(releases)
      .where(eq(releases.slug, slug))
      .limit(1)

    if (existing.length > 0) {
      slug = `${slug}-${Date.now()}`
    }

    // Create release
    const result = await db.insert(releases).values({
      slug,
      catalogNumber,
      title,
      coverUrl: coverUrl || null,
      releaseDate: releaseDate || Math.floor(Date.now() / 1000),
      type: type || 'album',
    }).returning()

    const releaseId = result[0].id

    // Link artists
    if (artistIds && Array.isArray(artistIds) && artistIds.length > 0) {
      for (const artistId of artistIds) {
        await db.insert(releaseArtists).values({
          releaseId,
          artistId,
          role: 'primary',
        })
      }
    }

    // Create tracks
    if (tracksData && Array.isArray(tracksData) && tracksData.length > 0) {
      for (let i = 0; i < tracksData.length; i++) {
        const track = tracksData[i]
        await db.insert(tracks).values({
          releaseId,
          trackNumber: i + 1,
          title: track.title,
          fileKeyR2: track.fileKeyR2,
          duration: track.duration || null,
        })
      }
    }

    return Response.json(result[0])
  } catch (error) {
    console.error('Error creating release:', error)
    return new Response(
      JSON.stringify({ message: 'Error creating release', error: String(error) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
