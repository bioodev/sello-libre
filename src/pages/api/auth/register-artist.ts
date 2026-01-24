import { createDB } from '@/db'
import { users, artists, sessions } from '@/db/schema'
import { eq, isNull } from 'drizzle-orm'
import { scrypt, randomBytes } from 'crypto'
import type { APIRoute } from 'astro'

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

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const db = createDB(locals.db as any)
    const body = await request.json()

    const { artistId, email, password } = body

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
    const expiresAt = Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7) // 7 days

    await db.insert(schema.sessions).values({
      id: sessionToken,
      userId: newUser.id,
      expiresAt: expiresAt,
    })

    // Set session cookie (httpOnly: false for client-side access, can be improved later)
    const response = new Response(JSON.stringify({
      success: true,
      message: 'Account created successfully',
      user: { id: newUser.id, email: newUser.email, role: 'artist' }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })

    response.cookies.set('netlabel_session', sessionToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error) {
    console.error('Artist registration error:', error)
    return new Response(JSON.stringify({ message: 'Error creating account', error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
