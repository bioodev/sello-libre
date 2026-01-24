# Plan de Implementación - Soluciones a Problemas Críticos

## Stack Tecnológico Definitivo

```yaml
Frontend:
  - Astro 4.x (Server mode, Cloudflare adapter)
  - React (Islands para componentes interactivos)
  - PWA: @astrojs/pwa + vite-plugin-pwa
  - Styling: TailwindCSS + CSS modules para layout
  - Forms: React Hook Form + Zod
  - Markdown: @astrojs/mdx + remark/rehype plugins
  - UI: Headless UI (modales) o Radix UI
  - Icons: Lucide React

Backend:
  - Hono (integrado en Astro, NO separado)
  - Better Auth (Cloudflare adapter)
  - Zod para validación de inputs

Data:
  - Cloudflare D1 (SQLite)
  - Cloudflare R2 (audio + imágenes)

DevTools:
  - Drizzle ORM (type-safe queries)
  - Wrangler (local dev)
  - TypeScript (strict mode)
```

---

## 1. SOLUCIÓN: ARQUITECTURA UNIFICADA

### Problema
Separación innecesaria de frontend/backend añadiendo latencia.

### Solución: Astro + Hono Integrado

```typescript
// astro.config.ts
import { defineConfig } from 'astro/config'
import tailwind from '@astrojs/tailwind'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import { tanStackStartRouteIntegration } from '@tanstack/astro-integration'
import cloudflare from '@astrojs/cloudflare'

export default defineConfig({
  output: 'server',
  adapter: cloudflare({
    // Un solo Worker con todo integrado
    mode: 'directory'
  }),
  integrations: [
    tailwind(),
    react(),
    sitemap(),
  ],
  vite: {
    plugins: [
      // PWA plugin
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'Netlabel',
          short_name: 'Netlabel',
          description: 'Independent music label',
          theme_color: '#000000',
          background_color: '#ffffff',
          display: 'standalone',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
          ]
        }
      })
    ]
  }
})
```

```typescript
// src/env.d.ts - Tipos para bindings de Cloudflare
interface Env {
  DB: D1Database
  BUCKET: R2Bucket
  JWT_SECRET: string
  ADMIN_PASSWORD_HASH: string
}

declare global {
  namespace Astro {
    interface Locals {
      db: D1Database
      bucket: R2Bucket
      user: { id: string; email: string } | null
    }
  }
}

export { type Env }
```

```typescript
// src/middleware.ts - Middleware para inyectar bindings
import { defineMiddleware } from 'astro:middleware'
import { verifyRequest } from './lib/auth'

export const onRequest = defineMiddleware((context, next) => {
  // Inyectar bindings en locals para acceso directo
  context.locals.db = context.runtime.env.DB
  context.locals.bucket = context.runtime.env.BUCKET

  // Verificar sesión si existe cookie
  const sessionToken = context.cookies.get('session')
  if (sessionToken) {
    context.locals.user = verifyRequest(sessionToken.value)
  }

  return next()
})
```

---

## 2. SOLUCIÓN: BASE DE DATOS MEJORADA

### Schema Completo con Drizzle

```typescript
// src/db/schema.ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const artists = sqliteTable('artists', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  bioMarkdown: text('bio_markdown'), // ✅ Markdown para biografías
  imageUrl: text('image_url'),
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
  updatedAt: integer('updated_at').default(sql`strftime('%s', 'now')`),
  deletedAt: integer('deleted_at'), // Soft delete
})

export const releases = sqliteTable('releases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  catalogNumber: text('catalog_number').notNull().unique(), // NT001, NT002
  title: text('title').notNull(),
  coverUrl: text('cover_url'),
  releaseDate: integer('release_date'), // Timestamp para ordenar
  type: text('type', { enum: ['album', 'ep', 'single'] }),
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
  updatedAt: integer('updated_at').default(sql`strftime('%s', 'now')`),
  deletedAt: integer('deleted_at'),
})

// Tabla pivot para releases con múltiples artistas
export const releaseArtists = sqliteTable('release_artists', {
  releaseId: integer('release_id').references(() => releases.id, { onDelete: 'cascade' }).notNull(),
  artistId: integer('artist_id').references(() => artists.id, { onDelete: 'cascade' }).notNull(),
  role: text('role', { enum: ['primary', 'remixer', 'featured'] }).default('primary'),
}, (table) => ({
  pk: { primaryKey: true columns: [table.releaseId, table.artistId] }
}))

export const tracks = sqliteTable('tracks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  releaseId: integer('release_id').references(() => releases.id, { onDelete: 'cascade' }).notNull(),
  trackNumber: integer('track_number').notNull(),
  title: text('title').notNull(),
  fileKeyR2: text('file_key_r2').notNull(),
  duration: integer('duration'), // Segundos
  isrc: text('isrc'),
  waveformUrl: text('waveform_url'), // Opcional: visualización
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
})

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['admin', 'editor'] }).default('admin'),
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
})

// Índices (se crean automáticamente con Drizzle)
```

