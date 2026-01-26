# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A netlabel website inspired by Ninja Tune's design and functionality. The site features a releases catalog, artist roster, and a persistent floating audio player for streaming music.

**Current State:** Implemented with Astro 5, React 18, Cloudflare Workers/Pages, D1 database, and R2 storage. Dev server running on localhost:8788.

## Tech Stack

- **Frontend:** Astro 5 (SSR) + React 18 (Islands) + TailwindCSS v4
- **State Management:** Nano Stores (shared client state, auth, theme)
- **Backend:** Cloudflare Pages Functions (via @astrojs/cloudflare)
- **Database:** Cloudflare D1 (SQLite) with Drizzle ORM
- **Storage:** Cloudflare R2 (audio files, images) + archive.org fallback
- **Auth:** Custom scrypt implementation (Better Auth removed - incompatible with Workers)
- **Deployment:** Cloudflare Pages with Functions

## Important Fixes & Known Issues

### Critical Fixes Applied:
1. **React 18 required** - React 19 is NOT compatible with Cloudflare Workers (MessageChannel not defined)
2. **Middleware bindings** - Access via `locals.runtime.env` NOT `locals.env`
3. **Site config required** - `site: 'http://localhost:8788'` in astro.config.mjs prevents "Invalid URL string" errors
4. **Template literal syntax** - Avoid nested `{}` in Astro template expressions, use `data-*` attributes with inline `onclick` instead
5. **Auth** - Better Auth replaced with custom scrypt implementation for Cloudflare Workers compatibility
6. **NULL comparisons** - Use `isNull(column)` instead of `eq(column, null)` in Drizzle queries
7. **Login persistence** - Implemented Nano Stores for auth state that persists across ViewTransitions
8. **Dark mode persistence** - Implemented Nano Stores for theme that persists across navigations

### Known Issues:
- Wrangler shows warnings about JSX runtime in markdown chunks (harmless)

### Deployment Configuration (CRITICAL):
- **Build command**: Use `npm run build` ONLY (not `npm run build && npx wrangler versions upload`)
- **Output directory**: `dist` (configured in wrangler.toml as `pages_build_output_dir`)
- **Deploy method**: Cloudflare Pages auto-deploy from Git OR manual `npm run deploy`
- **DO NOT use** `wrangler versions upload` - that's for Workers, not Pages
- **Bindings**: Automatically read from wrangler.toml in Cloudflare Pages
- See `DEPLOY.md` for complete deployment guide

## R2 Configuration & Best Practices

### Bucket Setup
- **Bucket name**: `netlabel-media`
- **Binding**: `BUCKET` (in wrangler.toml)
- **Mode**: `remote = true` (uses real R2 during development)
- **Public access**: Available but NOT recommended for direct use

### ⚠️ IMPORTANT: File Serving Strategy

**✅ RECOMMENDED (Production):**
All files served through worker endpoints:
- Images/covers: `/api/files/image/timestamp/uuid.jpg`
- Audio tracks: `/api/stream/[id]` (with fallback to archive.org)

**Benefits:**
- Full access control
- Custom cache headers
- URL independence (can change buckets without breaking links)
- Protection against hotlinking
- Analytics and monitoring
- Future image transformation support

**❌ NOT RECOMMENDED:**
Direct R2 public URLs (`https://pub-xxx.r2.dev/...`):
- No access control
- Fixed URLs (hard to migrate)
- No analytics
- Vulnerable to abuse

### Configuration

```toml
# wrangler.toml
[vars]
USE_DIRECT_R2_URLS = "false"  # Keep as false for production
```

### File Endpoints

1. **`/api/files/[...path]`** - Unified file serving
   - Handles images, documents, etc.
   - Automatic cache headers
   - ETag support
   - Content-Type detection

2. **`/api/stream/[id]`** - Audio streaming
   - Range request support
   - R2 primary → archive.org fallback
   - Optimized for audio playback

3. **`/api/admin/upload`** - File upload
   - Authentication required
   - File validation (type, size)
   - Automatic metadata
   - Returns worker URL (not direct R2)

### Commands
```bash
# List buckets
npx wrangler r2 bucket list

# Check public URL (for reference only)
npx wrangler r2 bucket dev-url get netlabel-media

# Upload file directly (testing only)
npx wrangler r2 object put netlabel-media/test.jpg --file ./test.jpg
```

### See Also
- `docs/r2-best-practices.md` - Comprehensive guide on security, performance, and cost optimization

## Project Structure

