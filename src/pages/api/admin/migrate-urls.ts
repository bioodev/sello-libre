import { createDB } from '@/db'
import { artists, releases, siteSettings } from '@/db/schema'
import { like, sql } from 'drizzle-orm'
import type { APIRoute } from 'astro'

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

const R2_PATTERNS = [
  'https://pub-0818dcb2b27943e387718f25a4696779.r2.dev/',
  'https://pub-ed4782f12afe4fe6833268b3f0a323a0.r2.dev/',
]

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
      results.errors.push({ table: 'artists', error: String(error) })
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
      results.errors.push({ table: 'releases', error: String(error) })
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
      results.errors.push({ table: 'siteSettings', error: String(error) })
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
      message: 'Migration failed',
      error: String(error),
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
      error: String(error),
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
