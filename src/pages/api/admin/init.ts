import { createDB } from '@/db'
import { users } from '@/db/schema'
import { scrypt, randomBytes, createHash, timingSafeEqual } from 'crypto'
import type { APIRoute } from 'astro'

/**
 * POST /api/admin/init — creates the first admin user.
 *
 * - Disabled (404) unless the ADMIN_INIT_TOKEN secret is configured.
 * - Requires the header `X-Admin-Init-Token: <ADMIN_INIT_TOKEN>` (403 otherwise).
 * - Email and password come from the JSON body ({ "email", "password" }) or,
 *   if absent, from ADMIN_EMAIL / ADMIN_PASSWORD.
 * - Only works while the users table is empty.
 */

const MIN_PASSWORD_LENGTH = 12

// Generate scrypt hash (compatible with our login implementation)
async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('base64url')
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
  return `${salt}:${derivedKey.toString('base64')}`
}

// Constant-time comparison (hashing first so both buffers have the same length)
function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(new Uint8Array(ha), new Uint8Array(hb))
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const POST: APIRoute = async ({ locals, request }) => {
  const env = (locals as any).runtime?.env ?? {}
  const expectedToken: string | undefined = env.ADMIN_INIT_TOKEN

  if (!expectedToken) {
    return new Response('Not found', { status: 404 })
  }

  const providedToken = request.headers.get('x-admin-init-token') ?? ''
  if (!safeEqual(providedToken, expectedToken)) {
    return json({ message: 'Forbidden' }, 403)
  }

  try {
    let body: { email?: unknown; password?: unknown } = {}
    try {
      body = await request.json()
    } catch {
      // Empty or invalid body: fall back to environment variables
    }

    const email = String(body.email ?? env.ADMIN_EMAIL ?? '').trim()
    const password = String(body.password ?? env.ADMIN_PASSWORD ?? '')

    if (!email || !email.includes('@')) {
      return json({ message: 'A valid email is required (body.email or ADMIN_EMAIL)' }, 400)
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters (body.password or ADMIN_PASSWORD)` }, 400)
    }

    const db = createDB(locals.db as any)

    // Only allowed while there are no users at all
    const existing = await db.select({ id: users.id }).from(users).limit(1)
    if (existing.length > 0) {
      return json({ message: 'Already initialized' }, 409)
    }

    await db.insert(users).values({
      email,
      passwordHash: await hashPassword(password),
      role: 'admin',
    })

    return json({ success: true, message: 'Admin user created', email }, 201)
  } catch (error) {
    console.error('Init error:', error)
    return json({ message: 'Internal server error' }, 500)
  }
}
