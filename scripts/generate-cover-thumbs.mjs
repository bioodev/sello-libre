#!/usr/bin/env node
/**
 * Genera miniaturas WebP (400 y 800 px) de las portadas, las sube a R2 y guarda sus URLs en D1.
 *
 *   node scripts/generate-cover-thumbs.mjs [--remote] [--dry-run] [--limit N] [--force]
 *
 * Por defecto trabaja contra D1 y R2 locales (.wrangler/state). Con --remote usa producción.
 * Requiere `sharp` y `wrangler` (devDependencies). Node 22.
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, rm, writeFile, stat, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const run = promisify(execFile)

const DB_NAME = 'netlabel-db'
const BUCKET = 'netlabel-media'
const SIZES = [400, 800]
const QUALITY = 78
const CONCURRENCY = 3
const FETCH_TIMEOUT_MS = 60_000
const MAX_BYTES = 40 * 1024 * 1024
const MAX_REDIRECTS = 5
const FILES_PREFIX = '/api/files/'

// --- argumentos ---
const args = process.argv.slice(2)
const remote = args.includes('--remote')
const dryRun = args.includes('--dry-run')
const force = args.includes('--force')
const limitIdx = args.indexOf('--limit')
const limit = limitIdx >= 0 ? Number.parseInt(args[limitIdx + 1], 10) : Infinity
if (limitIdx >= 0 && !(limit > 0)) {
  console.error('--limit requiere un entero positivo')
  process.exit(2)
}
const target = remote ? '--remote' : '--local'

// --- utilidades ---
async function wrangler(wargs, opts = {}) {
  const { stdout } = await run('npx', ['--no-install', 'wrangler', ...wargs], {
    maxBuffer: 256 * 1024 * 1024,
    ...opts,
  })
  return stdout
}

async function d1(sql) {
  const out = await wrangler(['d1', 'execute', DB_NAME, target, '--json', '--command', sql])
  // wrangler puede imprimir avisos antes del JSON
  const start = out.indexOf('[')
  const parsed = JSON.parse(out.slice(start))
  return parsed[0]?.results ?? []
}

/** Literal SQL de texto con comillas escapadas. */
const sqlStr = (s) => `'${String(s).replaceAll("'", "''")}'`

/** Hosts desde los que se permite descargar originales: archive.org y subdominios. */
function isAllowedHost(hostname) {
  const h = hostname.toLowerCase()
  return h === 'archive.org' || h.endsWith('.archive.org')
}

/** Clave R2 si la portada ya está servida por /api/files/ (ruta relativa o URL absoluta con esa ruta). */
function r2KeyOf(coverUrl) {
  let path = coverUrl
  if (!coverUrl.startsWith('/')) {
    try {
      path = new URL(coverUrl).pathname
    } catch {
      return null
    }
  }
  if (!path.startsWith(FILES_PREFIX)) return null
  try {
    const key = decodeURIComponent(path.slice(FILES_PREFIX.length))
    return key && !key.split('/').some((s) => s === '..' || s === '.') ? key : null
  } catch {
    return null
  }
}

async function fetchOriginal(url) {
  let current = new URL(url)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (current.protocol !== 'https:' || !isAllowedHost(current.hostname)) {
      throw new Error(`host no permitido: ${current.hostname}`)
    }
    const res = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      current = new URL(res.headers.get('location'), current)
      continue
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length > MAX_BYTES) throw new Error('imagen demasiado grande')
    return buf
  }
  throw new Error('demasiadas redirecciones')
}

async function withRetry(fn, retries = 1) {
  try {
    return await fn()
  } catch (e) {
    if (retries <= 0) throw e
    return withRetry(fn, retries - 1)
  }
}

/** Nombre de archivo seguro derivado del slug; si hay que alterarlo se añade el id para no colisionar. */
function safeName(slug, id) {
  const clean = String(slug).replace(/[^a-zA-Z0-9._-]/g, '-')
  return clean === slug && clean && !clean.startsWith('.') ? clean : `${clean.replace(/^\.+/, '') || 'release'}-${id}`
}

