import type { APIRoute } from 'astro'
import { mdEndpoint } from '@/lib/catalog'

export const prerender = false

export const GET: APIRoute = mdEndpoint('release', 'es')
