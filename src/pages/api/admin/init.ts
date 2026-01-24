import { createDB } from '@/db'
import { users } from '@/db/schema'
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

export const POST: APIRoute = async ({ locals }) => {
  try {
    const db = createDB(locals.db as any)

    // Check if admin already exists
    const existing = await db.select().from(users).limit(1)
    if (existing.length > 0) {
      return new Response(JSON.stringify({
        message: 'Admin user already exists',
        users: existing.map(u => ({ email: u.email, role: u.role }))
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Create admin user with password: admin123
    const passwordHash = await hashPassword('admin123')

    await db.insert(users).values({
      email: 'admin@netlabel.com',
      passwordHash,
      role: 'admin',
    })

    return new Response(JSON.stringify({
      success: true,
      message: 'Admin user created successfully',
      credentials: { email: 'admin@netlabel.com', password: 'admin123' }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Init error:', error)
    return new Response(JSON.stringify({ message: 'Internal server error', error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
