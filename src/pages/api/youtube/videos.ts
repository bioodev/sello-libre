import type { APIRoute } from 'astro'
import { parseYouTubeRSS } from '@/lib/youtube'

const CACHE_TTL = 86400 // 24 hours in seconds

interface VideoResponse {
  videos: Array<{
    id: string
    title: string
    url: string
    thumbnail: string
    publishedAt: string
  }>
}

export const GET: APIRoute = async ({ url, request }) => {
  const channelId = url.searchParams.get('channelId')
  const parsedLimit = parseInt(url.searchParams.get('limit') || '5', 10)
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 15) : 5

  // Un ID de canal válido es UC + 22 caracteres; evita inyectar parámetros en la URL del RSS
  if (!channelId || !/^UC[\w-]{22}$/.test(channelId)) {
    return new Response(JSON.stringify({ videos: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Check Cloudflare Cache API first
  const cacheUrl = new URL(request.url)
  const cacheKey = new Request(cacheUrl.toString(), request)
  const cache = (caches as any).default

  try {
    // Try to get from cache
    const cached = await cache.match(cacheKey)
    if (cached) {
      const data = await cached.json() as VideoResponse
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, max-age=${CACHE_TTL}`,
          'X-Cache': 'HIT',
        },
      })
    }

    // Cache miss - fetch from YouTube RSS
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`
    const response = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'SelloLibre-YouTube/1.0',
      },
    })

    if (!response.ok) {
      // Return empty array on error (graceful degradation)
      return new Response(JSON.stringify({ videos: [] }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, max-age=300`, // 5 minutes on error
          'X-Cache': 'MISS',
        },
      })
    }

    const xml = await response.text()
    const videos = parseYouTubeRSS(xml, limit)

    const data: VideoResponse = { videos }

    // Cache the response
    const cacheResponse = new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${CACHE_TTL}`,
      },
    })

    // Store in cache (fire and forget, ignore errors)
    cache.put(cacheKey, cacheResponse).catch(() => {})

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${CACHE_TTL}`,
        'X-Cache': 'MISS',
      },
    })
  } catch (error) {
    console.error('Error fetching YouTube videos:', error)

    // Return empty array on any error (graceful degradation)
    return new Response(JSON.stringify({ videos: [] }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=300`, // 5 minutes on error
      },
    })
  }
}
