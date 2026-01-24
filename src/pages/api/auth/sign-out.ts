import type { APIRoute } from 'astro'
import { createDB } from '@/db'
import { sessions } from '@/db/schema'
import { eq } from 'drizzle-orm'

export const POST: APIRoute = async ({ cookies, locals, redirect }) => {
  // Get session token before clearing cookie
  const sessionToken = cookies.get('netlabel_session')?.value

  // Delete session from database
  if (sessionToken && locals.db) {
    try {
      const db = createDB(locals.db as any)
      await db.delete(sessions).where(eq(sessions.id, sessionToken))
    } catch (error) {
      console.error('Error deleting session from DB:', error)
    }
  }

  // Clear the session cookie
  cookies.delete('netlabel_session', {
    path: '/',
  })

  return redirect('/')
}

export const GET: APIRoute = async ({ cookies, locals, redirect }) => {
  // Get session token before clearing cookie
  const sessionToken = cookies.get('netlabel_session')?.value

  // Delete session from database
  if (sessionToken && locals.db) {
    try {
      const db = createDB(locals.db as any)
      await db.delete(sessions).where(eq(sessions.id, sessionToken))
    } catch (error) {
      console.error('Error deleting session from DB:', error)
    }
  }

  // Clear the session cookie
  cookies.delete('netlabel_session', {
    path: '/',
  })

  return redirect('/')
}
