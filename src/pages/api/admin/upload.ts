import { createDB } from '@/db'
import { uploadToR2, generateArtistImageKey, generateCoverKey, getR2PublicUrls } from '@/lib/r2'
import { slugify } from '@/lib/utils'
import type { APIRoute } from 'astro'
import { AUDIO_TYPES, IMAGE_EXT, baseType } from '@/lib/security'

const ALLOWED_KINDS = ['track', 'cover', 'image']

export const POST: APIRoute = async ({ request, locals }) => {
  // Check authentication
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const type = formData.get('type') as string | null

  if (!file || typeof file === 'string' || !type) {
    return new Response('Missing file or type', { status: 400 })
  }

  if (!ALLOWED_KINDS.includes(type)) {
    return new Response('Invalid type', { status: 400 })
  }

  // Lista blanca de tipos: audio conocido e imagen raster. Se rechaza SVG, HTML y cualquier otro
  // (servirlos desde el mismo origen permitiría XSS).
  const mime = baseType(file.type)
  const isAudio = mime in AUDIO_TYPES
  const isImage = mime in IMAGE_EXT

  if (!isAudio && !isImage) {
    return new Response('Invalid file type', { status: 400 })
  }

  if (type === 'track' && !isAudio) {
    return new Response('Expected audio file', { status: 400 })
  }

  if ((type === 'cover' || type === 'image') && !isImage) {
    return new Response('Expected image file', { status: 400 })
  }

  // Validate file size (max 50MB for audio, 10MB for images)
  const maxSize = type === 'track' ? 50 * 1024 * 1024 : 10 * 1024 * 1024
  if (file.size > maxSize) {
    return new Response(`File too large. Max ${maxSize / (1024 * 1024)}MB`, { status: 400 })
  }

  // La clave no usa el nombre enviado por el cliente: carpeta fija + UUID + extensión según el tipo
  const ext = isAudio ? AUDIO_TYPES[mime] : IMAGE_EXT[mime]
  const timestamp = Date.now()
  const key = `${type}/${timestamp}/${crypto.randomUUID()}.${ext}`

  // Get environment configuration
  const runtime = (locals as any).runtime
  const env = runtime?.env
  const useDirectUrls = env?.USE_DIRECT_R2_URLS === 'true'
  if (useDirectUrls && getR2PublicUrls(env).length === 0) {
    return Response.json({ error: 'USE_DIRECT_R2_URLS requires R2_PUBLIC_URL' }, { status: 500 })
  }

  const result = await uploadToR2(locals.bucket, key, file, {
    originalName: file.name.slice(0, 200),
    uploadedAt: new Date().toISOString(),
    uploadedBy: locals.user.id.toString(),
  }, {
    // Best practice: serve through worker endpoint
    baseUrl: '/api/files',
    // Only use direct R2 URLs if explicitly enabled (not recommended)
    useDirectR2Urls: useDirectUrls,
    publicDomain: getR2PublicUrls(env)[0],
  })

  return Response.json(result)
}
