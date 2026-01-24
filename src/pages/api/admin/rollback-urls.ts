import { createDB } from '@/db'
import { artists, releases, siteSettings } from '@/db/schema'
import { like, sql } from 'drizzle-orm'
import type { APIRoute } from 'astro'

/**
 * API Endpoint: Rollback worker endpoints to R2 public URLs
 *
 * POST /api/admin/rollback-urls
 *
 * Reverses the migration by replacing worker endpoints (/api/files/...)
 * with R2 public URLs (https://pub-xxx.r2.dev/...)
 *
 * ⚠️ WARNING: This should only be used if the migration caused issues.
 *
 * Requires admin authentication
 */

const WORKER_ENDPOINT = '/api/files/'

const R2_FALLBACK_MAP: Record<string, string> = {
  // Maps keys back to their original R2 domains
  // This is best-effort - you may need to adjust based on your bucket
  'default': 'https://pub-0818dcb2b27943e387718f25a4696779.r2.dev/',
}

function getR2DomainForKey(key: string): string {
  // Try to determine the original R2 domain based on the key pattern
  // This is a simplified approach - you may need to enhance this
  return R2_FALLBACK_MAP['default']
}

export const POST: APIRoute = async ({ locals, request }) => {
  // Check authentication
  if (!locals.user || locals.user.role !== 'admin') {
    return new Response('Unauthorized', { status: 401 })
  }

  try {
    const db = createDB(locals.db as any)
    const results: any = {
      artists: 0,
      releases: 0,
      siteSettings: 0,
      errors: [],
    }

    const r2Domain = getR2DomainForKey('')

    // 1. Rollback artist images
    try {
      const updated = await db
        .update(artists)
        .set({
          imageUrl: sql`REPLACE(${artists.imageUrl}, '${WORKER_ENDPOINT}', '${r2Domain}')`
        })
        .where(like(artists.imageUrl, `${WORKER_ENDPOINT}%`))

      results.artists = updated.changes || 0
    } catch (error) {
      results.errors.push({ table: 'artists', error: String(error) })
    }

    // 2. Rollback release covers
    try {
      const updated = await db
        .update(releases)
        .set({
          coverUrl: sql`REPLACE(${releases.coverUrl}, '${WORKER_ENDPOINT}', '${r2Domain}')`
        })
        .where(like(releases.coverUrl, `${WORKER_ENDPOINT}%`))

      results.releases = updated.changes || 0
    } catch (error) {
      results.errors.push({ table: 'releases', error: String(error) })
    }

    // 3. Rollback site settings
    try {
      // Logo
      await db
        .update(siteSettings)
        .set({
          logoUrl: sql`REPLACE(${siteSettings.logoUrl}, '${WORKER_ENDPOINT}', '${r2Domain}')`
        })
        .where(like(siteSettings.logoUrl, `${WORKER_ENDPOINT}%`))

      // Favicon
      const updated = await db
        .update(siteSettings)
        .set({
          faviconUrl: sql`REPLACE(${siteSettings.faviconUrl}, '${WORKER_ENDPOINT}', '${r2Domain}')`
        })
        .where(like(siteSettings.faviconUrl, `${WORKER_ENDPOINT}%`))

      results.siteSettings = updated.changes || 0
    } catch (error) {
      results.errors.push({ table: 'siteSettings', error: String(error) })
    }

    const totalRolledBack = results.artists + results.releases + results.siteSettings

    return new Response(JSON.stringify({
      success: results.errors.length === 0,
      message: `Rolled back ${totalRolledBack} URL(s) to R2 public URLs`,
      details: results,
      warning: 'Rollback complete. Consider rebuilding the project.',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Rollback error:', error)
    return new Response(JSON.stringify({
      success: false,
      message: 'Rollback failed',
      error: String(error),
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/**
 * GET: Preview rollback without executing
 */
export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user || locals.user.role !== 'admin') {
    return new Response('Unauthorized', { status: 401 })
  }

  try {
    const db = createDB(locals.db as any)
    const preview = {
      artists: [] as any[],
      releases: [] as any[],
      siteSettings: [] as any[],
    }

    const r2Domain = getR2DomainForKey('')

    // Find artists with worker endpoint URLs
    const foundArtists = await db
      .select({
        id: artists.id,
        name: artists.name,
        imageUrl: artists.imageUrl,
      })
      .from(artists)
      .where(like(artists.imageUrl, `${WORKER_ENDPOINT}%`))

    preview.artists = foundArtists.map(a => ({
      ...a,
      willRollbackTo: a.imageUrl.replace(WORKER_ENDPOINT, r2Domain)
    }))

    // Find releases with worker endpoint URLs
    const foundReleases = await db
      .select({
        id: releases.id,
        title: releases.title,
        coverUrl: releases.coverUrl,
      })
      .from(releases)
      .where(like(releases.coverUrl, `${WORKER_ENDPOINT}%`))

    preview.releases = foundReleases.map(r => ({
      ...r,
      willRollbackTo: r.coverUrl.replace(WORKER_ENDPOINT, r2Domain)
    }))

    // Find site settings with worker endpoint URLs
    const settings = await db.select().from(siteSettings).limit(1)
    if (settings.length > 0) {
      const s = settings[0]
      if (s.logoUrl?.startsWith(WORKER_ENDPOINT) || s.faviconUrl?.startsWith(WORKER_ENDPOINT)) {
        preview.siteSettings.push({
          id: s.id,
          logoUrl: s.logoUrl,
          faviconUrl: s.faviconUrl,
          willRollbackTo: {
            logoUrl: s.logoUrl?.replace(WORKER_ENDPOINT, r2Domain),
            faviconUrl: s.faviconUrl?.replace(WORKER_ENDPOINT, r2Domain),
          }
        })
      }
    }

    return new Response(JSON.stringify({
      willRollback: {
        artists: preview.artists.length,
        releases: preview.releases.length,
        siteSettings: preview.siteSettings.length,
      },
      preview,
      warning: 'This will revert URLs to R2 public URLs. Direct R2 access is not recommended.',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Preview error:', error)
    return new Response(JSON.stringify({
      error: String(error),
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
