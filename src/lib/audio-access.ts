/**
 * Acceso al audio: sin ser admin solo se descarga el de lanzamientos publicados y no borrados.
 * Lo usan todas las rutas que entregan audio (`/api/files` y `/api/stream`).
 */
import { and, eq, isNull } from 'drizzle-orm'
import { createDB } from '@/db'
import { releases, tracks } from '@/db/schema'

/** Prefijos bajo los que la app guarda audio. */
export const AUDIO_KEY_PREFIXES = ['track/', 'tracks/']

/** Caché para audio sin publicar: ni el navegador ni un intermediario deben conservarlo. */
export const PRIVATE_CACHE = 'private, no-store'

export function hasAudioPrefix(key: string): boolean {
  return AUDIO_KEY_PREFIXES.some((p) => key.startsWith(p))
}

/** true si alguna pista de un lanzamiento publicado y no borrado usa esta clave. */
export async function isPublishedAudioKey(d1: unknown, key: string): Promise<boolean> {
  const [track] = await createDB(d1 as D1Database)
    .select({ id: tracks.id })
    .from(tracks)
    .innerJoin(releases, eq(tracks.releaseId, releases.id))
    .where(and(eq(tracks.fileKeyR2, key), eq(releases.status, 'published'), isNull(releases.deletedAt)))
    .limit(1)
  return !!track
}