```typescript
// src/db/index.ts
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema'

export function createDB(d1: D1Database) {
  return drizzle(d1, { schema })
}
```

```sql
-- migrations/0001_initial_schema.sql
-- Este archivo se genera con drizzle-kit
CREATE TABLE artists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  bio_markdown TEXT,
  image_url TEXT,
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER DEFAULT (strftime('%s', 'now')),
  deleted_at INTEGER
);

CREATE TABLE releases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  catalog_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  cover_url TEXT,
  release_date INTEGER,
  type TEXT CHECK(type IN ('album', 'ep', 'single')),
  created_at INTEGER DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER DEFAULT (strftime('%s', 'now')),
  deleted_at INTEGER
);

CREATE TABLE release_artists (
  release_id INTEGER NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
  artist_id INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  role TEXT CHECK(role IN ('primary', 'remixer', 'featured')) DEFAULT 'primary',
  PRIMARY KEY (release_id, artist_id)
);

CREATE TABLE tracks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  release_id INTEGER NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
  track_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  file_key_r2 TEXT NOT NULL,
  duration INTEGER,
  isrc TEXT,
  waveform_url TEXT,
  created_at INTEGER DEFAULT (strftime('%s', 'now'))
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT CHECK(role IN ('admin', 'editor')) DEFAULT 'admin',
  created_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Índices
CREATE INDEX idx_artists_slug ON artists(slug);
CREATE INDEX idx_releases_date ON releases(release_date DESC);
CREATE INDEX idx_tracks_release ON tracks(release_id, track_number);
CREATE UNIQUE INDEX idx_tracks_unique ON tracks(release_id, track_number);
```

---

## 3. SOLUCIÓN: AUTENTICACIÓN CON BETTER AUTH

### Configuración de Better Auth para Cloudflare

```bash
npm install better-auth better-auth-cloudflare
```

```typescript
// src/lib/auth.ts
import { betterAuth } from 'better-auth'
import { cloudflareAdapter } from 'better-auth/cloudflare'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import * as schema from '@/db/schema'

export const auth = betterAuth({
  database: drizzleAdapter(schema, {
    provider: 'sqlite',
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Desactivado para desarrollo
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 días
    updateAge: 60 * 60 * 24, // 1 día
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutos
    },
  },
  advanced: {
    cookiePrefix: 'netlabel',
    crossSubDomainCookies: {
      enabled: false,
    },
  },
})
```

```typescript
// src/pages/api/auth/[...auth].ts
import { auth } from '@/lib/auth'
import { createContext } from 'better-auth/cloudflare'

export const onRequest = async (context) => {
  return auth.handler(context.request)
}
```

### Componente de Login (React Island)

```tsx
// src/components/auth/LoginModal.tsx
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})

type LoginFormData = z.infer<typeof loginSchema>

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const json = await response.json()
        throw new Error(json.message || 'Error al iniciar sesión')
      }

      // Recargar para actualizar estado
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md bg-white border-2 border-black p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold uppercase">Admin Login</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-bold mb-1">
              Email
            </label>
            <input
              {...register('email')}
              type="email"
              id="email"
              className="w-full border border-black p-2"
              autoComplete="email"
            />
            {errors.email && (
              <p className="text-red-600 text-sm mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-bold mb-1">
              Contraseña
            </label>
            <input
              {...register('password')}
              type="password"
              id="password"
              className="w-full border border-black p-2"
              autoComplete="current-password"
            />
            {errors.password && (
              <p className="text-red-600 text-sm mt-1">{errors.password.message}</p>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-600 text-red-600 p-3 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-black text-white font-bold py-2 px-4 disabled:opacity-50"
          >
            {isLoading ? 'Iniciando...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  )
}
```

