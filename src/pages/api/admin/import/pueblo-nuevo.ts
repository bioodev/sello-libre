import { createDB } from '@/db'
import { artists, releases, releaseArtists, tracks } from '@/db/schema'
import { eq, and, or } from 'drizzle-orm'
import { slugify } from '@/lib/utils'
import type { APIRoute } from 'astro'
import puebloNuevoData from '../../../../../docs/pueblo_nuevo_full.json'

interface PuebloNuevoItem {
  identifier: string
  title: string
  creator: string
  date: string
  description: string
  coverUrl: string
  coverFileUrl: string
  genre: string
  licenseUrl: string
  audioFiles: Array<{
    identifier: string
    filename: string
    title: string
    track: string
    downloadUrl: string
    length: string
    format: string
    size: number
  }>
}

// Convert ISO date to UNIX timestamp
function dateToTimestamp(isoDate: string): number {
  return new Date(isoDate).getTime() / 1000
}

// Extract catalog number from title (e.g., "Help Wanted [pn249]" -> "pn249")
function extractCatalogNumber(title: string, identifier: string): string {
  const match = title.match(/\[([a-z0-9]+)\]/i)
  return match ? match[1].toLowerCase() : identifier
}

// Clean title by removing catalog number suffix
function cleanTitle(title: string): string {
  return title.replace(/\s*\[[a-z0-9]+\]\s*$/i, '').trim()
}

// Extract track number from filename (e.g., "pn249_01.mp3" -> 1)
function extractTrackNumber(filename: string): number {
  const match = filename.match(/(\d+)/)
  return match ? parseInt(match[0]) : 1
}

export const POST: APIRoute = async ({ locals }) => {
  try {
    const db = createDB(locals.db as any)

    const results = {
      artists: { created: 0, skipped: 0 },
      releases: { created: 0, skipped: 0 },
      tracks: { created: 0, skipped: 0 },
      errors: [] as string[]
    }

    // Group audio files by release identifier
    const audioFilesByRelease = new Map<string, any[]>()
    for (const audio of (puebloNuevoData as any).audioFiles) {
      if (!audioFilesByRelease.has(audio.identifier)) {
        audioFilesByRelease.set(audio.identifier, [])
      }
      audioFilesByRelease.get(audio.identifier)!.push(audio)
    }

    // Process each release
    for (const item of (puebloNuevoData as any).items) {
      try {
        // 1. Find or create artist
        const artistName = item.creator
        const artistSlug = slugify(artistName)

        const existingArtists = await db
          .select()
          .from(artists)
          .where(eq(artists.slug, artistSlug))
          .limit(1)

        let artistId: number
        if (existingArtists.length > 0) {
          artistId = existingArtists[0].id
          results.artists.skipped++
        } else {
          const [newArtist] = await db.insert(artists).values({
            name: artistName,
            slug: artistSlug,
            imageUrl: '/images/artist-placeholder.svg',
          }).returning()
          artistId = newArtist.id
          results.artists.created++
        }

        // 2. Create or update release
        const catalogNumber = extractCatalogNumber(item.title, item.identifier)
        const releaseSlug = slugify(cleanTitle(item.title))

        const existingReleases = await db
          .select()
          .from(releases)
          .where(eq(releases.catalogNumber, catalogNumber))
          .limit(1)

        let releaseId: number
        if (existingReleases.length > 0) {
          releaseId = existingReleases[0].id
          results.releases.skipped++
        } else {
          const [newRelease] = await db.insert(releases).values({
            slug: releaseSlug,
            catalogNumber,
            title: cleanTitle(item.title),
            coverUrl: item.coverFileUrl,
            releaseDate: dateToTimestamp(item.date),
            type: 'album',
            status: 'published',
            description: item.description?.replace(/<[^>]*>/g, '') || '', // Strip HTML
            licenseUrl: item.licenseUrl,
          }).returning()
          releaseId = newRelease.id
          results.releases.created++

          // Link artist to release
          await db.insert(releaseArtists).values({
            releaseId,
            artistId,
            role: 'primary',
          })
        }

        // 3. Create/update tracks
        const releaseTracks = audioFilesByRelease.get(item.identifier) || []
        for (const track of releaseTracks) {
          const trackNumber = parseInt(track.track) || 1

          // Check if track already exists
          const existingTracks = await db
            .select()
            .from(tracks)
            .where(
              and(
                eq(tracks.releaseId, releaseId),
                eq(tracks.trackNumber, trackNumber)
              )
            )
            .limit(1)

          if (existingTracks.length > 0) {
            results.tracks.skipped++
            continue
          }

          // Create track with fallbackUrl (archive.org) but no R2 key yet
          await db.insert(tracks).values({
            releaseId,
            trackNumber,
            title: track.title,
            fileKeyR2: null, // Will be migrated to R2 later
            fallbackUrl: track.downloadUrl, // Archive.org URL as fallback
            duration: Math.round(parseFloat(track.length)) || null,
          })

          results.tracks.created++
        }

      } catch (error) {
        results.errors.push(`Error processing ${item.identifier}: ${error}`)
      }
    }

    return new Response(JSON.stringify({
      success: true,
      results,
      message: `Import completed: ${results.releases.created} releases, ${results.tracks.created} tracks created`
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Import error:', error)
    return new Response(JSON.stringify({
      success: false,
      message: 'Import failed',
      error: String(error)
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// GET returns import status/preview
export const GET: APIRoute = async () => {
  const data = puebloNuevoData as any

  return new Response(JSON.stringify({
    ready: true,
    summary: {
      releases: data.totalItems,
      tracks: data.totalAudioFiles,
      catalogNumbers: data.items.map((i: any) => i.identifier)
    }
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}
