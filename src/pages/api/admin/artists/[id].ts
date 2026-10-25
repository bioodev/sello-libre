import { createDB } from '@/db'
import { artists } from '@/db/schema'
import { slugify } from '@/lib/utils'
import { eq, and } from 'drizzle-orm'
import type { APIRoute } from 'astro'

export const PUT: APIRoute = async ({ params, request, locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const db = createDB(locals.db)

  try {
    const { id } = params
    const data = await request.json()
    const { name, slug, bioMarkdown, imageUrl, youtubeChannelId } = data

    const updateData: Record<string, any> = {}
    if (name) updateData.name = name
    if (slug) updateData.slug = slug
    if (bioMarkdown !== undefined) updateData.bioMarkdown = bioMarkdown
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl
    if (youtubeChannelId !== undefined) updateData.youtubeChannelId = youtubeChannelId
    updateData.updatedAt = Math.floor(Date.now() / 1000)

    const result = await db
      .update(artists)
      .set(updateData)
      .where(eq(artists.id, Number(id)))
      .returning()

    if (result.length === 0) {
      return new Response('Artist not found', { status: 404 })
    }

    return Response.json(result[0])
  } catch (error) {
    console.error('Error updating artist:', error)
    return new Response(
      JSON.stringify({ message: 'Error updating artist' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}

export const DELETE: APIRoute = async ({ params, locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const db = createDB(locals.db)

  try {
    const { id } = params

    // Soft delete
    await db
      .update(artists)
      .set({ deletedAt: Math.floor(Date.now() / 1000) })
      .where(eq(artists.id, Number(id)))

    return new Response(null, { status: 204 })
  } catch (error) {
    console.error('Error deleting artist:', error)
    return new Response(
      JSON.stringify({ message: 'Error deleting artist' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