### Middleware de Protección de Rutas Admin

```typescript
// src/middleware.ts (actualizado)
import { defineMiddleware } from 'astro:middleware'
import { verifyRequest } from '@/lib/auth'

const protectedPaths = ['/admin', '/api/admin']

export const onRequest = defineMiddleware(async (context, next) => {
  // Inyectar bindings
  context.locals.db = context.runtime.env.DB
  context.locals.bucket = context.runtime.env.BUCKET

  // Verificar sesión en rutas protegidas
  const isProtectedPath = protectedPaths.some(path =>
    context.url.pathname.startsWith(path)
  )

  if (isProtectedPath) {
    const sessionToken = context.cookies.get('netlabel_session')
    if (!sessionToken) {
      return context.redirect('/login?redirect=' + context.url.pathname)
    }

    const session = await verifyRequest(sessionToken.value)
    if (!session) {
      return context.redirect('/login?redirect=' + context.url.pathname)
    }
    context.locals.user = session.user
  }

  return next()
})
```

---

## 4. SOLUCIÓN: BIOTRAFÍAS EN MARKDOWN

### Configuración MDX en Astro

```bash
npm install @astrojs/mdx remark-gfm rehype-slug rehype-autolink-headings
```

```typescript
// astro.config.ts (actualizado)
import mdx from '@astrojs/mdx'

export default defineConfig({
  // ...
  integrations: [
    // ...
    mdx({
      remarkPlugins: [remarkGfm],
      rehypePlugins: [rehypeSlug, [rehypeAutolinkHeadings, { behavior: 'wrap' }]],
    }),
  ],
})
```

### Componente para Renderizar Markdown

```tsx
// src/components/ui/Markdown.astro
---
interface Props {
  content: string
}

const { content } = Astro.props
---

<article class="prose prose-sm max-w-none">
  <Content set:html={content} />
</article>

<style>
  .prose {
    /* Estilos minimalistas */
    color: #000;
    line-height: 1.6;
  }
  .prose h1, .prose h2, .prose h3 {
    text-transform: uppercase;
    font-weight: 700;
    margin-top: 1.5em;
    margin-bottom: 0.5em;
  }
  .prose h1 { font-size: 1.5rem; }
  .prose h2 { font-size: 1.25rem; }
  .prose h3 { font-size: 1.1rem; }
  .prose p { margin-bottom: 1em; }
  .prose a {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .prose a:hover {
    background: #000;
    color: #fff;
    text-decoration: none;
  }
  .prose ul {
    list-style: disc;
    padding-left: 1.5em;
    margin-bottom: 1em;
  }
  .prose blockquote {
    border-left: 2px solid #000;
    padding-left: 1em;
    font-style: italic;
  }
</style>
```

### Endpoint con Bio Convertida

```typescript
// src/pages/api/artists/[slug].ts
import { createDB } from '@/db'
import { artists, releases, tracks } from '@/db/schema'
import { eq, desc } from 'drizzle-orm'
import { markdownToHtml } from '@/lib/markdown'

export async function GET({ params, locals }) {
  const db = createDB(locals.db)

  const artist = await db.query.artists.findFirst({
    where: eq(artists.slug, params.slug),
    with: {
      releases: {
        with: {
          tracks: true,
        },
        orderBy: [desc(releases.releaseDate)],
      },
    },
  })

  if (!artist) {
    return new Response('Not Found', { status: 404 })
  }

  // Convertir markdown a HTML
  const bioHtml = await markdownToHtml(artist.bioMarkdown || '')

  return Response.json({
    ...artist,
    bioHtml,
  })
}
```

### Utilidad de Markdown