```
src/
├── components/
│   ├── admin/              # Admin forms (SettingsForm, FileUpload, MarkdownEditor, FormInput, ArtistForm)
│   ├── player/             # AudioPlayer (draggable, persistent, localStorage)
│   ├── ui/                 # Modal, Card, Markdown renderer
│   ├── Navbar.astro        # Site navigation (includes Nano Stores components)
│   ├── Footer.astro        # Site footer
│   ├── NavbarAuth.tsx      # Auth section using Nano Stores (transition:persist)
│   └── DarkModeToggle.tsx  # Theme toggle using Nano Stores (transition:persist)
├── stores/
│   ├── auth.ts             # Nano Store for authentication state
│   └── theme.ts            # Nano Store for dark mode state
├── db/
│   ├── schema.ts           # Drizzle schema (artists, releases, tracks, users, sessions)
│   └── index.ts            # Database client factory
├── layouts/
│   └── Layout.astro        # Base layout with ViewTransitions + Nano Stores init
├── lib/
│   ├── auth.ts             # Legacy Better Auth (not used)
│   ├── markdown.ts         # Markdown to HTML converter (marked)
│   └── utils.ts            # Helper functions (cn, slugify, etc.)
├── middleware.ts           # Astro middleware (DB injection, session verification)
├── pages/
│   ├── api/                # API routes
│   │   ├── admin/
│   │   │   ├── import/pueblo-nuevo.ts  # Import from JSON
│   │   │   ├── migrate-to-r2.ts        # archive.org → R2 migration
│   │   │   ├── init.ts                  # Reset admin password
│   │   │   ├── reset-password.ts       # Reset password endpoint
│   │   │   ├── settings.ts             # Site settings CRUD (GET, PUT)
│   │   │   └── ...CRUD endpoints
│   │   ├── auth/             # Custom auth (scrypt)
│   │   │   ├── sign-in/email.ts
│   │   │   └── sign-out.ts
│   │   └── stream/[key].ts   # Audio streaming (R2 → archive.org fallback)
│   ├── admin/              # Admin dashboard, settings, and CRUD forms
│   ├── artists/            # Artist listing and detail pages
│   ├── index.astro         # Home (releases grid with animations)
│   ├── releases/           # Release listing and detail pages
│   └── login.astro         # Login page
└── styles/
    └── global.css          # Tailwind v4 + custom brutalist styles
```

## Database Schema

```typescript
// Key tables
artists (id, slug, name, bioMarkdown, imageUrl, createdAt, deletedAt)
releases (id, slug, catalogNumber, title, coverUrl, releaseDate, type, description, licenseUrl, createdAt, deletedAt)
releaseArtists (releaseId, artistId) // Junction table
tracks (id, releaseId, trackNumber, title, fileKeyR2, fallbackUrl, duration, createdAt)
users (id, email, passwordHash, role, createdAt)
sessions (id, userId, expiresAt, createdAt)
siteSettings (id, siteName, siteUrl, logoUrl, faviconUrl, slogan, description, story, metaTitle, metaDescription, metaKeywords, socialUrls, contactEmail, footerText, createdAt, updatedAt)
```

**Dual audio source:**
- `fileKeyR2`: R2 storage key (primary)
- `fallbackUrl`: archive.org URL (fallback)

## Development Commands

**Desarrollo con Hot Reload (Recomendado):**
```bash
npm run dev           # Astro dev server con hot-reload en puerto 8788
                      # ⚠️ Puede tener limitaciones con D1/R2 bindings
```

**Desarrollo con Wrangler (Completo, sin hot-reload):**
```bash
./dev-start.sh        # Inicialización completa: migraciones + datos + servidor
                      # Usa wrangler en puerto 8788 (más cercano a producción)
                      # Requiere rebuild manual después de cambios
```

**Desarrollo con Auto-Rebuild (Experimental):**
```bash
./dev-watch.sh        # Watch mode: detecta cambios y hace rebuild automático
                      # Requiere inotify-tools: sudo apt-get install inotify-tools
```

**Otros comandos:**
```bash
npm run dev:wrangler  # Build + wrangler con live-reload
npm run dev:build     # Build + start wrangler (sin live-reload)
npm run dev:server    # Solo wrangler (requiere build previo)
npm run build         # Build para producción
npm run db:migrate    # Ejecutar migraciones D1 (local)
./clear-sw-cache.sh   # Limpiar caché del Service Worker
```

