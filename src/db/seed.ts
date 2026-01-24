import { createDB } from './index'
import { artists, releases, releaseArtists, tracks, users } from './schema'
import { slugify } from '../lib/utils'

// Use getPlatformProxy for local development with wrangler
let DB: D1Database

if (typeof process !== 'undefined' && process.env.DB) {
  // Running in production/Cloudflare
  DB = process.env.DB as unknown as D1Database
} else {
  // For local development, we need to use wrangler
  // This is a simplified approach - for proper local testing use wrangler dev
  throw new Error('Seed must be run within wrangler context. Use: wrangler d1 execute netlabel-db --local --command="..." or use wrangler dev')
}

// Alternative: use a simpler approach with wrangler d1 execute
// For now, let's create a SQL-based seed file that can be run directly
