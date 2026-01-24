import { getAuth } from '@/lib/auth'
import type { APIRoute } from 'astro'

export const POST: APIRoute = async ({ request, locals }) => {
  // Get secret from Cloudflare bindings
  const secret = (locals as any).runtime?.env?.BETTER_AUTH_SECRET as string | undefined
  const auth = getAuth(secret)
  return auth.handler(request)
}

export const GET: APIRoute = async ({ request, locals }) => {
  const secret = (locals as any).runtime?.env?.BETTER_AUTH_SECRET as string | undefined
  const auth = getAuth(secret)
  return auth.handler(request)
}
