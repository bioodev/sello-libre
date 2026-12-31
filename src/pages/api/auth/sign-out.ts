import type { APIRoute } from 'astro'
import { createDB } from '@/db'
import { sessions } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { SESSION_COOKIE, clearSessionCookie } from '@/lib/session'

// Solo POST: un GET con efectos secundarios permitiría cerrar la sesión desde otro sitio
// (<img src="/api/auth/sign-out">). El middleware valida además el origen.
export const POST: APIRoute = async ({ cookies, locals, redirect }) => {
  const sessionToken = cookies.get(SESSION_COOKIE)?.value

  if (sessionToken && locals.db) {
    try {
      const db = createDB(locals.db as any)
      await db.delete(sessions).where(eq(sessions.id, sessionToken))
    } catch (error) {
      console.error('Error deleting session from DB:', error)
    }
  }

  clearSessionCookie(cookies)

  return redirect('/', 303)
}
