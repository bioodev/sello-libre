/**
 * Pueblo Nuevo import endpoint (convenience wrapper)
 * Uses the generic netlabel importer with bundled Pueblo Nuevo data
 */

import { importNetlabelData, type NetlabelData } from '@/lib/import-netlabel'
import type { APIRoute } from 'astro'
import puebloNuevoData from '../../../../data/pueblo-nuevo-muestra.json'

export const POST: APIRoute = async ({ locals }) => {
  try {
    const data = puebloNuevoData as NetlabelData
    const results = await importNetlabelData(locals.db as any, data)

    return new Response(JSON.stringify({
      success: true,
      results,
      netlabel: 'Pueblo Nuevo',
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

// GET returns import preview
export const GET: APIRoute = async () => {
  const data = puebloNuevoData as NetlabelData

  return new Response(JSON.stringify({
    ready: true,
    netlabel: 'Pueblo Nuevo',
    summary: {
      releases: data.totalItems,
      tracks: data.totalAudioFiles,
      catalogNumbers: data.items.slice(0, 5).map((i: any) => extractCatalogNumber(i.title, i.identifier))
    },
    note: 'This endpoint imports bundled Pueblo Nuevo data. For custom netlabels, use /api/admin/import/netlabel'
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Helper
function extractCatalogNumber(title: string, identifier: string): string {
  const match = title.match(/\[([a-z0-9]+)\]/i)
  return match ? match[1].toLowerCase() : identifier
}
