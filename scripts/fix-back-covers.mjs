#!/usr/bin/env node
/**
 * Corrige lanzamientos cuya portada (releases.cover_url) es una contraportada de archive.org
 * (p. ej. ...cover-back.jpg): busca en los archivos del ítem la portada frontal y la sustituye.
 *
 *   node scripts/fix-back-covers.mjs [--remote] [--apply] [--dry-run] [--from-json archivo.json]
 *
 * - Por defecto es un ensayo (dry-run): muestra el plan sin escribir nada.
 * - --apply  escribe en D1 (cover_url nuevo; cover_thumb_url y cover_medium_url a NULL
 *            para que `npm run thumbs:generate` las regenere).
 * - --remote usa la D1 de producción (wrangler d1 execute --remote); sin él, D1 local.
 * - --from-json lee en su lugar una lista [{ "id"?, "slug", "cover_url" }] (no toca D1; solo plan).
 * La lectura de archive.org es pública (https://archive.org/metadata/<id>).
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile } from 'node:fs/promises'
import { pickFrontCover, isBackCoverUrl, archiveIdentifier, archiveDownloadUrl, baseName } from '../src/lib/cover-pick.ts'

const run = promisify(execFile)
const DB_NAME = 'netlabel-db'

const args = process.argv.slice(2)
const remote = args.includes('--remote')
const apply = args.includes('--apply')
const dryRun = args.includes('--dry-run') || !apply
const fromIdx = args.indexOf('--from-json')
const fromJson = fromIdx >= 0 ? args[fromIdx + 1] : null
if (apply && args.includes('--dry-run')) {
  console.error('--apply y --dry-run son excluyentes')
  process.exit(2)
}
if (apply && fromJson) {
  console.error('--from-json solo genera el plan; usa D1 (sin --from-json) para --apply')
  process.exit(2)
}
const target = remote ? '--remote' : '--local'

const sqlStr = (s) => `'${String(s).replaceAll("'", "''")}'`

async function wrangler(wargs) {
  const { stdout } = await run('npx', ['--no-install', 'wrangler', ...wargs], { maxBuffer: 64 * 1024 * 1024 })
  return stdout
}

async function d1(sql) {
  const out = await wrangler(['d1', 'execute', DB_NAME, target, '--json', '--command', sql])
  const parsed = JSON.parse(out.slice(out.indexOf('[')))
  return parsed[0]?.results ?? []
}

async function archiveFiles(identifier) {
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
    signal: AbortSignal.timeout(30_000),
    headers: { 'User-Agent': 'sello-libre-fix-back-covers/1.0' },
  })
  if (!res.ok) throw new Error(`metadata HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data.files) ? data.files : []
}

// --- candidatos ---
let rows
if (fromJson) {
  rows = JSON.parse(await readFile(fromJson, 'utf8'))
} else {
  rows = await d1(
    `SELECT id, slug, catalog_number, cover_url FROM releases WHERE cover_url IS NOT NULL AND lower(cover_url) LIKE '%back%' ORDER BY id`,
  )
}
rows = rows.filter((r) => isBackCoverUrl(r.cover_url))
console.log(`[back-covers] ${fromJson ? `JSON ${fromJson}` : remote ? 'D1 REMOTA' : 'D1 local'}: ${rows.length} con contraportada, modo ${apply ? 'APPLY' : 'dry-run'}`)

const plan = []
const unresolved = []
for (const r of rows) {
  const identifier = archiveIdentifier(r.cover_url)
  if (!identifier) {
    unresolved.push({ r, reason: 'cover_url no es de archive.org/download/<id>/' })
    continue
  }
  try {
    const files = await archiveFiles(identifier)
    const name = pickFrontCover(files, identifier)
    if (!name) {
      unresolved.push({ r, reason: 'sin portada frontal en los archivos del ítem' })
      continue
    }
    const newUrl = archiveDownloadUrl(identifier, name)
    if (newUrl === r.cover_url) {
      unresolved.push({ r, reason: 'la elegida coincide con la actual' })
      continue
    }
    plan.push({ r, identifier, newUrl, name })
  } catch (e) {
    unresolved.push({ r, reason: `error: ${e.message}` })
  }
}

for (const p of plan) {
  console.log(`  ~ #${p.r.id ?? '?'} ${p.r.slug ?? p.identifier}: ${baseName(p.r.cover_url)}  ->  ${p.name}`)
}
for (const u of unresolved) {
  console.log(`  ! #${u.r.id ?? '?'} ${u.r.slug ?? ''}: se deja ${u.r.cover_url} (${u.reason})`)
}
console.log(`[back-covers] cambiaría ${plan.length}, sin cambio ${unresolved.length}`)

if (dryRun) {
  console.log('[back-covers] dry-run: no se escribió nada. Para aplicar: añade --apply')
  process.exit(0)
}

for (const p of plan) {
  await d1(
    `UPDATE releases SET cover_url = ${sqlStr(p.newUrl)}, cover_thumb_url = NULL, cover_medium_url = NULL WHERE id = ${Number(p.r.id)}`,
  )
  console.log(`  ok #${p.r.id} ${p.r.slug}`)
}
console.log(`[back-covers] ${plan.length} actualizados. Regenera miniaturas: npm run thumbs:generate${remote ? ' -- --remote' : ''}`)
