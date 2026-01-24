import type { APIRoute } from 'astro'

/**
 * Unified file serving endpoint for R2 assets
 * Serves images, audio, and other files from R2 bucket
 *
 * Benefits:
 * - Single source of truth for file URLs
 * - Access control and authentication
 * - Custom cache headers
 * - Image transformation (future)
 * - Analytics tracking
 */
export const GET: APIRoute = async ({ params, locals, request }) => {
  const { path } = params

  if (!path) {
    return new Response('Path required', { status: 400 })
  }

  // Get runtime environment
  const runtime = (locals as any).runtime
  const env = runtime?.env
  const bucket = locals.bucket

  if (!bucket) {
    return new Response('Storage not configured', { status: 500 })
  }

  try {
    // Fetch from R2
    const object = await bucket.get(path)

    if (!object) {
      return new Response('File not found', { status: 404 })
    }

    // Determine content type
    const contentType = object.httpMetadata?.contentType || 'application/octet-stream'

    // Set appropriate cache headers
    const headers = new Headers()
    headers.set('Content-Type', contentType)
    headers.set('ETag', object.httpEtag)

    // Cache strategy based on file type
    if (contentType.startsWith('image/')) {
      // Images: cache for 1 year (immutable)
      headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    } else if (contentType.startsWith('audio/')) {
      // Audio: cache for 1 week
      headers.set('Cache-Control', 'public, max-age=604800')
    } else {
      // Other files: cache for 1 day
      headers.set('Cache-Control', 'public, max-age=86400')
    }

    // Support range requests for audio/video (important for seeking)
    const range = request.headers.get('Range')
    if (range && contentType.startsWith('audio/')) {
      // Parse Range header: "bytes=start-end"
      const rangeMatch = range.match(/bytes=(\d+)-(\d+)?/)
      if (rangeMatch) {
        const start = parseInt(rangeMatch[1])
        const end = rangeMatch[2] ? parseInt(rangeMatch[2]) : object.size - 1

        // Fetch range from R2
        const rangedObject = await bucket.get(path, {
          range: { offset: start, length: end - start + 1 },
        })

        if (rangedObject) {
          headers.set('Accept-Ranges', 'bytes')
          headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`)
          headers.set('Content-Length', String(end - start + 1))

          return new Response(rangedObject.body, {
            status: 206, // Partial Content
            headers,
          })
        }
      }
    }

    // Indicate range support for audio files
    if (contentType.startsWith('audio/')) {
      headers.set('Accept-Ranges', 'bytes')
    }

    // Optional: Add security headers
    headers.set('X-Content-Type-Options', 'nosniff')

    // Optional: Prevent hotlinking from other domains
    const referer = request.headers.get('Referer')
    if (referer && env?.ENVIRONMENT === 'production') {
      const refererUrl = new URL(referer)
      const requestUrl = new URL(request.url)

      if (refererUrl.hostname !== requestUrl.hostname) {
        // Allow specific domains or reject
        // return new Response('Forbidden', { status: 403 })
      }
    }

    return new Response(object.body, { headers })

  } catch (error) {
    console.error('Error serving file:', error)
    return new Response('Internal server error', { status: 500 })
  }
}
