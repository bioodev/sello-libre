# Sitemap - Netlabel Website

```
netlabel-ninjatune-clone/
│
├── 🏠 Home (/)
│   ├── Navbar (sticky)
│   │   ├── Logo: NETLABEL
│   │   ├── Menu: Artists, Releases, Shop, Events
│   │   └── Icons: Search, User (login/register)
│   │
│   ├── Hero Section
│   │   └── Title: "Latest Releases" + "CATALOGUE 2024"
│   │
│   ├── Releases Grid (6 columnas)
│   │   └── Release Card (×n)
│   │       ├── Cover Art (hover → "Listen" button)
│   │       ├── Album Title
│   │       └── Artist Name
│   │
│   └── Footer
│       ├── Company: About Us, Contact Us, Sustainability
│       ├── Support: Customer Support, Terms & Conditions, Privacy Policy
│       ├── Labels: Ninja Tune, Big Dada, Counter Records, Brainfeeder
│       └── Connect: Mailing List, Instagram, Twitter/X
│
├── 🎤 Artists (/artists)
│   ├── Navbar (sticky)
│   │
│   ├── Header: "Artists Roster"
│   │
│   ├── Artists Grid (6 columnas)
│   │   └── Artist Card (×n)
│   │       ├── Artist Image (click → artist page)
│   │       └── Artist Name (uppercase, bold)
│   │
│   └── Footer
│
├── 👤 Artist Detail (/artists/[id])
│   ├── Navbar (sticky)
│   │
│   ├── Back Button → Artists
│   │
│   ├── Two-Column Grid
│   │   ├── Column 1 (Left)
│   │   │   ├── Artist Image
│   │   │   ├── Biography
│   │   │   └── Upcoming Events
│   │   │       ├── Date - Venue - City
│   │   │       └── Date - Venue - City
│   │   │
│   │   └── Column 2 (Right)
│   │       ├── Artist Name (H1, large)
│   │       ├── Labels
│   │       ├── Featured Tracks
│   │       ├── Albums Grid (3 columnas)
│   │       │   └── Album Card (×n)
│   │       └── Singles & EPs Grid (3 columnas)
│   │           └── Single Card (×n)
│   │
│   └── Footer
│
├── 🛒 Shop (/shop) - Planned
│   └── [Future implementation]
│
├── 📅 Events (/events) - Planned
│   └── [Future implementation]
│
├── 🔐 Admin Dashboard (/admin) - Planned
│   ├── Authentication (Login)
│   │
│   ├── Releases Management
│   │   ├── List Releases
│   │   ├── Create Release (form + upload)
│   │   ├── Edit Release
│   │   └── Delete Release
│   │
│   ├── Artists Management
│   │   ├── List Artists
│   │   ├── Create Artist (form + upload)
│   │   ├── Edit Artist Profile
│   │   └── Delete Artist
│   │
│   ├── Tracks Management
│   │   ├── Upload MP3 to R2
│   │   └── Link to Release
│   │
│   └── Settings
│       └── [Site configuration]
│
└── 📵 API Endpoints (/api/*) - Backend
    ├── GET /api/releases
    ├── GET /api/artists
    ├── GET /api/artists/:id
    ├── GET /api/stream/:key
    ├── POST /api/admin/login
    ├── POST /api/admin/releases
    ├── PUT /api/admin/releases/:id
    ├── DELETE /api/admin/releases/:id
    ├── POST /api/admin/artists
    ├── PUT /api/admin/artists/:id
    └── DELETE /api/admin/artists/:id


═════════════════════════════════════════════════════════════════

GLOBAL COMPONENTS
═════════════════════════════════════════════════════════════════

├── 🎵 Audio Player (Floating, Bottom-Left)
│   ├── Header (click to expand/collapse)
│   ├── Track Info
│   │   ├── Title
│   │   └── Artist
│   ├── Timeline
│   │   ├── Current Time
│   │   ├── Progress Bar (clickable)
│   │   └── Duration
│   ├── Controls
│   │   ├── Clear Playlist
│   │   ├── Previous | Play/Pause | Next
│   │   └── Close
│   └── Playlist Drawer (toggle)
│       └── Playlist Items (clickable)
│
└── 🔍 Search Modal - Planned
    └── [Global search for releases/artists]


═════════════════════════════════════════════════════════════════

PERSISTENT ELEMENTS (View Transitions)
═════════════════════════════════════════════════════════════════

Components with transition:persist
├── Audio Player (must continue playing during navigation)
└── User Session (login state)


═════════════════════════════════════════════════════════════════

FILE STRUCTURE (PLANNED)
═════════════════════════════════════════════════════════════════

src/
├── components/
│   ├── AudioPlayer.astro      # Floating player (React island)
│   ├── Navbar.astro           # Header navigation
│   ├── Footer.astro           # Footer
│   ├── ReleaseCard.astro      # Release card component
│   ├── ArtistCard.astro       # Artist card component
│   └── SearchModal.astro      # Search overlay
│
├── layouts/
│   └── Layout.astro           # Base layout with navbar/footer
│
├── pages/
│   ├── index.astro            # Home (releases)
│   ├── artists/
│   │   ├── index.astro        # Artists list
│   │   └── [id].astro         # Artist detail
│   ├── shop.astro             # Shop page
│   ├── events.astro           # Events page
│   └── admin/
│       ├── index.astro        # Admin dashboard
│       ├── login.astro        # Admin login
│       ├── releases.astro     # Releases CRUD
│       └── artists.astro      # Artists CRUD
│
├── styles/
│   └── global.css             # Tailwind directives + custom styles
│
└── lib/
    └── api.ts                 # API client functions

functions/
├── app.ts                     # Hono server
├── db-schema.sql              # D1 database schema
└── middleware/
    ├── cors.ts
    └── auth.ts                # Admin authentication
```
