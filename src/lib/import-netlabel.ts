/**
 * Generic netlabel importer
 * Supports importing data from archive.org in standardized JSON format
 */

import { createDB } from '@/db'
import { artists, releases, releaseArtists, tracks } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import { slugify } from './utils'
import type { D1Database } from '@cloudflare/workers-types'
import { archiveDownloadUrl, archiveIdentifier, isBackCoverUrl, pickFrontCover } from './cover-pick'

/**
 * La portada del JSON puede ser una contraportada (...cover-back.jpg). En ese caso se consulta
 * https://archive.org/metadata/<id> y se elige la frontal; si no hay, se deja sin portada
 * (placeholder) antes que mostrar una contraportada.
 */
export async function resolveFrontCover(coverFileUrl: string | null | undefined): Promise<string | null> {
  if (!coverFileUrl) return null
  if (!isBackCoverUrl(coverFileUrl)) return coverFileUrl
  const identifier = archiveIdentifier(coverFileUrl)
  if (!identifier) return null
  try {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`)
    if (!res.ok) return null
    const data = (await res.json()) as { files?: Array<{ name: string; format?: string; source?: string }> }
    const name = pickFrontCover(data.files ?? [], identifier)
    return name ? archiveDownloadUrl(identifier, name) : null
  } catch {
    return null
  }
}

export interface NetlabelItem {
  identifier: string
  title: string
  creator: string
  date: string
  description: string
  coverUrl: string
  coverFileUrl: string
  genre: string
  licenseUrl: string
  audioFiles?: Array<{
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

export interface NetlabelData {
  totalItems: number
  totalAudioFiles: number
  items: NetlabelItem[]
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

export interface ImportResult {
  artists: { created: number; skipped: number }
  releases: { created: number; skipped: number }
  tracks: { created: number; skipped: number }
  errors: string[]
}

// Convert ISO date to UNIX timestamp
function dateToTimestamp(isoDate: string): number {
  return Math.floor(new Date(isoDate).getTime() / 1000)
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

/**
 * Import netlabel data into the database
 * @param db D1Database instance
 * @param data NetlabelData with items and audioFiles
 * @returns ImportResult with counts and errors
 */
export async function importNetlabelData(
  db: D1Database,
  data: NetlabelData
): Promise<ImportResult> {
  const dbClient = createDB(db)

  const results: ImportResult = {
    artists: { created: 0, skipped: 0 },
    releases: { created: 0, skipped: 0 },
    tracks: { created: 0, skipped: 0 },
    errors: []
  }

  // Group audio files by release identifier
  const audioFilesByRelease = new Map<string, any[]>()
  for (const audio of data.audioFiles || []) {
    if (!audioFilesByRelease.has(audio.identifier)) {
      audioFilesByRelease.set(audio.identifier, [])
    }
    audioFilesByRelease.get(audio.identifier)!.push(audio)
  }

  // Process each release
  for (const item of data.items) {
    try {
      // 1. Find or create artist
      const artistName = item.creator
      const artistSlug = slugify(artistName)

      const existingArtists = await dbClient
        .select()
        .from(artists)
        .where(eq(artists.slug, artistSlug))
        .limit(1)

      let artistId: number
      if (existingArtists.length > 0) {
        artistId = existingArtists[0].id
        results.artists.skipped++
      } else {
        const [newArtist] = await dbClient.insert(artists).values({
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

      const existingReleases = await dbClient
        .select()
        .from(releases)
        .where(eq(releases.catalogNumber, catalogNumber))
        .limit(1)

      let releaseId: number
      if (existingReleases.length > 0) {
        releaseId = existingReleases[0].id
        results.releases.skipped++
      } else {
        const [newRelease] = await dbClient.insert(releases).values({
          slug: releaseSlug,
          catalogNumber,
          title: cleanTitle(item.title),
          coverUrl: await resolveFrontCover(item.coverFileUrl),
          releaseDate: dateToTimestamp(item.date),
          type: 'album',
          status: 'published',
          description: item.description?.replace(/<[^>]*>/g, '') || '', // Strip HTML
          licenseUrl: item.licenseUrl,
        }).returning()
        releaseId = newRelease.id
        results.releases.created++

        // Link artist to release
        await dbClient.insert(releaseArtists).values({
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
        const existingTracks = await dbClient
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
        await dbClient.insert(tracks).values({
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

  return results
}