async function processRelease(row, tmp) {
  const { id, slug, cover_url: coverUrl } = row
  const name = safeName(slug, id)
  const key = r2KeyOf(coverUrl)

  let original
  if (key) {
    const f = join(tmp, `${id}-orig`)
    await withRetry(() => wrangler(['r2', 'object', 'get', `${BUCKET}/${key}`, target, '--file', f]))
    original = f
  } else {
    original = await withRetry(() => fetchOriginal(coverUrl))
  }
  const originalSize = Buffer.isBuffer(original) ? original.length : (await stat(original)).size

  const urls = {}
  let thumbsBytes = 0
  for (const size of SIZES) {
    const file = join(tmp, `${id}-${size}.webp`)
    await sharp(original, { failOn: 'none' })
      .rotate()
      .resize(size, size, { fit: 'cover', withoutEnlargement: false })
      .webp({ quality: QUALITY })
      .toFile(file)
    thumbsBytes += (await stat(file)).size
    const objectKey = `covers/thumbs/${name}-${size}.webp`
    await withRetry(() =>
      wrangler(['r2', 'object', 'put', `${BUCKET}/${objectKey}`, '--file', file, '--content-type', 'image/webp', target]),
    )
    // /api/files sirve las miniaturas con caché inmutable de un año: la URL lleva una versión
    // derivada del contenido para que una portada regenerada no quede oculta tras la caché.
    const v = createHash('sha256').update(await readFile(file)).digest('hex').slice(0, 10)
    urls[size] = `${FILES_PREFIX}${objectKey}?v=${v}`
  }

  await withRetry(() =>
    d1(
      `UPDATE releases SET cover_thumb_url = ${sqlStr(urls[400])}, cover_medium_url = ${sqlStr(urls[800])} WHERE id = ${Number(id)}`,
    ),
  )
  return { originalSize, thumbsBytes }
}

// --- principal ---
const where = force ? '' : ' AND (cover_thumb_url IS NULL OR cover_medium_url IS NULL)'
const rows = await d1(`SELECT id, slug, cover_url FROM releases WHERE cover_url IS NOT NULL AND cover_url != ''${where} ORDER BY id`)
const todo = rows.slice(0, Number.isFinite(limit) ? limit : undefined)
console.log(`[thumbs] ${remote ? 'REMOTO' : 'local'}: ${rows.length} portadas pendientes, se procesan ${todo.length}${dryRun ? ' (dry-run)' : ''}`)

if (dryRun) {
  for (const r of todo) {
    const origin = r2KeyOf(r.cover_url) ? 'R2' : 'externa'
    console.log(`  - #${r.id} ${r.slug} [${origin}] ${r.cover_url}`)
  }
  process.exit(0)
}

const tmp = await mkdtemp(join(tmpdir(), 'cover-thumbs-'))
const stats = { ok: 0, failed: 0, before: 0, after: 0 }
const failures = []
let next = 0
let done = 0

async function worker() {
  while (next < todo.length) {
    const row = todo[next++]
    try {
      const r = await processRelease(row, tmp)
      stats.ok++
      stats.before += r.originalSize
      stats.after += r.thumbsBytes
      console.log(`[${++done}/${todo.length}] ok ${row.slug} (${(r.originalSize / 1024).toFixed(0)} KB -> ${(r.thumbsBytes / 1024).toFixed(0)} KB)`)
    } catch (e) {
      stats.failed++
      failures.push(`${row.slug}: ${e?.message ?? e}`)
      console.warn(`[${++done}/${todo.length}] FALLO ${row.slug}: ${e?.message ?? e}`)
    }
  }
}

try {
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, todo.length) }, worker))
} finally {
  await rm(tmp, { recursive: true, force: true })
}

const mb = (n) => (n / 1024 / 1024).toFixed(2)
console.log(`\n[thumbs] procesadas: ${stats.ok}, fallidas: ${stats.failed}`)
console.log(`[thumbs] bytes originales: ${mb(stats.before)} MB; miniaturas (400+800): ${mb(stats.after)} MB`)
if (failures.length) console.log('[thumbs] fallos:\n  ' + failures.join('\n  '))
process.exit(stats.failed ? 1 : 0)
