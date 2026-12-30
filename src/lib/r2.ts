import type { R2Bucket } from '@cloudflare/workers-types'

export interface UploadResult {
  key: string
  url: string
}

export interface R2Config {
  /**
   * Public R2 domain, required only when useDirectR2Urls is true (R2_PUBLIC_URL)
   */
  publicDomain?: string
  /**
   * Base URL for file access (default: /api/files)
   * Examples:
   * - '/api/files' (relative, recommended)
   * - 'https://cdn.yourdomain.com' (custom domain)
   */
  baseUrl?: string
  /**
   * Use direct R2 public URLs (not recommended for production)
   * Only enable for development/testing
   */
  useDirectR2Urls?: boolean
}

/**
 * Public R2 URLs of the bucket, from the R2_PUBLIC_URL variable.
 * Accepts several comma-separated URLs (e.g. an old and a new r2.dev domain).
 * Returned without trailing slash. Empty array if not configured.
 */
export function getR2PublicUrls(env: Record<string, unknown> | undefined): string[] {
  const raw = typeof env?.R2_PUBLIC_URL === 'string' ? env.R2_PUBLIC_URL : ''
  return raw
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

function requirePublicDomain(config: R2Config): string {
  if (!config.publicDomain) {
    throw new Error('R2_PUBLIC_URL is not configured')
  }
  return config.publicDomain.replace(/\/+$/, '')
}

export async function uploadToR2(
  bucket: R2Bucket,
  key: string,
  file: File | ArrayBuffer | Uint8Array,
  metadata?: Record<string, string>,
  config: R2Config = {}
): Promise<UploadResult> {
  const arrayBuffer = file instanceof File ? await file.arrayBuffer() : file

  await bucket.put(key, arrayBuffer, {
    customMetadata: metadata,
    httpMetadata: {
      contentType: file instanceof File ? file.type : 'application/octet-stream',
    },
  })

  // Generate URL based on configuration
  let url: string

  if (config.useDirectR2Urls) {
    // Direct R2 URLs (not recommended for production)
    url = `${requirePublicDomain(config)}/${key}`
  } else {
    // Serve through worker endpoint (recommended)
    const baseUrl = config.baseUrl || '/api/files'
    url = `${baseUrl}/${key}`
  }

  return { key, url }
}

export async function deleteFromR2(bucket: R2Bucket, key: string): Promise<void> {
  await bucket.delete(key)
}

export async function getSignedUrl(
  bucket: R2Bucket,
  key: string,
  config: R2Config = {}
): Promise<string> {
  const object = await bucket.get(key)

  if (!object) {
    throw new Error(`Object not found: ${key}`)
  }

  return `${requirePublicDomain(config)}/${key}`
}

export function generateTrackKey(filename: string, releaseId: number): string {
  const ext = filename.split('.').pop()
  return `tracks/releases/${releaseId}/${crypto.randomUUID()}.${ext}`
}

export function generateCoverKey(filename: string, releaseId: number): string {
  const ext = filename.split('.').pop()
  return `covers/releases/${releaseId}/${crypto.randomUUID()}.${ext}`
}

export function generateArtistImageKey(filename: string, artistId: number): string {
  const ext = filename.split('.').pop()
  return `images/artists/${artistId}/${crypto.randomUUID()}.${ext}`
}