```typescript
// src/lib/markdown.ts
import { compile } from '@mdx-js/mdx'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'

export async function markdownToHtml(markdown: string): Promise<string> {
  const { value } = await compile(markdown, {
    outputFormat: 'html',
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug, rehypeStringify],
  })

  return value.toString()
}
```

### Admin Editor con Markdown Preview

```tsx
// src/components/admin/MarkdownEditor.tsx
import { useState, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'

interface MarkdownEditorProps {
  name: string
  label: string
}

export function MarkdownEditor({ name, label }: MarkdownEditorProps) {
  const { register, watch } = useFormContext()
  const content = watch(name) || ''
  const [preview, setPreview] = useState('')

  useEffect(() => {
    // Debounce preview
    const timer = setTimeout(async () => {
      const response = await fetch('/api/markdown/preview', {
        method: 'POST',
        body: JSON.stringify({ markdown: content }),
      })
      const html = await response.text()
      setPreview(html)
    }, 300)
    return () => clearTimeout(timer)
  }, [content])

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-bold mb-1">{label}</label>
        <textarea
          {...register(name)}
          className="w-full h-64 border border-black p-2 font-mono text-sm"
          placeholder="Escribe en Markdown..."
        />
      </div>
      <div>
        <label className="block text-sm font-bold mb-1">Preview</label>
        <div
          className="w-full h-64 border border-black p-4 overflow-auto prose prose-sm"
          dangerouslySetInnerHTML={{ __html: preview }}
        />
      </div>
    </div>
  )
}
```

---

## 5. SOLUCIÓN: STREAMING DE AUDIO ÓPTIMO

### R2 Signed URLs para Streaming Directo

```typescript
// src/lib/r2.ts
import type { R2Bucket } from '@cloudflare/workers-types'

const R2_PUBLIC_DOMAIN = 'https://pub-xxxxxxxxx.r2.dev' // Tu dominio R2 público

export interface SignedUrlOptions {
  expiresIn?: number // Segundos
}

export async function getSignedUrl(
  bucket: R2Bucket,
  key: string,
  options: SignedUrlOptions = {}
): Promise<string> {
  const { expiresIn = 3600 } = options

  // Opción 1: Usar R2 presigned URLs (Cloudflare soporta HMAC)
  // Opción 2: Si el bucket es público, URL directa
  // Opción 3: Para control granular, usar signed URLs con HMAC

  // Para simplificar: URL directa si es público
  if (key.startsWith('tracks/')) {
    return `${R2_PUBLIC_DOMAIN}/${key}`
  }

  // Para otros archivos, generar URL firmada
  const url = await new Promise<string>((resolve, reject) => {
    // Implementar firma HMAC si needed
    resolve(`${R2_PUBLIC_DOMAIN}/${key}`)
  })

  return url
}

export async function uploadToR2(
  bucket: R2Bucket,
  key: string,
  file: File | ArrayBuffer,
  metadata?: Record<string, string>
): Promise<{ key: string; url: string }> {
  const arrayBuffer = file instanceof File ? await file.arrayBuffer() : file

  await bucket.put(key, arrayBuffer, {
    customMetadata: metadata,
    httpMetadata: {
      contentType: file instanceof File ? file.type : 'application/octet-stream',
    },
  })

  return {
    key,
    url: await getSignedUrl(bucket, key),
  }
}
```

### Endpoint para Upload (Admin)

```typescript
// src/pages/api/admin/upload.ts
import { z } from 'zod'
import { uploadToR2 } from '@/lib/r2'
import { randomUUID } from 'crypto'

const uploadSchema = z.object({
  fileType: z.enum(['cover', 'track']),
})

export async function POST({ request, locals }) {
  // Verificar autenticación
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File
  const fileType = formData.get('type') as string

  if (!file) {
    return new Response('No file provided', { status: 400 })
  }

  // Validar tipo
  const isAudio = file.type.startsWith('audio/')
  const isImage = file.type.startsWith('image/')

  if (!isAudio && !isImage) {
    return new Response('Invalid file type', { status: 400 })
  }

  // Generar clave única
  const ext = file.name.split('.').pop()
  const key = isAudio
    ? `tracks/${randomUUID()}.${ext}`
    : `covers/${randomUUID()}.${ext}`

  // Subir a R2
  const result = await uploadToR2(locals.bucket, key, file, {
    originalName: file.name,
    uploadedAt: new Date().toISOString(),
    uploadedBy: locals.user.id,
  })

  return Response.json(result)
}
```

