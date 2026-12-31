import { createDB } from '@/db'
import { users, artists, sessions } from '@/db/schema'
import { eq, isNull } from 'drizzle-orm'
import { scrypt, randomBytes } from 'crypto'
import type { APIRoute } from 'astro'
import { json, envOf, flag } from '@/lib/security'
import { setSessionCookie, SESSION_MAX_AGE } from '@/lib/session'
import { rateKey, isLimited, hit } from '@/lib/rate-limit'

// Generate scrypt hash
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

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  // Registro abierto desactivado por defecto: solo ALLOW_ARTIST_REGISTRATION="true" lo habilita
  const env = envOf(locals)
  if (!flag(env.ALLOW_ARTIST_REGISTRATION)) {
    return json({ message: 'Not found' }, 404)
  }

  try {
    const db = createDB(locals.db as any)
    let body: any
    try {
      body = await request.json()
    } catch {
      return json({ message: 'Invalid request' }, 400)
    }

    const artistId = body?.artistId
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email.includes('@') || email.length > 254 || password.length < 12 || password.length > 1024) {
      return json({ message: 'A valid email and a password of at least 12 characters are required' }, 400)
    }

    const kv = env.SESSION as KVNamespace | undefined
    const rlKey = await rateKey('register-ip', request.headers.get('cf-connecting-ip') ?? 'unknown')
    if (await isLimited(kv, rlKey, 5)) {
      return json({ message: 'Too many attempts. Try again later.' }, 429)
    }
    await hit(kv, rlKey, 3600)

    // Validate artist exists
    const artist = await db
      .select()
      .from(artists)
      .where(eq(artists.id, Number(artistId)))
      .limit(1)

    if (artist.length === 0) {
      return new Response(JSON.stringify({ message: 'Artist not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Check if user already exists
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)

    if (existingUser.length > 0) {
      return new Response(JSON.stringify({ message: 'Email already registered' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Check if artist account already exists
    const existingArtistUser = await db
      .select()
      .from(users)
      .where(eq(users.artistId, Number(artistId)))
      .limit(1)

    if (existingArtistUser.length > 0) {
      return new Response(JSON.stringify({ message: 'This artist already has an account' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Create user account
    const passwordHash = await hashPassword(password)

    const [newUser] = await db.insert(users).values({
      email,
      passwordHash,
      role: 'artist',
      artistId: Number(artistId),
    }).returning()

    // Create session
    const sessionToken = randomBytes(32).toString('base64url')
    const expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE

    await db.insert(sessions).values({
      id: sessionToken,
      userId: newUser.id,
      expiresAt: expiresAt,
    })

    const response = json({
      success: true,
      message: 'Account created successfully',
      user: { id: newUser.id, email: newUser.email, role: 'artist' },
    })

    setSessionCookie(cookies, sessionToken, request.url)

    return response
  } catch (error) {
    console.error('Artist registration error:', error)
    return new Response(JSON.stringify({ message: 'Error creating account' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
