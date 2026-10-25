/**
 * YouTube helper functions for channel integration
 * Uses YouTube RSS feeds (no API key required)
 */

export interface YouTubeVideo {
  id: string
  title: string
  url: string
  thumbnail: string
  publishedAt: string
}

const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com']

/**
 * Extract channel ID from a YouTube URL
 * Supports direct channel URLs (e.g., youtube.com/channel/UCxxx)
 * For @username URLs, use extract-channel-id API which fetches the page
 */
export function extractChannelIdFromUrl(url: string | null): string | null {
  if (!url) return null

  try {
    const parsedUrl = new URL(url)
    const hostname = parsedUrl.hostname.toLowerCase()

    // Only exact YouTube hosts (includes() would accept youtube.com.evil.com)
    if (!['http:', 'https:'].includes(parsedUrl.protocol) || !YOUTUBE_HOSTS.includes(hostname)) {
      return null
    }

    // Extract channel ID from /channel/UCxxx format
    const channelMatch = parsedUrl.pathname.match(/^\/channel\/(UC[\w-]{22})/)
    if (channelMatch) {
      return channelMatch[1]
    }

    // For @username URLs, we need to fetch the page to get the channel ID
    // This is handled by the API endpoint
    const handleMatch = parsedUrl.pathname.match(/^\/@([\w.-]+)/)
    if (handleMatch) {
      // Return the handle - API will resolve to channel ID
      return `@${handleMatch[1]}`
    }

    // For /c/ custom URLs
    const customMatch = parsedUrl.pathname.match(/^\/c\/([\w.-]+)/)
    if (customMatch) {
      return `/c/${customMatch[1]}`
    }

    // For /user/ URLs
    const userMatch = parsedUrl.pathname.match(/^\/user\/([\w.-]+)/)
    if (userMatch) {
      return `/user/${userMatch[1]}`
    }

    return null
  } catch {
    return null
  }
}

/**
 * Check if a URL is a direct channel ID URL (doesn't need resolution)
 * Used server-side to determine if we can extract channel ID without API call
 */
export function isDirectChannelUrl(url: string | null): boolean {
  if (!url) return false
  try {
    const parsedUrl = new URL(url)
    const pathname = parsedUrl.pathname
    return pathname.startsWith('/channel/UC')
  } catch {
    return false
  }
}

/**
 * Parse YouTube RSS XML to extract video data
 */
export function parseYouTubeRSS(xml: string, limit: number = 5): YouTubeVideo[] {
  const videos: YouTubeVideo[] = []

  // Parse XML using regex (no DOM parser in Workers)
  const entryPattern = /<entry[^>]*>([\s\S]*?)<\/entry>/g
  const match = xml.matchAll(entryPattern)

  for (const entry of match) {
    if (videos.length >= limit) break

    const entryContent = entry[1]

    // Extract video ID
    const videoIdMatch = entryContent.match(/<yt:videoId>([\w-]+)<\/yt:videoId>/)
    const videoId = videoIdMatch?.[1]
    if (!videoId) continue

    // Extract title
    const titleMatch = entryContent.match(/<title[^>]*>([^<]+)<\/title>/)
    const title = titleMatch?.[1]
    if (!title) continue

    // Extract published date
    const publishedMatch = entryContent.match(/<published>([^<]+)<\/published>/)
    const publishedAt = publishedMatch?.[1] || new Date().toISOString()

    // Decode HTML entities in title
    const decodedTitle = title
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")

    videos.push({
      id: videoId,
      title: decodedTitle,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
      publishedAt,
    })
  }

  return videos
}

/**
 * Validate channel by checking if RSS feed exists
 */
export async function validateChannelId(channelId: string): Promise<boolean> {
  try {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
    const response = await fetch(rssUrl, {
      method: 'HEAD',
    })

    return response.ok
  } catch {
    return false
  }
}

/**
 * Convert handle (@username) or custom URL to channel ID
 * This requires fetching the channel page and extracting meta tags
 */
export async function resolveChannelId(handle: string): Promise<string | null> {
  // Accepts the output of extractChannelIdFromUrl (@name, /c/name, /user/name) and
  // always fetches from youtube.com, never a user-supplied URL (SSRF)
  if (!/^(@|\/c\/|\/user\/)[\w.-]+$/.test(handle)) return null
  const path = handle.startsWith('@') ? `/${handle}` : handle

  try {
    const response = await fetch(`https://www.youtube.com${path}`)
    if (!response.ok) return null

    const html = await response.text()

    // Try to find channel ID in meta tags
    const channelIdMatch = html.match(/<meta\s+itemprop="channelId"\s+content="(UC[\w-]{22})"/)
    if (channelIdMatch) {
      return channelIdMatch[1]
    }

    // Try alternate meta tag format
    const ogUrlMatch = html.match(/<meta\s+property="og:url"\s+content="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)
    if (ogUrlMatch) {
      return ogUrlMatch[1]
    }

    return null
  } catch {
    return null
  }
}