**Recomendaciones:**
- **Para cambios rápidos de UI/CSS**: Usa `npm run dev` (hot-reload instantáneo)
- **Para testing de APIs/DB**: Usa `./dev-start.sh` o `./dev-watch.sh` (acceso completo a D1/R2)
- **Primera vez**: Usa `./dev-start.sh` para inicializar datos y admin

## Service Worker Cache Issues

The app uses a Service Worker for offline support. After code changes, you may see stale content:

**Quick fix:**
- Hard reload: `Ctrl+Shift+R` (Linux/Windows) or `Cmd+Shift+R` (Mac)

**Automated fix:**
```bash
./clear-sw-cache.sh  # Unregisters SW and clears cache
```

**Built into dev-start.sh:**
The `dev-start.sh` script automatically touches `public/sw.js` to force SW updates.

## Key Patterns

### Database Access in Astro Pages
```astro
---
import { createDB } from '@/db'
const db = createDB(Astro.locals.db)
const releasesData = await db.select().from(releases).limit(24)
---
```

### Middleware Pattern (CRITICAL)
```typescript
// Bindings are in locals.runtime.env, NOT locals.env
const runtime = (locals as any).runtime
const env = runtime?.env
if (env?.netlabel_db) {
  context.locals.db = env.netlabel_db
  context.locals.bucket = env.BUCKET
}
```

### Add Track to Audio Player
```html
<button
  data-track-id={track.id}
  data-track-title={track.title}
  data-track-artist={artist.name}
  data-track-url={`/api/stream/${track.id}`}  // Use track ID, not fileKeyR2
  onclick="if(window.netlabel) { window.netlabel.addToPlaylist({ id: this.dataset.trackId, title: this.dataset.trackTitle, artist: this.dataset.trackArtist, url: this.dataset.trackUrl }) }"
>
  Play
</button>
```

### Audio Player Features
- **Draggable:** Use the drag handle (GripVertical icon) to move player anywhere
- **Persistent:** Survives page navigations via `transition:persist`
- **Dual streaming:** R2 primary → archive.org fallback
- **LocalStorage:** Playlist and position persist across sessions

## State Management with Nano Stores

Astro recommends **Nano Stores** for sharing state between components and islands. This project uses Nano Stores for:

### Installation
```bash
npm install nanostores @nanostores/react
```

### Auth Store (`src/stores/auth.ts`)
```typescript
import { atom } from 'nanostores'

export const isLoggedIn = atom<boolean>(false)

// Auto-checks session cookie every second
// Components subscribe with: useStore(isLoggedIn)
```

### Theme Store (`src/stores/theme.ts`)
```typescript
import { atom } from 'nanostores'

export const isDark = atom<boolean>(false)

// Reads from localStorage or system preference
// Toggle function applies changes to document
```

### Usage in React Components
```tsx
import { useStore } from '@nanostores/react'
import { isLoggedIn } from '@/stores/auth'

function MyComponent() {
  const authenticated = useStore(isLoggedIn)
  // Component re-renders when store changes
}
```

### Persistence Across Navigations
Components using Nano Stores with `transition:persist` maintain their state:
```astro
<NavbarAuth client:load transition:persist />
<!-- This component keeps auth state across page navigations -->
```

### Benefits
- **Framework-agnostic:** Works with React, Vue, Svelte, Solid
- **Ultra lightweight:** Less than 1KB with zero dependencies
- **Auto-reactivity:** `useStore()` automatically subscribes to changes
- **ViewTransitions compatible:** Stores persist during SPA navigations

## Middleware & Session Verification

The middleware verifies user sessions on every request:

```typescript
// src/middleware.ts
const sessionToken = cookies.get('netlabel_session')?.value

if (sessionToken && env?.netlabel_db) {
  // Verify session in DB and set locals.user
  const sessionData = await db
    .select({ user: {...}, expiresAt })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.id, sessionToken))

  if (sessionData[0]?.expiresAt > now) {
    context.locals.user = sessionData[0].user
  }
}
```

## Wrangler Configuration

- **Binding name:** `netlabel_db` (NOT `DB`)
- **Compatibility date:** `2024-09-23` (for Node module prefixing)
- **Pages output:** `dist/`

## Admin Credentials

- **Email:** `admin@netlabel.com`
- **Password:** `admin123`

Use `/api/admin/reset-password` to reset if needed.

## Import/Migration System

### Admin UI (Recommended)

**Import Page (`/admin/import`):**
- Upload JSON files for bulk import
- Preview data before importing (releases, tracks, artists)
- One-click Pueblo Nuevo import
- Visual validation and error reporting
- Progress tracking and results display

