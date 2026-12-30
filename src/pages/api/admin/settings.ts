import { createDB } from '@/db'
import { siteSettings } from '@/db/schema'
import { eq } from 'drizzle-orm'
import type { APIRoute } from 'astro'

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
    }

    return new Response(JSON.stringify(settings), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Get settings error:', error)
    return new Response(JSON.stringify({ message: 'Error fetching settings', error: String(error) }), {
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
    const data = await request.json()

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
    return new Response(JSON.stringify({ message: 'Error updating settings', error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
