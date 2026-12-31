import { createDB } from '@/db'
import { siteSettings, releases, artists } from '@/db/schema'
import { and, desc, eq, isNull } from 'drizzle-orm'
import type { APIRoute } from 'astro'

export const prerender = false

export const GET: APIRoute = async ({ locals }) => {
  const db = createDB(locals.db as any)

  // Get site settings from database
  const settingsData = await db
    .select()
    .from(siteSettings)
    .limit(1)

  const siteConfig = settingsData[0]
  const siteUrl = siteConfig?.siteUrl || 'https://localhost:8788'
  const siteName = siteConfig?.siteName || 'Sello Libre'

  // Get all published releases
  const releasesData = await db
    .select({
      slug: releases.slug,
      updatedAt: releases.updatedAt,
    })
    .from(releases)
    .where(and(isNull(releases.deletedAt), eq(releases.status, 'published')))
    .orderBy(desc(releases.updatedAt))

  // Get all artists
  const artistsData = await db
    .select({
      slug: artists.slug,
      updatedAt: artists.updatedAt,
    })
    .from(artists)
    .where(isNull(artists.deletedAt))
    .orderBy(desc(artists.updatedAt))

  // Format date for sitemap (YYYY-MM-DD)
  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toISOString().split('T')[0]
  }

  const baseUrl = siteUrl.replace(/\/$/, '')

  // Build XML sitemap
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <!-- Homepage -->
  <url>
    <loc>${baseUrl}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>

  <!-- About page -->
  <url>
    <loc>${baseUrl}/about</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>

  <!-- English version -->
  <url>
    <loc>${baseUrl}/en/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/en/about</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>

  <!-- Releases pages -->
  <url>
    <loc>${baseUrl}/releases</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${baseUrl}/en/releases</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>

  <!-- Artists pages -->
  <url>
    <loc>${baseUrl}/artists</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${baseUrl}/en/artists</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>

${releasesData.map(release => `  <!-- Release: ${release.slug} -->
  <url>
    <loc>${baseUrl}/releases/${release.slug}</loc>
    <lastmod>${release.updatedAt ? formatDate(release.updatedAt) : formatDate(Date.now() / 1000)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${baseUrl}/en/releases/${release.slug}</loc>
    <lastmod>${release.updatedAt ? formatDate(release.updatedAt) : formatDate(Date.now() / 1000)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`).join('\n')}

${artistsData.map(artist => `  <!-- Artist: ${artist.slug} -->
  <url>
    <loc>${baseUrl}/artists/${artist.slug}</loc>
    <lastmod>${artist.updatedAt ? formatDate(artist.updatedAt) : formatDate(Date.now() / 1000)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${baseUrl}/en/artists/${artist.slug}</loc>
    <lastmod>${artist.updatedAt ? formatDate(artist.updatedAt) : formatDate(Date.now() / 1000)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`).join('\n')}
</urlset>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
    },
  })
}