**R2 Migration Page (`/admin/migrate`):**
- Migrate audio files from archive.org to R2
- View migration status (total, migrated, pending, progress)
- Batch migration (1, 5, or 10 tracks at a time)
- Bulk migration (migrate all pending tracks)
- Detailed results with file sizes and errors
- **IMPORTANT:** Maintains BOTH sources (R2 + archive.org backup)

### API Endpoints

```bash
# Generic netlabel import (POST JSON body)
POST /api/admin/import/netlabel

# Import bundled Pueblo Nuevo data
POST /api/admin/import/pueblo-nuevo
GET  /api/admin/import/pueblo-nuevo  # Preview

# Migrate tracks from archive.org to R2
GET  /api/admin/migrate-to-r2       # Check status
POST /api/admin/migrate-to-r2       # Migrate (body: {limit, releaseId, trackId})
```

### CLI Scripts

```bash
# Generic import (any netlabel)
./scripts/import-netlabel.sh <site-url> <json-file>

# Generate JSON from archive.org
python scripts/scrape-netlabel.py <collection-id>
```

### Dual Audio Sources (R2 + archive.org)

Tracks maintain **TWO URLs for redundancy:**
- **`fileKeyR2`**: Cloudflare R2 storage (fast, primary)
- **`fallbackUrl`**: archive.org URL (backup, always kept)

**Streaming priority:**
1. Try R2 first (if `fileKeyR2` exists)
2. Fallback to archive.org (if R2 fails or missing)

See `IMPORT_NETLABELS.md` and `R2_MIGRATION.md` for complete guides.

## Site Settings

The admin settings page at `/admin/settings` allows full netlabel configuration:

**Features:**
- **Identity:** Site name, URL, logo, favicon, slogan
- **Description & Story:** Markdown editors with live preview
- **SEO:** Meta title, description, keywords
- **Social Links:** SoundCloud, Bandcamp, Instagram, Twitter/X, YouTube, Spotify, Discord, Telegram
- **Contact:** Email and footer text

**Components:**
- `SettingsForm` (`src/components/admin/SettingsForm.tsx`) - React Hook Form with file uploads
- `MarkdownEditor` - Live preview via `/api/admin/markdown/preview`
- `FileUpload` - R2 upload with progress tracking

**API:**
- `GET /api/admin/settings` - Fetch current settings
- `PUT /api/admin/settings` - Update settings (requires auth)

## Web Interface Guidelines Compliance

The project follows Web Interface Guidelines for accessibility and UX:

**Implemented fixes:**
- All icon-only buttons have descriptive `aria-label` attributes
- All inputs use `focus-visible:` instead of `focus:` for keyboard navigation
- All images have explicit `width` and `height` attributes
- Ellipsis characters ("…") instead of three dots ("...")
- Touch-action manipulation on sliders for mobile
- `overscroll-behavior: contain` on modals
- `color-scheme: dark` CSS for proper form styling
- Proper `autocomplete` attributes on registration form

See `docs/web-interface-fixes.md` for complete checklist.

## Admin Dashboard

Accessible at `/admin` with:
- Stats overview (artists, releases, tracks counts)
- Quick actions grid for common tasks
- Links to: Add Artist/Release, Manage Artists/Releases, Settings
- Requires authentication (see Admin Credentials above)

## Visual Design System

The project uses a **brutalist/edgy aesthetic** inspired by Ninja Tune:

### Typography
- **Display:** `Bebas Neue` (headings, large titles)
- **Body:** `Space Grotesk` (content)
- **Mono:** `JetBrains Mono` (code, data)

### Color Palette
- **Light mode:** Off-white (#f5f5f0) with orange (#ff3d00) and cyan (#00e5ff) accents
- **Dark mode:** Near-black (#0a0a0a) with vibrant accents

### Design Tokens
```css
--font-display: 'Bebas Neue', sans-serif
--font-body: 'Space Grotesk', sans-serif
--font-mono: 'JetBrains Mono', monospace
--accent: #ff3d00
--accent-secondary: #00e5ff
```

### Key Styles
- **Buttons:** Brutalist with offset shadows (`.btn-brutalist`)
- **Cards:** Border-2 with corner accents (`.corner-accent`)
- **Animations:** `slideUp` with stagger delays
- **Marquee:** Scrolling text decoration
- **Noise texture:** Subtle background overlay

### CSS Classes
```css
.stat-card        /* Stats with left accent border */
.badge            /* Small status badges */
.release-card     /* Album cards with hover effects */
.section-header   /* Headers with separator lines */
.link-accent      /* Links with animated underline */
```
