# YouTube Channel Integration Design

**Date:** 2026-01-26
**Status:** Approved
**Author:** Brainstorming session

## Overview

Add YouTube channel integration to display latest videos from the netlabel's official channel and individual artist channels. Videos are fetched at runtime with 24-hour caching for optimal performance.

## Requirements

### Functional
- Display latest 5 videos from netlabel's YouTube channel on homepage
- Display latest 5 videos from artist's channel on artist profile pages
- Admin can configure channels by pasting YouTube URLs (auto-extract channel ID)
- Videos refresh automatically every 24 hours via cache expiry
- Graceful degradation if channel not configured or fetch fails

### Non-Functional
- Page load performance: cached responses (<100ms)
- Fresh content: 24-hour cache window
- No build-time dependency (runtime fetching)
- Works within Cloudflare Workers constraints

## Architecture

### Data Flow
```
Admin pastes URL → Extract channel ID → Save to DB
                                             ↓
Page renders → Fetch videos API → Check cache
                                       ↓
                              Cache miss → YouTube RSS
                                       ↓
                              Parse & cache (24h) → Return
```

### Caching Strategy
- **Method:** Cloudflare Cache API (worker-level HTTP cache)
- **TTL:** 24 hours (86400 seconds)
- **Key:** Request URL with channel ID parameter
- **Invalidation:** Automatic expiry + optional manual purge endpoint
- **Benefits:** Free, fast, automatic distribution across Cloudflare edge

## Database Schema

### Migration
```sql
-- migrations/0008_add_youtube_channels.sql
ALTER TABLE artists ADD COLUMN youtube_channel_id TEXT;
```

### Schema Changes
```typescript
// src/db/schema.ts
export const artists = sqliteTable('artists', {
  // ... existing fields
  youtubeChannelId: text('youtube_channel_id'),
})
```

**Note:** Netlabel channel uses existing `youtubeUrl` field in `siteSettings` (no schema change needed).

## API Endpoints

### 1. Extract Channel ID (Admin only)
```
POST /api/admin/youtube/extract-channel-id
```

**Request:**
```json
{
  "url": "https://youtube.com/@channelname"
}
```

**Response:**
```json
{
  "channelId": "UCxxxxxxxxxx"
}
```

**Handles:**
- `https://youtube.com/@username` → Fetch page, extract from HTML/redirect
- `https://youtube.com/channel/UCxxx` → Extract directly from URL
- Validates channel exists (fetches RSS to confirm)

**Errors:**
- Invalid URL format → 400 "Invalid YouTube URL"
- Channel not found → 404 "Channel not found"
- Network error → 500 "Failed to validate channel"

### 2. Fetch Videos (Public)
```
GET /api/youtube/videos?channelId=UCxxx&limit=5
```

**Response:**
```json
{
  "videos": [
    {
      "id": "videoId123",
      "title": "Video Title",
      "url": "https://youtube.com/watch?v=...",
      "thumbnail": "https://i.ytimg.com/vi/.../maxresdefault.jpg",
      "publishedAt": "2026-01-25T10:00:00Z"
    }
  ]
}
```

**Implementation:**
```typescript
export async function GET({ request, locals }) {
  const cache = caches.default
  const cacheKey = new Request(request.url, request)

  // Try cache first
  let response = await cache.match(cacheKey)
  if (response) return response

  // Fetch from YouTube RSS
  const url = new URL(request.url)
  const channelId = url.searchParams.get('channelId')
  const limit = parseInt(url.searchParams.get('limit') || '5')

  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
  const rssResponse = await fetch(rssUrl)

  if (!rssResponse.ok) {
    return new Response(JSON.stringify({ videos: [] }), {
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const xml = await rssResponse.text()
  const videos = parseYouTubeRSS(xml, limit)

  // Create cacheable response
  response = new Response(JSON.stringify({ videos }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=86400', // 24 hours
    }
  })

  // Store in cache
  await cache.put(cacheKey, response.clone())
  return response
}

function parseYouTubeRSS(xml: string, limit: number) {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || []
  return entries.slice(0, limit).map(entry => ({
    id: entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/)?.[1],
    title: entry.match(/<title>(.*?)<\/title>/)?.[1],
    url: entry.match(/<link.*?href="(.*?)"/)?.[1],
    thumbnail: entry.match(/<media:thumbnail.*?url="(.*?)"/)?.[1],
    publishedAt: entry.match(/<published>(.*?)<\/published>/)?.[1],
  }))
}
```

**Error Handling:**
- Invalid channel ID → Return empty array
- RSS fetch fails → Return empty array, log error
- Parse error → Return empty array, log error
- Network timeout → Return empty array after 5s

