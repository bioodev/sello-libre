import { createDB } from '@/db'
import { artists } from '@/db/schema'
import { slugify } from '@/lib/utils'
import { eq, isNull } from 'drizzle-orm'
import type { APIRoute } from 'astro'

export const GET: APIRoute = async ({ locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const db = createDB(locals.db)

  const artistsData = await db
    .select()
    .from(artists)
    .where(isNull(artists.deletedAt))
    .orderBy(artists.createdAt)

  return Response.json(artistsData)
}

export const POST: APIRoute = async ({ request, locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const db = createDB(locals.db)

  try {
    const data = await request.json()
    const { name, bioMarkdown, imageUrl, youtubeChannelId } = data

    if (!name || typeof name !== 'string') {
      return new Response('Name is required', { status: 400 })
    }

    // Generate unique slug
    let slug = slugify(name)
    const existing = await db
      .select()
      .from(artists)
      .where(eq(artists.slug, slug))
      .limit(1)

    if (existing.length > 0) {
      slug = `${slug}-${Date.now()}`
    }

    const result = await db.insert(artists).values({
      slug,
      name,
      bioMarkdown: bioMarkdown || null,
      imageUrl: imageUrl || null,
      youtubeChannelId: youtubeChannelId || null,
    }).returning()

    return Response.json(result[0])
  } catch (error) {
    console.error('Error creating artist:', error)
    return new Response(
      JSON.stringify({ message: 'Error creating artist' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
