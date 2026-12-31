import { createDB } from '@/db'
import { artists, releases, siteSettings } from '@/db/schema'
import { like, sql } from 'drizzle-orm'
import type { APIRoute } from 'astro'
import { getR2PublicUrls } from '@/lib/r2'

/**
 * API Endpoint: Migrate R2 public URLs to worker endpoints
 *
 * POST /api/admin/migrate-urls
 *
 * Replaces all R2 public URLs (https://pub-xxx.r2.dev/...)
 * with worker endpoints (/api/files/...)
 *
 * Requires admin authentication
 */

// Public R2 domains to replace, from R2_PUBLIC_URL (comma-separated), with trailing slash
function getR2Patterns(locals: App.Locals): string[] {
  return getR2PublicUrls((locals as any).runtime?.env).map((u) => `${u}/`)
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

  const R2_PATTERNS = getR2Patterns(locals)
  if (R2_PATTERNS.length === 0) return missingConfig()

  try {
    const db = createDB(locals.db as any)
    const results: any = {
      artists: 0,
      releases: 0,
      siteSettings: 0,
      errors: [],
    }

    // 1. Migrate artist images
    try {
      for (const pattern of R2_PATTERNS) {
        const updated = await db
          .update(artists)
          .set({
            imageUrl: sql`REPLACE(${artists.imageUrl}, ${pattern}, '/api/files/')`
          })
          .where(like(artists.imageUrl, `${pattern}%`))

        results.artists += updated.changes || 0
      }
    } catch (error) {
      console.error('URL migration failed for artists')
      results.errors.push({ table: 'artists' })
    }

    // 2. Migrate release covers
    try {
      for (const pattern of R2_PATTERNS) {
        const updated = await db
          .update(releases)
          .set({
            coverUrl: sql`REPLACE(${releases.coverUrl}, ${pattern}, '/api/files/')`
          })
          .where(like(releases.coverUrl, `${pattern}%`))

        results.releases += updated.changes || 0
      }
    } catch (error) {
      console.error('URL migration failed for releases')
      results.errors.push({ table: 'releases' })
    }

    // 3. Migrate site settings
    try {
      for (const pattern of R2_PATTERNS) {
        // Logo
        await db
          .update(siteSettings)
          .set({
            logoUrl: sql`REPLACE(${siteSettings.logoUrl}, ${pattern}, '/api/files/')`
          })
          .where(like(siteSettings.logoUrl, `${pattern}%`))

        // Favicon
        const updated = await db
          .update(siteSettings)
          .set({
            faviconUrl: sql`REPLACE(${siteSettings.faviconUrl}, ${pattern}, '/api/files/')`
          })
          .where(like(siteSettings.faviconUrl, `${pattern}%`))

        results.siteSettings += updated.changes || 0
      }
    } catch (error) {
      console.error('URL migration failed for siteSettings')
      results.errors.push({ table: 'siteSettings' })
    }

    const totalMigrated = results.artists + results.releases + results.siteSettings

    return new Response(JSON.stringify({
      success: results.errors.length === 0,
      message: `Migrated ${totalMigrated} URL(s) to worker endpoints`,
      details: results,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Migration error:', error)
    return new Response(JSON.stringify({
      success: false,
      message: 'Migration failed'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/**
 * GET: Preview migration without executing
 */
export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user || locals.user.role !== 'admin') {
    return new Response('Unauthorized', { status: 401 })
  }

  const R2_PATTERNS = getR2Patterns(locals)
  if (R2_PATTERNS.length === 0) return missingConfig()

  try {
    const db = createDB(locals.db as any)
    const preview = {
      artists: [] as any[],
      releases: [] as any[],
      siteSettings: [] as any[],
    }

    // Find artists with R2 URLs
    for (const pattern of R2_PATTERNS) {
      const found = await db
        .select({
          id: artists.id,
          name: artists.name,
          imageUrl: artists.imageUrl,
        })
        .from(artists)
        .where(like(artists.imageUrl, `${pattern}%`))

      preview.artists.push(...found)
    }

    // Find releases with R2 URLs
    for (const pattern of R2_PATTERNS) {
      const found = await db
        .select({
          id: releases.id,
          title: releases.title,
          coverUrl: releases.coverUrl,
        })
        .from(releases)
        .where(like(releases.coverUrl, `${pattern}%`))

      preview.releases.push(...found)
    }

    // Find site settings with R2 URLs
    const settings = await db.select().from(siteSettings).limit(1)
    if (settings.length > 0) {
      const s = settings[0]
      if (R2_PATTERNS.some(p => s.logoUrl?.startsWith(p) || s.faviconUrl?.startsWith(p))) {
        preview.siteSettings.push(s)
      }
    }

    return new Response(JSON.stringify({
      willMigrate: {
        artists: preview.artists.length,
        releases: preview.releases.length,
        siteSettings: preview.siteSettings.length,
      },
      preview,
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