## UI Components

### YouTubeVideos Component
```tsx
// src/components/YouTubeVideos.tsx
import { useState, useEffect } from 'react'

interface Video {
  id: string
  title: string
  url: string
  thumbnail: string
  publishedAt: string
}

interface Props {
  channelId: string
  title?: string
  limit?: number
}

export default function YouTubeVideos({ channelId, title = "Latest Videos", limit = 5 }: Props) {
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await fetch(`/api/youtube/videos?channelId=${channelId}&limit=${limit}`)
        const data = await res.json()
        setVideos(data.videos || [])
      } catch (err) {
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchVideos()
  }, [channelId, limit])

  if (loading) return <div className="youtube-skeleton">Loading videos...</div>
  if (error || videos.length === 0) return null

  return (
    <section className="youtube-section">
      <h2 className="section-header">{title}</h2>
      <div className="youtube-grid">
        {videos.map(video => (
          <a
            key={video.id}
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="youtube-card"
          >
            <img
              src={video.thumbnail}
              alt={video.title}
              className="youtube-thumbnail"
            />
            <h3 className="youtube-title">{video.title}</h3>
            <time className="youtube-date">
              {new Date(video.publishedAt).toLocaleDateString()}
            </time>
          </a>
        ))}
      </div>
    </section>
  )
}
```

### Styling (Brutalist design)
```css
/* src/styles/global.css */
.youtube-section {
  margin: 4rem 0;
}

.youtube-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 2rem;
  margin-top: 2rem;
}

.youtube-card {
  border: 2px solid currentColor;
  padding: 1rem;
  transition: transform 0.2s;
  position: relative;
}

.youtube-card:hover {
  transform: translateY(-4px);
}

.youtube-card::before {
  /* Corner accent (matching release cards) */
  content: '';
  position: absolute;
  top: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
  border-top: 2px solid var(--accent);
  border-right: 2px solid var(--accent);
}

.youtube-thumbnail {
  width: 100%;
  aspect-ratio: 16/9;
  object-fit: cover;
}

.youtube-title {
  font-family: var(--font-display);
  margin-top: 1rem;
  font-size: 1.25rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.youtube-date {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  opacity: 0.7;
  margin-top: 0.5rem;
}

.youtube-skeleton {
  height: 300px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% { background-position: -100% 0; }
  100% { background-position: 100% 0; }
}
```

### Homepage Integration
```astro
---
// src/pages/index.astro
import YouTubeVideos from '@/components/YouTubeVideos'

const settings = await getSettings()
const netlabelChannelId = extractChannelIdFromUrl(settings.youtubeUrl)
---

<!-- After releases grid -->
{netlabelChannelId && (
  <YouTubeVideos
    channelId={netlabelChannelId}
    title="Latest from our channel"
    limit={5}
    client:load
  />
)}
```

### Artist Page Integration
```astro
---
// src/pages/artists/[slug].astro
import YouTubeVideos from '@/components/YouTubeVideos'

const artist = await getArtistBySlug(slug)
---

<!-- After bio and releases -->
{artist.youtubeChannelId && (
  <YouTubeVideos
    channelId={artist.youtubeChannelId}
    title={`Videos by ${artist.name}`}
    limit={5}
    client:load
  />
)}
```

## Admin Forms

### Site Settings Form
```tsx
// src/components/admin/SettingsForm.tsx
const [youtubeUrl, setYoutubeUrl] = useState(settings.youtubeUrl || '')
const [validating, setValidating] = useState(false)
const [channelValid, setChannelValid] = useState<boolean | null>(null)

const validateYoutubeUrl = async (url: string) => {
  if (!url) {
    setChannelValid(null)
    return
  }

  setValidating(true)
  try {
    const res = await fetch('/api/admin/youtube/extract-channel-id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    })

    if (res.ok) {
      const data = await res.json()
      setChannelValid(true)
      // Preview: "Will show videos from channel ID: {data.channelId}"
    } else {
      setChannelValid(false)
    }
  } catch (err) {
    setChannelValid(false)
  } finally {
    setValidating(false)
  }
}

// In JSX
<FormInput
  label="YouTube Channel"
  name="youtubeUrl"
  type="url"
  value={youtubeUrl}
  onChange={(e) => setYoutubeUrl(e.target.value)}
  onBlur={(e) => validateYoutubeUrl(e.target.value)}
  placeholder="https://youtube.com/@yourchannel"
  helpText="Paste your YouTube channel URL"
/>
{validating && <span className="text-gray-500">Validating...</span>}
{channelValid === true && <span className="text-green-600">✓ Valid channel</span>}
{channelValid === false && <span className="text-red-600">✗ Invalid channel or URL</span>}
```

