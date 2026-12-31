import { createDB } from '@/db'
import { siteSettings } from '@/db/schema'
import { eq } from 'drizzle-orm'
import type { APIRoute } from 'astro'
import { json, safeHttpUrl } from '@/lib/security'

const URL_FIELDS = ['catalogAttributionUrl', 'soundcloudUrl', 'bandcampUrl', 'instagramUrl', 'twitterUrl', 'youtubeUrl', 'spotifyUrl', 'discordUrl', 'telegramUrl'] as const
const TEXT_LIMITS: Record<string, number> = {
  siteName: 200, slogan: 300, description: 5000, story: 20000, metaTitle: 300,
  metaDescription: 600, metaKeywords: 600, contactEmail: 254, footerText: 500, marqueeText: 500, catalogAttribution: 1000, catalogAttributionUrl: 2000,
}

/** Valida la entrada: URLs solo http(s), logo/favicon http(s) o ruta propia, textos acotados. */
function validateSettings(data: any): string | null {
  if (!data || typeof data !== 'object') return 'Invalid body'
  if (data.siteUrl != null && data.siteUrl !== '' && !safeHttpUrl(data.siteUrl)) return 'siteUrl must be an http(s) URL'
  for (const f of URL_FIELDS) {
    if (data[f] != null && data[f] !== '' && !safeHttpUrl(data[f])) return `${f} must be an http(s) URL`
  }
  for (const f of ['logoUrl', 'faviconUrl']) {
    const v = data[f]
    if (v != null && v !== '' && !safeHttpUrl(v) && !(typeof v === 'string' && v.startsWith('/') && !v.startsWith('//'))) {
      return `${f} must be an http(s) URL or a site path`
    }
  }
  for (const [f, max] of Object.entries(TEXT_LIMITS)) {
    if (data[f] != null && (typeof data[f] !== 'string' || data[f].length > max)) return `${f} is invalid or too long`
  }
  return null
}

// GET site settings
export const GET: APIRoute = async ({ locals }) => {
  try {
    const db = createDB(locals.db as any)

    const settingsData = await db
      .select()
      .from(siteSettings)
      .limit(1)

    const settings = settingsData[0] || {
      siteName: 'Sello Libre',
      siteUrl: 'https://localhost:8788',
      logoUrl: null,
      faviconUrl: null,
      hideSiteTitle: 0,
      hideSiteDescription: 0,
      slogan: null,
      description: null,
      story: null,
      metaTitle: null,
      metaDescription: null,
      metaKeywords: null,
      soundcloudUrl: null,
      bandcampUrl: null,
      instagramUrl: null,
      twitterUrl: null,
      youtubeUrl: null,
      spotifyUrl: null,
      contactEmail: null,
      discordUrl: null,
      telegramUrl: null,
      footerText: null,
      marqueeText: null,
      catalogAttribution: null,
      catalogAttributionUrl: null,
    }

    return new Response(JSON.stringify(settings), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Get settings error:', error)
    return new Response(JSON.stringify({ message: 'Error fetching settings' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// PUT site settings (update)
export const PUT: APIRoute = async ({ locals, request }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  try {
    const db = createDB(locals.db as any)
    const data: any = await request.json()
    const invalid = validateSettings(data)
    if (invalid) return json({ message: invalid }, 400)

    // Check if settings exist (should always be id=1)
    const existing = await db
      .select()
      .from(siteSettings)
      .limit(1)

    if (existing.length === 0) {
      // Create new settings
      const [newSettings] = await db.insert(siteSettings).values({
        siteName: data.siteName || 'Sello Libre',
        siteUrl: data.siteUrl || 'https://localhost:8788',
        logoUrl: data.logoUrl || null,
        faviconUrl: data.faviconUrl || null,
        hideSiteTitle: data.hideSiteTitle || 0,
        hideSiteDescription: data.hideSiteDescription || 0,
        slogan: data.slogan || null,
        description: data.description || null,
        story: data.story || null,
        metaTitle: data.metaTitle || null,
        metaDescription: data.metaDescription || null,
        metaKeywords: data.metaKeywords || null,
        soundcloudUrl: data.soundcloudUrl || null,
        bandcampUrl: data.bandcampUrl || null,
        instagramUrl: data.instagramUrl || null,
        twitterUrl: data.twitterUrl || null,
        youtubeUrl: data.youtubeUrl || null,
        spotifyUrl: data.spotifyUrl || null,
        contactEmail: data.contactEmail || null,
        discordUrl: data.discordUrl || null,
        telegramUrl: data.telegramUrl || null,
        footerText: data.footerText || null,
        marqueeText: data.marqueeText || null,
        catalogAttribution: data.catalogAttribution || null,
        catalogAttributionUrl: data.catalogAttributionUrl || null,
      }).returning()

      return new Response(JSON.stringify(newSettings), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    } else {
      // Update existing settings (always id=1)
      const [updatedSettings] = await db
        .update(siteSettings)
        .set({
          siteName: data.siteName,
          siteUrl: data.siteUrl,
          logoUrl: data.logoUrl,
          faviconUrl: data.faviconUrl,
          hideSiteTitle: data.hideSiteTitle || 0,
          hideSiteDescription: data.hideSiteDescription || 0,
          slogan: data.slogan,
          description: data.description,
          story: data.story,
          metaTitle: data.metaTitle,
          metaDescription: data.metaDescription,
          metaKeywords: data.metaKeywords,
          soundcloudUrl: data.soundcloudUrl,
          bandcampUrl: data.bandcampUrl,
          instagramUrl: data.instagramUrl,
          twitterUrl: data.twitterUrl,
          youtubeUrl: data.youtubeUrl,
          spotifyUrl: data.spotifyUrl,
          contactEmail: data.contactEmail,
          discordUrl: data.discordUrl,
          telegramUrl: data.telegramUrl,
          footerText: data.footerText,
          marqueeText: data.marqueeText,
          catalogAttribution: data.catalogAttribution || null,
          catalogAttributionUrl: data.catalogAttributionUrl || null,
          updatedAt: Math.floor(Date.now() / 1000),
        })
        .where(eq(siteSettings.id, existing[0].id))
        .returning()

      return new Response(JSON.stringify(updatedSettings), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  } catch (error) {
    console.error('Update settings error:', error)
    return new Response(JSON.stringify({ message: 'Error updating settings' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