### Componente Upload con Progreso

```tsx
// src/components/admin/FileUpload.tsx
import { useState, useCallback } from 'react'
import { Upload, X } from 'lucide-react'

interface FileUploadProps {
  type: 'cover' | 'track'
  onUploadComplete: (url: string, key: string) => void
  accept?: string
}

export function FileUpload({ type, onUploadComplete, accept }: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)

  const uploadFile = useCallback(async (file: File) => {
    setIsUploading(true)
    setProgress(0)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)

    const xhr = new XMLHttpRequest()

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        setProgress(Math.round((e.loaded / e.total) * 100))
      }
    }

    xhr.onload = () => {
      if (xhr.status === 200) {
        const result = JSON.parse(xhr.responseText)
        setUploadedUrl(result.url)
        onUploadComplete(result.url, result.key)
      }
      setIsUploading(false)
    }

    xhr.open('POST', '/api/admin/upload')
    xhr.send(formData)
  }, [type, onUploadComplete])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadFile(file)
    }
  }

  return (
    <div className="border-2 border-dashed border-black p-8 text-center">
      {uploadedUrl ? (
        <div className="space-y-2">
          {type === 'cover' && (
            <img src={uploadedUrl} alt="Uploaded" className="w-32 h-32 object-cover mx-auto" />
          )}
          <p className="text-sm font-mono">{uploadedUrl.split('/').pop()}</p>
          <button
            onClick={() => {
              setUploadedUrl(null)
              onUploadComplete('', '')
            }}
            className="text-red-600 text-sm flex items-center justify-center gap-1"
          >
            <X size={14} /> Remove
          </button>
        </div>
      ) : (
        <div>
          <label className="cursor-pointer">
            <input
              type="file"
              accept={accept || (type === 'cover' ? 'image/*' : 'audio/*')}
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="mx-auto mb-2" size={32} />
            <p className="font-bold">
              {isUploading ? `Uploading... ${progress}%` : 'Click to upload'}
            </p>
            {isUploading && (
              <div className="w-full bg-gray-200 h-2 mt-2">
                <div className="bg-black h-2 transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
          </label>
        </div>
      )}
    </div>
  )
}
```

---

## 6. SOLUCIÓN: AUDIO PLAYER CON PERSISTENCIA

### Player React Island con View Transition