### Artist Form
```tsx
// src/components/admin/ArtistForm.tsx
// Similar pattern as Site Settings, add:

const [youtubeChannelId, setYoutubeChannelId] = useState(artist?.youtubeChannelId || '')
const [youtubeUrl, setYoutubeUrl] = useState('')

const handleYoutubeValidation = async (url: string) => {
  // Same validation logic
  // On success, set youtubeChannelId from API response
}

// Save only channelId to database, not full URL
```

## Helper Functions

### Extract Channel ID from URL
```typescript
// src/lib/youtube.ts
export function extractChannelIdFromUrl(url: string | null): string | null {
  if (!url) return null

  // Direct channel URL: youtube.com/channel/UCxxx
  const channelMatch = url.match(/youtube\.com\/channel\/([^/?]+)/)
  if (channelMatch) return channelMatch[1]

  // For @username URLs, we need to call the extraction API
  // This is handled in the API endpoint
  return null
}
```

### Manual Cache Purge (Optional)
```typescript
// POST /api/admin/youtube/purge-cache?channelId=UCxxx
export async function POST({ request, locals }) {
  // Verify admin auth
  if (!locals.user?.role === 'admin') {
    return new Response('Unauthorized', { status: 401 })
  }

  const url = new URL(request.url)
  const channelId = url.searchParams.get('channelId')

  const cacheKey = new Request(
    `${url.origin}/api/youtube/videos?channelId=${channelId}&limit=5`
  )

  const cache = caches.default
  await cache.delete(cacheKey)

  return new Response(JSON.stringify({ purged: true }), {
    headers: { 'Content-Type': 'application/json' }
  })
}
```

## Error Handling & Edge Cases

### Graceful Degradation
| Scenario | Behavior |
|----------|----------|
| No channel ID configured | Section doesn't render (silent) |
| Invalid channel ID | Return empty array, section hidden |
| RSS fetch fails | Log error, return empty array |
| Network timeout | Return empty array after 5s |
| Malformed XML | Log error, return empty array |

### Admin Validation Messages
| Error | Message |
|-------|---------|
| Invalid URL format | "Please enter a valid YouTube URL" |
| Channel not found | "Channel not found. Check the URL." |
| API rate limit | "Try again in a moment" |
| Network error | "Connection failed. Please try again." |

### Production Considerations
- YouTube RSS is public (no API key required)
- Reasonable polling with 24h cache (safe, no rate limits)
- Each channel cached separately (netlabel + artists)
- Log failed fetches for monitoring
- Consider adding Sentry/error tracking

## Implementation Checklist

### Database
- [ ] Create migration `0008_add_youtube_channels.sql`
- [ ] Run migration locally: `npm run db:migrate`
- [ ] Update schema types

### API Endpoints
- [ ] Create `/api/admin/youtube/extract-channel-id.ts`
- [ ] Create `/api/youtube/videos.ts`
- [ ] Test channel ID extraction (both URL formats)
- [ ] Test RSS fetching and caching
- [ ] Test error cases

### UI Components
- [ ] Create `YouTubeVideos.tsx` component
- [ ] Add brutalist styling to `global.css`
- [ ] Integrate in homepage (`index.astro`)
- [ ] Integrate in artist pages (`artists/[slug].astro`)
- [ ] Test loading states and empty states

### Admin Forms
- [ ] Update `SettingsForm.tsx` with validation
- [ ] Update `ArtistForm.tsx` with YouTube field
- [ ] Test auto-extraction UX
- [ ] Test error messages

### Testing
- [ ] Test with real YouTube channels
- [ ] Test cache behavior (24h TTL)
- [ ] Test with invalid channels
- [ ] Test network failures
- [ ] Test UI on mobile/desktop

### Documentation
- [ ] Update AGENTS.md with YouTube integration
- [ ] Add admin guide for configuring channels

## Future Enhancements

### Phase 2 (Optional)
- Playlist support (show videos from specific playlist)
- Video embed modal (watch without leaving site)
- View count and likes display (requires YouTube Data API)
- Admin dashboard widget showing latest videos
- RSS subscribe button next to videos

### Phase 3 (Optional)
- Full video archive page (`/videos`)
- Search/filter videos
- Video categories/tags
- Integration with release pages (link videos to releases)

## Success Metrics

- Videos load in <100ms (after first cache)
- No performance impact on page load
- Admin can configure channels in <30 seconds
- Videos refresh daily automatically
- Zero YouTube API costs (RSS only)

---

**End of Design Document**
