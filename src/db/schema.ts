import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const artists = sqliteTable('artists', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  bioMarkdown: text('bio_markdown'),
  imageUrl: text('image_url'),
  youtubeChannelId: text('youtube_channel_id'),
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
  updatedAt: integer('updated_at').default(sql`strftime('%s', 'now')`),
  deletedAt: integer('deleted_at'),
})

export const releases = sqliteTable('releases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  catalogNumber: text('catalog_number').notNull().unique(),
  title: text('title').notNull(),
  coverUrl: text('cover_url'),
  coverThumbUrl: text('cover_thumb_url'), // WebP 400 px en R2 (scripts/generate-cover-thumbs.mjs)
  coverMediumUrl: text('cover_medium_url'), // WebP 800 px en R2
  releaseDate: integer('release_date'),
  type: text('type', { enum: ['album', 'ep', 'single'] }),
  status: text('status', { enum: ['draft', 'published', 'hidden'] }).default('draft'),
  description: text('description'),
  descriptionMarkdown: text('description_markdown'),
  licenseUrl: text('license_url'),
  artistId: integer('artist_id').references(() => artists.id), // Owner artist who created this release
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
  updatedAt: integer('updated_at').default(sql`strftime('%s', 'now')`),
  deletedAt: integer('deleted_at'),
})

export const releaseArtists = sqliteTable('release_artists', {
  releaseId: integer('release_id').references(() => releases.id, { onDelete: 'cascade' }).notNull(),
  artistId: integer('artist_id').references(() => artists.id, { onDelete: 'cascade' }).notNull(),
  role: text('role', { enum: ['primary', 'remixer', 'featured'] }).default('primary'),
}, (table) => ({
  pk: { primaryKey: true, columns: [table.releaseId, table.artistId] }
}))

export const tracks = sqliteTable('tracks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  releaseId: integer('release_id').references(() => releases.id, { onDelete: 'cascade' }).notNull(),
  trackNumber: integer('track_number').notNull(),
  title: text('title').notNull(),
  fileKeyR2: text('file_key_r2'),
  fallbackUrl: text('fallback_url'),
  duration: integer(),
  isrc: text('isrc'),
  waveformUrl: text('waveform_url'),
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
})

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['admin', 'artist'] }).default('artist'),
  artistId: integer('artist_id').references(() => artists.id), // Link artist user to artist profile
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
})

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').default(sql`strftime('%s', 'now')`),
})

export const siteSettings = sqliteTable('site_settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Basic Info
  siteName: text('site_name').notNull().default('Sello Libre'),
  siteUrl: text('site_url').notNull().default('https://localhost:8788'),
  logoUrl: text('logo_url'),
  faviconUrl: text('favicon_url'),

  // Logo Display Settings
  hideSiteTitle: integer('hide_site_title').default(0),
  hideSiteDescription: integer('hide_site_description').default(0),

  // Branding
  slogan: text('slogan'),
  description: text('description'),
  story: text('story'),

  // SEO
  metaTitle: text('meta_title'),
  metaDescription: text('meta_description'),
  metaKeywords: text('meta_keywords'),

  // Social Media
  soundcloudUrl: text('soundcloud_url'),
  bandcampUrl: text('bandcamp_url'),
  instagramUrl: text('instagram_url'),
  twitterUrl: text('twitter_url'),
  youtubeUrl: text('youtube_url'),
  spotifyUrl: text('spotify_url'),

  // Contact
  contactEmail: text('contact_email'),
  discordUrl: text('discord_url'),
  telegramUrl: text('telegram_url'),

  // Additional
  footerText: text('footer_text'),
  marqueeText: text('marquee_text'),

  // Catalog attribution (source of the catalog, optional)
  catalogAttribution: text('catalog_attribution'),
  catalogAttributionUrl: text('catalog_attribution_url'),

  updatedAt: integer('updated_at').default(sql`strftime('%s', 'now')`),
})

export type Artist = typeof artists.$inferSelect
export type NewArtist = typeof artists.$inferInsert
export type Release = typeof releases.$inferSelect
export type NewRelease = typeof releases.$inferInsert
export type Track = typeof tracks.$inferSelect
export type NewTrack = typeof tracks.$inferInsert
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Session = typeof sessions.$inferSelect
export type NewSession = typeof sessions.$inferInsert
export type SiteSettings = typeof siteSettings.$inferSelect
export type NewSiteSettings = typeof siteSettings.$inferInsert
