# Netlabel - Independent Music Label

A netlabel website inspired by Ninja Tune, built with Astro, React 18, and Cloudflare Workers.

## Features

- 🎵 **Streaming audio player** - Persistent, draggable player with playlist
- 🔄 **Dual audio source** - R2 storage primary, archive.org fallback
- 👥 **Artist roster** - Markdown biographies, release associations
- 💿 **Release catalog** - Albums, EPs, singles with track listings
- 🔐 **Admin dashboard** - Full CRUD for artists, releases, tracks
- 📤 **File upload system** - Drag & drop uploads for images and audio tracks
- 📦 **Import system** - Import from external sources (Pueblo Nuevo)
- 🌐 **Migration tools** - archive.org → R2 audio migration
- 🔧 **URL migration** - R2 public URLs → Worker endpoints
- 📱 **PWA support** - Progressive Web App ready
- 🎨 **Minimalist design** - Black & white, Ninja Tune inspired
- ⚡ **Edge deployment** - Cloudflare Workers/Pages

## Tech Stack

- **Frontend**: Astro 5, React 18, TailwindCSS v4
- **Backend**: Cloudflare Pages Functions
- **Database**: Cloudflare D1 (SQLite) + Drizzle ORM
- **Storage**: Cloudflare R2 (served via Worker endpoints)
- **Auth**: Custom scrypt implementation
- **State**: Nano Stores (auth, theme, player state)
- **Deployment**: Cloudflare Pages

## Development

### Prerequisites

- Node.js 18+
- npm or pnpm
- Wrangler CLI (for Cloudflare)

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The site will be available at `http://localhost:8788`

### Database Setup

```bash
# Run migrations (local)
npx wrangler d1 execute netlabel-db --local --file=migrations/0001_initial_schema.sql
npx wrangler d1 execute netlabel-db --local --file=migrations/0002_add_fallback_urls.sql

# Or use the npm script
npm run db:migrate
```

### Admin Access

Default credentials:
- **Email**: `admin@netlabel.com`
- **Password**: `admin123`

To reset password:
```bash
curl -X POST http://localhost:8788/api/admin/reset-password \
  -H "Content-Type": application/json" \
  -d '{"email":"admin@netlabel.com","newPassword":"your-new-password"}'
```

## File Upload System

The admin panel supports direct file uploads:

### Image Uploads (Covers, Artist Photos)
- Supported formats: JPG, PNG, WebP, AVIF
- Max size: 10MB
- Auto-served via `/api/files/...` endpoint
- Includes preview and progress indicator

### Audio Uploads (Tracks)
- Supported formats: MP3, WAV, FLAC
- Max size: 50MB
- Auto-stored in R2 with unique keys
- Progress indicator during upload

### Upload Endpoint

Files are uploaded via `/api/admin/upload` with automatic validation and R2 storage.

## URL Migration (R2 → Worker Endpoints)

The project uses Worker endpoints for file serving instead of direct R2 URLs:

**Before**: `https://pub-xxx.r2.dev/covers/releases/1/cover.jpg`
**After**: `/api/files/covers/releases/1/cover.jpg`

### Benefits

- ✅ Full access control
- ✅ Custom cache headers
- ✅ URL independence (can change buckets without breaking links)
- ✅ Analytics and monitoring
- ✅ Protection against hotlinking

### Migrate URLs

```bash
# Preview migration
npx tsx scripts/migrate-urls-to-worker.ts

# Execute migration
export SESSION_COOKIE="netlabel_session=your_token"
npx tsx scripts/migrate-urls-to-worker.ts --execute
```

Or via API:
```bash
# Preview
curl -X GET http://localhost:8788/api/admin/migrate-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION"

# Execute
curl -X POST http://localhost:8788/api/admin/migrate-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION"
```

### Rollback Migration

If needed, rollback to R2 public URLs:

```bash
# Preview rollback
curl -X GET http://localhost:8788/api/admin/rollback-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION"

# Execute rollback
curl -X POST http://localhost:8788/api/admin/rollback-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION"
```

## Importing Data

### Import from Pueblo Nuevo JSON

```bash
# Preview import
curl http://localhost:8788/api/admin/import/pueblo-nuevo

# Execute import
curl -X POST http://localhost:8788/api/admin/import/pueblo-nuevo
```

### Migrate Audio to R2