```tsx
// src/components/player/AudioPlayer.tsx
import { useState, useEffect, useRef } from 'react'
import { Play, Pause, SkipForward, SkipBack, X, List } from 'lucide-react'

interface Track {
  id: string
  title: string
  artist: string
  url: string
  duration?: number
}

interface PlaylistState {
  tracks: Track[]
  currentIndex: number
  isPlaying: boolean
}

const STORAGE_KEY = 'netlabel_playlist'

export function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playlist, setPlaylist] = useState<PlaylistState>(() => {
    // Persistir playlist
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        return {
          ...parsed,
          isPlaying: false, // No auto-play al cargar
        }
      }
    }
    return { tracks: [], currentIndex: -1, isPlaying: false }
  })
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false)

  // Guardar playlist cuando cambie
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(playlist))
  }, [playlist])

  const currentTrack = playlist.tracks[playlist.currentIndex]

  const play = () => {
    audioRef.current?.play()
    setPlaylist((p) => ({ ...p, isPlaying: true }))
  }

  const pause = () => {
    audioRef.current?.pause()
    setPlaylist((p) => ({ ...p, isPlaying: false }))
  }

  const next = () => {
    if (playlist.currentIndex < playlist.tracks.length - 1) {
      const nextIndex = playlist.currentIndex + 1
      setPlaylist((p) => ({ ...p, currentIndex: nextIndex, isPlaying: true }))
    }
  }

  const prev = () => {
    if (playlist.currentIndex > 0) {
      const prevIndex = playlist.currentIndex - 1
      setPlaylist((p) => ({ ...p, currentIndex: prevIndex, isPlaying: true }))
    }
  }

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  const removeFromPlaylist = (index: number) => {
    setPlaylist((p) => {
      const newTracks = p.tracks.filter((_, i) => i !== index)
      const newIndex = index === p.currentIndex ? -1 :
                       index < p.currentIndex ? p.currentIndex - 1 :
                       p.currentIndex
      return { ...p, tracks: newTracks, currentIndex: newIndex }
    })
  }

  const clear = () => {
    pause()
    setPlaylist({ tracks: [], currentIndex: -1, isPlaying: false })
  }

  // Exponer función global para agregar tracks
  useEffect(() => {
    ;(window as any).addToPlaylist = (track: Track) => {
      setPlaylist((p) => {
        const existingIndex = p.tracks.findIndex((t) => t.id === track.id)
        if (existingIndex >= 0) {
          return { ...p, currentIndex: existingIndex, isPlaying: true }
        }
        const newTracks = [...p.tracks, track]
        const newIndex = p.tracks.length
        return { tracks: newTracks, currentIndex: newIndex, isPlaying: true }
      })
    }
  }, [])

  // Con transition:persist, el player sigue reproduciendo
  return (
    <div transition:persist="audio-player" transition:persist-props="src">
      <audio
        ref={audioRef}
        src={currentTrack?.url}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={next}
        onPlay={() => setPlaylist((p) => ({ ...p, isPlaying: true }))}
        onPause={() => setPlaylist((p) => ({ ...p, isPlaying: false }))}
      />

      <div className="fixed bottom-0 left-0 w-full md:w-96 bg-black text-white z-50">
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-2 border-b border-gray-800 text-xs uppercase">
          <button onClick={() => setIsPlaylistOpen(!isPlaylistOpen)}>
            <List size={16} />
          </button>
          <span>{playlist.isPlaying ? 'Now Playing' : 'Paused'}</span>
          <button onClick={() => setPlaylist((p) => ({ ...p, isPlaying: false }))}>
            <X size={16} />
          </button>
        </div>

        {/* Current Track */}
        {currentTrack ? (
          <>
            <div className="px-4 py-3">
              <p className="font-bold truncate">{currentTrack.title}</p>
              <p className="text-sm text-gray-400 truncate">{currentTrack.artist}</p>
            </div>

            {/* Timeline */}
            <div className="px-4 pb-2">
              <input
                type="range"
                min="0"
                max={duration || 0}
                value={currentTime}
                onChange={(e) => seek(Number(e.target.value))}
                className="w-full h-1 bg-gray-700 appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center items-center gap-6 py-3 border-t border-gray-800">
              <button onClick={prev}><SkipBack size={20} /></button>
              <button
                onClick={playlist.isPlaying ? pause : play}
                className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center"
              >
                {playlist.isPlaying ? <Pause size={20} /> : <Play size={20} />}
              </button>
              <button onClick={next}><SkipForward size={20} /></button>
            </div>
          </>
        ) : (
          <div className="px-4 py-3 text-center text-sm text-gray-400">
            No tracks in playlist
          </div>
        )}

        {/* Playlist Drawer */}
        {isPlaylistOpen && (
          <div className="border-t border-gray-800 max-h-48 overflow-y-auto">
            {playlist.tracks.map((track, index) => (
              <div
                key={track.id}
                className={`flex justify-between items-center px-4 py-2 hover:bg-gray-900 ${
                  index === playlist.currentIndex ? 'bg-gray-900' : ''
                }`}
              >
                <button
                  onClick={() => setPlaylist((p) => ({ ...p, currentIndex: index, isPlaying: true }))}
                  className="flex-1 text-left"
                >
                  <p className="text-sm font-medium truncate">{track.title}</p>
                  <p className="text-xs text-gray-400 truncate">{track.artist}</p>
                </button>
                <button
                  onClick={() => removeFromPlaylist(index)}
                  className="text-red-500 hover:text-red-400"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            {playlist.tracks.length > 0 && (
              <button
                onClick={clear}
                className="w-full py-2 text-xs text-gray-400 hover:text-white border-t border-gray-800"
              >
                Clear Playlist
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
```

