import type { APIRoute } from 'astro'

// Proxy images with cache headers
// Usage: /api/image/https://example.com/image.jpg
// This proxies external images and adds proper cache headers
export const GET: APIRoute = async ({ params, locals }) => {
  const { path } = params

  if (!path) {
    return new Response('Image path required', { status: 400 })
  }

  // Check if it's an R2 key (starts with 'r2/')
  if (path.startsWith('r2/')) {
    const r2Key = path.slice(3) // Remove 'r2/' prefix

    try {
      const object = await locals.bucket.get(r2Key)

      if (!object) {
        return new Response('Image not found', { status: 404 })
      }

      const headers = new Headers()
      headers.set('Content-Type', object.httpMetadata?.contentType || 'image/jpeg')
      headers.set('Cache-Control', 'public, max-age=31536000, immutable')
      headers.set('Vary', 'Accept-Encoding')

      return new Response(object.body, { headers })
    } catch (error) {
      console.error('R2 image fetch error:', error)
      return new Response('Error fetching image', { status: 500 })
    }
  }

  // External URL - proxy with cache
  try {
    // Reconstruct the full URL
    let imageUrl = path

    // Handle URL encoding
    if (!imageUrl.startsWith('http')) {
      imageUrl = 'https://' + imageUrl
    }

    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'SelloLibre/1.0',
      },
    })

    if (!response.ok) {
      return new Response('Image not found', { status: response.status })
    }

    const contentType = response.headers.get('Content-Type') || 'image/jpeg'

    // Only proxy images
    if (!contentType.startsWith('image/')) {
      return new Response('Not an image', { status: 400 })
    }

    const headers = new Headers()
    headers.set('Content-Type', contentType)
    headers.set('Cache-Control', 'public, max-age=604800') // 7 days for external
    headers.set('Vary', 'Accept-Encoding')

    return new Response(response.body, { headers })
  } catch (error) {
    console.error('Image proxy error:', error)
    return new Response('Error fetching image', { status: 500 })
  }
}
