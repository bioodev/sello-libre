import { createDB } from '@/db'
import { users, sessions } from '@/db/schema'
import { eq, lt } from 'drizzle-orm'
import { scrypt, randomBytes, timingSafeEqual } from 'crypto'
import type { APIRoute } from 'astro'
import { json, envOf } from '@/lib/security'
import { setSessionCookie, SESSION_MAX_AGE } from '@/lib/session'
import { rateKey, isLimited, hit, reset } from '@/lib/rate-limit'

const GENERIC_ERROR = 'Invalid email or password'
const MAX_PER_IP = 20 // intentos fallidos por IP en la ventana
const MAX_PER_EMAIL = 8 // intentos fallidos por correo en la ventana
const WINDOW_SECONDS = 15 * 60

function scryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [salt, key] = (hash ?? '').split(':')
  if (!salt || !key) return false
  const derivedKey = await scryptAsync(password, salt)
  const expected = Buffer.from(key, 'base64')
  return expected.length === derivedKey.length && timingSafeEqual(derivedKey, expected)
}

// Hash ficticio para igualar el tiempo de respuesta cuando el usuario no existe
const DUMMY_HASH = 'AAAAAAAAAAAAAAAAAAAAAA:' + Buffer.alloc(64).toString('base64')

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  try {
    let body: any
    try {
      body = await request.json()
    } catch {
      return json({ message: 'Email and password are required' }, 400)
    }
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email || !password || email.length > 254 || password.length > 1024) {
      return json({ message: 'Email and password are required' }, 400)
    }

    const kv = envOf(locals).SESSION as KVNamespace | undefined
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
    const ipKey = await rateKey('login-ip', ip)
    const emailKey = await rateKey('login-email', email)

    if ((await isLimited(kv, ipKey, MAX_PER_IP)) || (await isLimited(kv, emailKey, MAX_PER_EMAIL))) {
      return json({ message: 'Too many attempts. Try again later.' }, 429, {
        'Retry-After': String(WINDOW_SECONDS),
      })
    }

    const db = createDB(locals.db as any)

    const foundUsers = await db.select().from(users).where(eq(users.email, email)).limit(1)
    const user = foundUsers[0]

    // Siempre se calcula el hash (exista o no el usuario) para no filtrar cuentas por tiempo
    const isValid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)

    if (!user || !isValid) {
      await Promise.all([hit(kv, ipKey, WINDOW_SECONDS), hit(kv, emailKey, WINDOW_SECONDS)])
      return json({ message: GENERIC_ERROR }, 401)
    }

    await reset(kv, emailKey)

    // Sesión nueva en cada login (no se reutiliza ningún identificador previo)
    const sessionToken = randomBytes(32).toString('base64url')
    const now = Math.floor(Date.now() / 1000)

    await db.insert(sessions).values({
      id: sessionToken,
      userId: user.id,
      expiresAt: now + SESSION_MAX_AGE,
    })
    // Limpieza oportunista de sesiones vencidas
    await db.delete(sessions).where(lt(sessions.expiresAt, now)).catch(() => {})

    setSessionCookie(cookies, sessionToken, request.url)

    return json({ success: true })
  } catch (error) {
    console.error('Login error:', error)
    return json({ message: 'Internal server error' }, 500)
  }
}