---

## 7. ESTRUCTURA DE PROYECTO FINAL

```
netlabel-ninjatune-clone/
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── FileUpload.tsx
│   │   │   ├── MarkdownEditor.tsx
│   │   │   ├── ReleaseForm.tsx
│   │   │   └── ArtistForm.tsx
│   │   ├── player/
│   │   │   └── AudioPlayer.tsx           # React Island con transition:persist
│   │   ├── ui/
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── Markdown.astro
│   │   ├── Navbar.astro
│   │   └── Footer.astro
│   ├── db/
│   │   ├── schema.ts
│   │   └── index.ts
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── markdown.ts
│   │   └── r2.ts
│   ├── layouts/
│   │   └── Layout.astro
│   ├── pages/
│   │   ├── index.astro                   # Home (releases)
│   │   ├── artists/
│   │   │   ├── index.astro               # Lista de artistas
│   │   │   └── [slug].astro              # Detalle de artista
│   │   ├── releases/
│   │   │   └── [slug].astro              # Detalle de release
│   │   ├── admin/
│   │   │   ├── index.astro               # Dashboard
│   │   │   ├── releases/
│   │   │   │   ├── index.astro
│   │   │   │   └── new.astro
│   │   │   └── artists/
│   │   │       ├── index.astro
│   │   │       └── new.astro
│   │   ├── login.astro
│   │   └── api/
│   │       ├── auth/
│   │       │   └── [...auth].ts
│   │       ├── admin/
│   │       │   ├── upload.ts
│   │       │   ├── releases.ts
│   │       │   └── artists.ts
│   │       └── markdown/
│   │           └── preview.ts
│   ├── styles/
│   │   └── global.css
│   ├── env.d.ts
│   └── middleware.ts
├── public/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── manifest.webmanifest
├── migrations/
│   └── 0001_initial_schema.sql
├── drizzle.config.ts
├── wrangler.toml
├── package.json
└── tsconfig.json
```

---

## 8. CONFIGURACIÓN ADICIONAL

### wrangler.toml

```toml
name = "netlabel"
compatibility_date = "2024-01-01"
compatibility_flags = ["nodejs_compat"]

[[d1_databases]]
binding = "DB"
database_name = "netlabel-db"
database_id = "tu-database-id"

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "netlabel-media"

[vars]
ENVIRONMENT = "production"

# Secrets (set with: wrangler secret put JWT_SECRET)
# JWT_SECRET = "tu-secret"
```

### drizzle.config.ts

```typescript
import type { Config } from 'drizzle-kit'

export default {
  schema: './src/db/schema.ts',
  out: './migrations',
  driver: 'd1',
  dbCredentials: {
    wranglerConfigPath: 'wrangler.toml',
    dbName: 'netlabel-db',
  },
} satisfies Config
```

### package.json scripts

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "wrangler d1 migrations apply netlabel-db --local",
    "db:studio": "drizzle-kit studio",
    "auth:generate": "openssl rand -base64 32"
  }
}
```

---

## 9. ORDEN DE IMPLEMENTACIÓN

### Fase 1: Fundamentos (1-2 días)
1. Inicializar proyecto con Astro + integraciones
2. Configurar Drizzle + D1 local
3. Crear schema inicial
4. Setup de Tailwind

### Fase 2: Auth (1 día)
5. Configurar Better Auth
6. Crear página de login
7. Middleware de protección
8. Crear usuario admin inicial

### Fase 3: Admin CRUD (2-3 días)
9. Formularios con React Hook Form + Zod
10. Crear/Editar artistas (con Markdown)
11. Crear/Editar releases
12. Upload de archivos a R2

### Fase 4: Frontend Público (2-3 días)
13. Página home con releases
14. Página de artistas
15. Detalle de artista con bio markdown
16. Audio player con persistencia

### Fase 5: PWA + Optimización (1-2 días)
17. Configurar PWA
18. Service worker para cache
19. Optimización de imágenes
20. Testing y deploy

---

*Plan de implementación v1.0 - 2025-01-14*
