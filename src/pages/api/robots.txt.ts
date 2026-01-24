import { createDB } from '@/db'
import { siteSettings } from '@/db/schema'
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

  // Build dynamic robots.txt
  const robotsTxt = `# robots.txt - Dynamic from database
# Site: ${siteUrl}

User-agent: *
Allow: /

# Disallow admin and API areas
Disallow: /admin/
Disallow: /api/
Disallow: /artist/

# Sitemap location (with trailing slash removed for consistency)
Sitemap: ${siteUrl.replace(/\/$/, '')}/sitemap.xml
`

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
    },
  })
}
