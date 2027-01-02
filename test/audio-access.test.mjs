// El audio sin publicar solo lo puede descargar un admin, por cualquiera de las rutas que lo sirven.
// Ejecuta las rutas reales sobre SQLite en memoria (con las migraciones) y un bucket simulado.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'

const { GET: files } = await import('../src/pages/api/files/[...path].ts')
const { GET: stream } = await import('../src/pages/api/stream/[key].ts')

const sqlite = new DatabaseSync(':memory:')
const migrations = new URL('../migrations/', import.meta.url)
for (const name of readdirSync(migrations).sort()) {
  sqlite.exec(readFileSync(new URL(name, migrations), 'utf8'))
}

// Lo mínimo de la API de D1 que usa Drizzle
const d1 = {
  prepare(sql) {
    const statement = (params) => ({
      bind: (...values) => statement(values),
      all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
      run: async () => sqlite.prepare(sql).run(...params),
      raw: async () => {
        const prepared = sqlite.prepare(sql)
        prepared.setReturnArrays(true)
        return prepared.all(...params)
      },
    })
    return statement([])
  },
}

// Un lanzamiento por estado, cada uno con una pista y su archivo
const CASES = [
  { name: 'publicado', status: 'published', deletedAt: null, isPublic: true },
  { name: 'borrador', status: 'draft', deletedAt: null, isPublic: false },
  { name: 'oculto', status: 'hidden', deletedAt: null, isPublic: false },
  { name: 'borrado', status: 'published', deletedAt: 1, isPublic: false },
]

const objects = new Map()
for (const [i, c] of CASES.entries()) {
  const id = i + 1
  c.trackId = id
  c.key = `tracks/${id}/${id}.mp3`
  sqlite
    .prepare('INSERT INTO releases (id, slug, catalog_number, title, status, deleted_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, c.name, `T${id}`, c.name, c.status, c.deletedAt)
  sqlite
    .prepare('INSERT INTO tracks (id, release_id, track_number, title, file_key_r2) VALUES (?, ?, 1, ?, ?)')
    .run(id, id, c.name, c.key)
  objects.set(c.key, 'audio/mpeg')
}
objects.set('track/123/sin-pista.mp3', 'audio/mpeg') // subido y aún sin guardar en una pista
objects.set('antiguo/suelto.mp3', 'audio/mpeg') // audio fuera de los prefijos actuales
objects.set('cover/123/portada.png', 'image/png')

const bucket = {
  async get(key) {
    const contentType = objects.get(key)
    if (!contentType) return null
    return { body: 'datos', size: 5, httpEtag: '"x"', httpMetadata: { contentType } }
  },
}

const USERS = { anónimo: null, artista: { id: 2, role: 'artist' }, admin: { id: 1, role: 'admin' } }

function call(route, params, user, headers = {}) {
  return route({
    params,
    locals: { db: d1, bucket, user: USERS[user] },
    request: new Request('https://sello.test/', { headers }),
  })
}

const ROUTES = {
  '/api/files/<clave>': (c, user, headers) => call(files, { path: c.key }, user, headers),
  '/api/stream/<clave>': (c, user, headers) => call(stream, { key: c.key }, user, headers),
  '/api/stream/<id>': (c, user, headers) => call(stream, { key: String(c.trackId) }, user, headers),
}

for (const [route, get] of Object.entries(ROUTES)) {
  for (const c of CASES) {
    for (const user of Object.keys(USERS)) {
      const allowed = c.isPublic || user === 'admin'
      test(`${route} ${c.name} como ${user}: ${allowed ? 'se sirve' : '404'}`, async () => {
        const response = await get(c, user)
        assert.equal(response.status, allowed ? 200 : 404)
        if (!allowed) return
        const cache = response.headers.get('Cache-Control')
        if (c.isPublic) assert.match(cache, /^public/)
        else assert.equal(cache, 'private, no-store')
      })
    }
  }
}

test('una petición Range no salta el control', async () => {
  const draft = CASES[1]
  const response = await ROUTES['/api/files/<clave>'](draft, 'anónimo', { Range: 'bytes=0-1' })
  assert.equal(response.status, 404)
})

for (const key of ['track/123/sin-pista.mp3', 'antiguo/suelto.mp3']) {
  test(`/api/files/${key} sin pista publicada: solo admin`, async () => {
    assert.equal((await call(files, { path: key }, 'anónimo')).status, 404)
    assert.equal((await call(files, { path: key }, 'admin')).status, 200)
  })
}

test('/api/files sigue sirviendo portadas sin sesión', async () => {
  const response = await call(files, { path: 'cover/123/portada.png' }, 'anónimo')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('Cache-Control'), /^public/)
})
