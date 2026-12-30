/**
 * Generic netlabel import endpoint
 * POST with JSON body containing netlabel data
 * Supports any netlabel with the standardized archive.org JSON format
 */

import { importNetlabelData, type NetlabelData } from '@/lib/import-netlabel'
import type { APIRoute } from 'astro'

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    // Parse JSON from request body
    const data: NetlabelData = await request.json()

    // Validate data structure
    if (!data.items || !Array.isArray(data.items)) {
      return new Response(JSON.stringify({
        success: false,
        message: 'Invalid data format: missing or invalid "items" array'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Import data
    const results = await importNetlabelData(locals.db as any, data)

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

// GET returns expected data format
export const GET: APIRoute = async () => {
  return new Response(JSON.stringify({
    endpoint: '/api/admin/import/netlabel',
    method: 'POST',
    description: 'Generic netlabel import endpoint for archive.org data',
    expectedFormat: {
      totalItems: 'number',
      totalAudioFiles: 'number',
      items: [
        {
          identifier: 'string (archive.org identifier)',
          title: 'string (with catalog number like "Title [cat001]")',
          creator: 'string (artist name)',
          date: 'string (ISO date)',
          description: 'string (HTML description)',
          coverUrl: 'string (URL to cover)',
          coverFileUrl: 'string (direct file URL)',
          genre: 'string',
          licenseUrl: 'string (license URL)'
        }
      ],
      audioFiles: [
        {
          identifier: 'string (matches item identifier)',
          filename: 'string',
          title: 'string (track title)',
          track: 'string (track number)',
          downloadUrl: 'string (archive.org download URL)',
          length: 'string (duration in seconds)',
          format: 'string (MP3, FLAC, etc)',
          size: 'number (bytes)'
        }
      ]
    },
    example: 'See src/data/pueblo-nuevo-muestra.json for reference'
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}
