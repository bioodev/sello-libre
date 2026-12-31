import { createDB } from '@/db'
import { artists, releases, siteSettings } from '@/db/schema'
import { like, sql } from 'drizzle-orm'
import type { APIRoute } from 'astro'
import { getR2PublicUrls } from '@/lib/r2'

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

// Rolls back to the first domain in R2_PUBLIC_URL (comma-separated), with trailing slash
function getR2Domain(locals: App.Locals): string | null {
  const [first] = getR2PublicUrls((locals as any).runtime?.env)
  return first ? `${first}/` : null
}

const missingConfig = () =>
  new Response(JSON.stringify({ error: 'R2_PUBLIC_URL is not configured' }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  })

export const POST: APIRoute = async ({ locals, request }) => {
  // Check authentication
  if (!locals.user || locals.user.role !== 'admin') {
    return new Response('Unauthorized', { status: 401 })
  }

  const r2Domain = getR2Domain(locals)
  if (!r2Domain) return missingConfig()

  try {
    const db = createDB(locals.db as any)
    const results: any = {
      artists: 0,
      releases: 0,
      siteSettings: 0,
      errors: [],
    }


    // 1. Rollback artist images
    try {
      const updated = await db
        .update(artists)
        .set({
          imageUrl: sql`REPLACE(${artists.imageUrl}, ${WORKER_ENDPOINT}, ${r2Domain})`
        })
        .where(like(artists.imageUrl, `${WORKER_ENDPOINT}%`))

      results.artists = updated.changes || 0
    } catch (error) {
      console.error('URL migration failed for artists')
      results.errors.push({ table: 'artists' })
    }

    // 2. Rollback release covers
    try {
      const updated = await db
        .update(releases)
        .set({
          coverUrl: sql`REPLACE(${releases.coverUrl}, ${WORKER_ENDPOINT}, ${r2Domain})`
        })
        .where(like(releases.coverUrl, `${WORKER_ENDPOINT}%`))

      results.releases = updated.changes || 0
    } catch (error) {
      console.error('URL migration failed for releases')
      results.errors.push({ table: 'releases' })
    }

    // 3. Rollback site settings
    try {
      // Logo
      await db
        .update(siteSettings)
        .set({
          logoUrl: sql`REPLACE(${siteSettings.logoUrl}, ${WORKER_ENDPOINT}, ${r2Domain})`
        })
        .where(like(siteSettings.logoUrl, `${WORKER_ENDPOINT}%`))

      // Favicon
      const updated = await db
        .update(siteSettings)
        .set({
          faviconUrl: sql`REPLACE(${siteSettings.faviconUrl}, ${WORKER_ENDPOINT}, ${r2Domain})`
        })
        .where(like(siteSettings.faviconUrl, `${WORKER_ENDPOINT}%`))

      results.siteSettings = updated.changes || 0
    } catch (error) {
      console.error('URL migration failed for siteSettings')
      results.errors.push({ table: 'siteSettings' })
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
      message: 'Rollback failed'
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

  const r2Domain = getR2Domain(locals)
  if (!r2Domain) return missingConfig()

  try {
    const db = createDB(locals.db as any)
    const preview = {
      artists: [] as any[],
      releases: [] as any[],
      siteSettings: [] as any[],
    }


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
      error: 'Internal error'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
