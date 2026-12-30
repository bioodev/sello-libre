import { createDB } from '@/db'
import { releases, tracks, users } from '@/db/schema'
import { eq, count, desc } from 'drizzle-orm'
import type { APIRoute } from 'astro'

// Get current artist's releases
export const GET: APIRoute = async ({ locals }) => {
  try {
    const db = createDB(locals.db as any)

    // The middleware already validated the session cookie and set locals.user
    if (!locals.user) {
      return new Response(JSON.stringify({ message: 'Not authenticated' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, locals.user.id))
      .limit(1)

    if (!user || user.role !== 'artist') {
      return new Response(JSON.stringify({ message: 'Not authorized' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Artist account not linked to an artist profile yet
    if (user.artistId == null) {
      return new Response(JSON.stringify({ releases: [], stats: { releases: 0, tracks: 0 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Get artist releases (owned by this artist)
    const releasesData = await db
      .select({
        id: releases.id,
        slug: releases.slug,
        catalogNumber: releases.catalogNumber,
        title: releases.title,
        coverUrl: releases.coverUrl,
        releaseDate: releases.releaseDate,
        type: releases.type,
        status: releases.status,
      })
      .from(releases)
      .where(eq(releases.artistId, user.artistId))
      .orderBy(desc(releases.releaseDate))

    // Get stats
    const [releaseCount] = await db
      .select({ count: count() })
      .from(releases)
      .where(eq(releases.artistId, user.artistId))

    const [trackCount] = await db
      .select({ count: count() })
      .from(tracks)
      .innerJoin(releases, eq(tracks.releaseId, releases.id))
      .where(eq(releases.artistId, user.artistId))

    // Get track count for each release
    const releasesWithCount = await Promise.all(
      releasesData.map(async (release) => {
        const [trackCount] = await db
          .select({ count: count() })
          .from(tracks)
          .where(eq(tracks.releaseId, release.id))

        return {
          ...release,
          trackCount: trackCount.count,
        }
      })
    )

    return new Response(JSON.stringify({
      releases: releasesWithCount,
      stats: {
        releases: releaseCount.count,
        tracks: trackCount.count,
      },
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Get artist releases error:', error)
    return new Response(JSON.stringify({ message: 'Error fetching releases', error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