```bash
# Check migration status
curl http://localhost:8788/api/admin/migrate-to-r2

# Migrate 5 tracks
curl -X POST http://localhost:8788/api/admin/migrate-to-r2 \
  -H "Content-Type: application/json" \
  -d '{"limit": 5}'
```

## Deployment

### Deploy to Cloudflare

```bash
# Build for production
npm run build

# Deploy to Cloudflare Pages
npx wrangler pages deploy dist

# Run migrations on production
npx wrangler d1 execute netlabel-db --file=migrations/0001_initial_schema.sql
npx wrangler d1 execute netlabel-db --file=migrations/0002_add_fallback_urls.sql
```

### Environment Variables

Set these in Cloudflare Pages dashboard or wrangler.toml:

| Variable | Description |
|----------|-------------|
| `ENVIRONMENT` | `production` or `development` |
| `USE_DIRECT_R2_URLS` | Set to `false` for production (use Worker endpoints) |

## Project Structure

```
src/
├── components/         # React components
│   ├── admin/         # Admin forms and components
│   │   ├── ArtistForm.tsx      # Artist CRUD with image upload
│   │   ├── FileUpload.tsx      # Reusable file upload component
│   │   ├── SettingsForm.tsx    # Site settings management
│   │   └── MarkdownEditor.tsx  # Markdown editor with preview
│   ├── player/        # Audio player (draggable, persistent)
│   └── ui/            # Reusable UI components
├── db/                # Database schema and client
├── layouts/           # Astro layouts
│   └── Layout.astro   # Base layout with persistent AudioPlayer
├── lib/               # Utility functions
│   ├── r2.ts          # R2 upload utilities
│   └── utils.ts       # Helper functions
├── pages/             # Routes (Astro pages + API)
│   ├── api/
│   │   ├── admin/     # Admin CRUD + import + migration
│   │   │   ├── upload.ts              # File upload handler
│   │   │   ├── migrate-urls.ts        # R2 → Worker migration
│   │   │   └── rollback-urls.ts       # Worker → R2 rollback
│   │   ├── auth/      # Custom auth endpoints
│   │   ├── files/[...path].ts # Unified file serving
│   │   └── stream/    # Audio streaming with fallback
│   ├── admin/         # Admin dashboard
│   ├── artists/       # Artist pages
│   └── releases/      # Release pages
├── stores/            # Nano Stores (auth, theme)
└── styles/            # Global styles (Tailwind v4)
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Build + start dev server (localhost:8788) |
| `npm run dev:server` | Start dev server only (requires build) |
| `npm run build` | Build for production |
| `npm run db:migrate` | Run D1 migrations (local) |

## Database Schema

### Key Tables

```sql
artists          -- Artist profiles with image URLs
releases         -- Release metadata with cover URLs
release_artists  -- Artist ↔ Release junction
tracks           -- Track listings with dual audio source
users            -- Admin accounts
sessions         -- Auth sessions
site_settings    -- Site configuration
```

### Dual Audio Source

Tracks support two audio sources:
- **Primary**: `fileKeyR2` - Cloudflare R2 storage
- **Fallback**: `fallbackUrl` - archive.org or external URL

The streaming endpoint (`/api/stream/:trackId`) automatically tries R2 first, falls back to external URL.

## Audio Player Features

- **Draggable**: Grab the handle to move anywhere on screen
- **Persistent**: Survives page navigations (ViewTransitions)
- **Playlist**: Queue multiple tracks, persists in localStorage
- **Position**: Player position saved between sessions
- **Controls**: Play/pause, next/previous, seek, playlist drawer
- **Range requests**: Proper seeking support for audio files

## R2 Storage Strategy

### File Naming Convention

```
covers/releases/{releaseId}/{uuid}.{ext}
tracks/releases/{releaseId}/{uuid}.{ext}
images/artists/{artistId}/{uuid}.{ext}
```

### Worker Endpoint Benefits

- **Access control**: Authentication and authorization
- **Cache optimization**: Automatic cache headers by file type
- **Analytics**: Track file access and downloads
- **Hotlink protection**: Referrer checking
- **Future-proof**: Image transformation, compression

## Documentation

- `docs/migration-to-worker-endpoints.md` - URL migration guide
- `docs/r2-best-practices.md` - R2 storage best practices

## License

MIT
