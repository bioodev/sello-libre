import { createDB } from '@/db'
import { releases, releaseArtists, tracks, users, sessions } from '@/db/schema'
import { eq, isNull, and, count } from 'drizzle-orm'
import type { APIRoute } from 'astro'

// Get current artist's releases
export const GET: APIRoute = async ({ locals }) => {
  try {
    const db = createDB(locals.db as any)

    // Get session token from cookie
    const sessionToken = locals.cookies.get('netlabel_session')?.value

    if (!sessionToken) {
      return new Response(JSON.stringify({ message: 'Not authenticated' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Validate session and get user
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionToken))
      .limit(1)

    if (!session || session.expiresAt < Math.floor(Date.now() / 1000)) {
      return new Response(JSON.stringify({ message: 'Invalid session' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Get user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1)

    if (!user || user.role !== 'artist') {
      return new Response(JSON.stringify({ message: 'Not authorized' }), {
        status: 403,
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
