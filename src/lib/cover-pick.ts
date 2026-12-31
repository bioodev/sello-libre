/**
 * Elección de la portada frontal entre los archivos de un ítem de archive.org.
 * Compartido por scripts/fix-back-covers.mjs (Node 22) y el importador; sin dependencias.
 */

export interface ArchiveFile {
  name: string
  format?: string
  source?: string
}

const BACK = /(back|contra|trasera|rear|reverse)/i
const FRONT = /(cover[-_ ]?front|cover[-_ ]?adelante|front|adelante|portada)/i
const EXCLUDED_NAME = /(thumb|spectrogram|__ia_)/i
const IMAGE_FORMATS = new Set(['jpeg', 'png'])

/** Nombre de archivo (último segmento) de una URL o ruta. */
export function baseName(url: string): string {
  const clean = url.split(/[?#]/)[0]
  const last = clean.substring(clean.lastIndexOf('/') + 1)
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}

/** ¿La URL/ruta apunta a una contraportada (por el nombre del archivo)? */
export function isBackCoverUrl(url: string | null | undefined): boolean {
  return !!url && BACK.test(baseName(url))
}

/** Identificador del ítem en https://archive.org/download/<id>/... (o null). */
export function archiveIdentifier(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    if (u.hostname !== 'archive.org' && !u.hostname.endsWith('.archive.org')) return null
    const m = u.pathname.match(/^\/download\/([^/]+)\//)
    return m ? decodeURIComponent(m[1]) : null
  } catch {
    return null
  }
}

function score(f: ArchiveFile, identifier: string): number {
  const name = f.name
  const fmt = (f.format || '').toLowerCase()
  if (!IMAGE_FORMATS.has(fmt)) return -1
  if (EXCLUDED_NAME.test(name) || BACK.test(name)) return -1
  let s = 10
  if (FRONT.test(name)) s = 100
  else if (/cover/i.test(name)) s = /complete|completa/i.test(name) ? 25 : 60
  else if (name.toLowerCase().replace(/\.(jpe?g|png)$/, '') === identifier.toLowerCase()) s = 30
  if ((f.source || 'original') === 'original') s += 5
  else s -= 8 // derivados (p. ej. PNG de pistas) solo como último recurso
  return s
}

/** Nombre de la portada frontal, o null si no hay candidata razonable. */
export function pickFrontCover(files: ArchiveFile[], identifier = ''): string | null {
  let best: { name: string; s: number } | null = null
  for (const f of files) {
    const s = score(f, identifier)
    if (s < 0) continue
    if (!best || s > best.s || (s === best.s && f.name < best.name)) best = { name: f.name, s }
  }
  // Un derivado suelto (p. ej. PNG de pista) no es una portada: exige puntuación mínima
  return best && best.s >= 20 ? best.name : null
}

/** URL de descarga de archive.org con segmentos codificados. */
export function archiveDownloadUrl(identifier: string, fileName: string): string {
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${fileName.split('/').map(encodeURIComponent).join('/')}`
}
