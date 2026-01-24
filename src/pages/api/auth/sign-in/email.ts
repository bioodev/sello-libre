import { createDB } from '@/db'
import { users, sessions } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { scrypt, randomBytes, timingSafeEqual } from 'crypto'
import type { APIRoute } from 'astro'

// Simple password verification using scrypt
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [salt, key] = hash.split(':')
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
  return timingSafeEqual(derivedKey, Buffer.from(key, 'base64'))
}

// Create session token
function createSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return new Response(JSON.stringify({ message: 'Email and password are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Get database from locals (injected by middleware)
    const db = createDB(locals.db as any)

    // Find user
    const foundUsers = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)

    if (foundUsers.length === 0) {
      return new Response(JSON.stringify({ message: 'Invalid email or password' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const user = foundUsers[0]

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      return new Response(JSON.stringify({ message: 'Invalid email or password' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Create session
    const sessionToken = createSessionToken()
    const expiresAt = Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7) // 7 days

    await db.insert(sessions).values({
      id: sessionToken,
      userId: user.id,
      expiresAt,
    })

    // Set session cookie (not httpOnly so client JS can read it)
    cookies.set('netlabel_session', sessionToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Login error:', error)
    return new Response(JSON.stringify({ message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
