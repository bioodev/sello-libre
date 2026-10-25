import type { APIRoute } from 'astro'
import { extractChannelIdFromUrl, resolveChannelId, validateChannelId } from '@/lib/youtube'

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json()
    const { url } = body

    if (!url || typeof url !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid YouTube URL' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // First, try to extract channel ID directly from URL
    let channelId = extractChannelIdFromUrl(url)

    if (!channelId) {
      return new Response(JSON.stringify({ error: 'Invalid YouTube URL format' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // If we got a handle (@username) or custom URL, resolve it to channel ID
    if (channelId.startsWith('@') || channelId.startsWith('/c/') || channelId.startsWith('/user/')) {
      const resolvedId = await resolveChannelId(channelId)
      if (!resolvedId) {
        return new Response(JSON.stringify({ error: 'Channel not found or inaccessible' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      channelId = resolvedId
    }

    // Validate that the channel actually has an RSS feed
    const isValid = await validateChannelId(channelId)
    if (!isValid) {
      return new Response(JSON.stringify({ error: 'Channel not found or has no videos' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ channelId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error extracting channel ID:', error)
    return new Response(JSON.stringify({ error: 'Failed to validate channel' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
