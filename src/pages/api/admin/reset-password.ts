import { createDB } from '@/db'
import { users, sessions } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { scrypt, randomBytes } from 'crypto'
import type { APIRoute } from 'astro'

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

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const { email, newPassword } = await request.json()

    if (!email || !newPassword) {
      return new Response(JSON.stringify({ message: 'Email and newPassword are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (typeof email !== 'string' || typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 1024) {
      return new Response(JSON.stringify({ message: 'newPassword must be a string of at least 12 characters' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const db = createDB(locals.db as any)
    const passwordHash = await hashPassword(newPassword)

    await db.update(users)
      .set({ passwordHash })
      .where(eq(users.email, email))

    // Cierra todas las sesiones abiertas de esa cuenta
    const [target] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
    if (target) await db.delete(sessions).where(eq(sessions.userId, target.id))

    return new Response(JSON.stringify({
      success: true,
      message: 'Password reset successfully',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Reset password error:', error)
    return new Response(JSON.stringify({ message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
