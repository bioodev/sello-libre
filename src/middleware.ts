import { defineMiddleware } from 'astro:middleware'
import { createDB } from '@/db'
import { sessions, users } from '@/db/schema'
import { eq } from 'drizzle-orm'

export const onRequest = defineMiddleware(async (context, next) => {
  const { locals, request, cookies } = context

  // @astrojs/cloudflare provides env via context.locals.runtime.env
  const runtime = (locals as any).runtime
  const env = runtime?.env

  if (env?.netlabel_db) {
    // Production/preview mode with Cloudflare bindings
    context.locals.db = env.netlabel_db
    context.locals.bucket = env.BUCKET
  }

  // Verify session and set user if logged in
  const sessionToken = cookies.get('netlabel_session')?.value

  if (sessionToken && env?.netlabel_db) {
    try {
      const db = createDB(env.netlabel_db)

      // Find session and user
      const sessionData = await db
        .select({
          user: {
            id: users.id,
            email: users.email,
            role: users.role,
          },
          expiresAt: sessions.expiresAt,
        })
        .from(sessions)
        .innerJoin(users, eq(sessions.userId, users.id))
        .where(eq(sessions.id, sessionToken))
        .limit(1)

      if (sessionData.length > 0) {
        const { user, expiresAt } = sessionData[0]
        const now = Math.floor(Date.now() / 1000)

        // Check if session is still valid
        if (expiresAt > now) {
          context.locals.user = user
        } else {
          // Session expired, delete it
          await db.delete(sessions).where(eq(sessions.id, sessionToken))
          context.locals.user = null
        }
      } else {
        context.locals.user = null
      }
    } catch (error) {
      console.error('Session verification error:', error)
      context.locals.user = null
    }
  } else {
    // console.log('Middleware: No session or DB', { sessionToken: !!sessionToken, hasDB: !!env?.netlabel_db });
    context.locals.user = null
  }

  // Protect admin routes
  const pathname = new URL(request.url).pathname
  if (pathname.startsWith('/admin') && !context.locals.user) {
    return Response.redirect(new URL('/login', request.url), 302)
  }

  // Protect admin API (init stays public: it only works while there are no users)
  const isAdminApi = pathname === '/api/admin' || pathname.startsWith('/api/admin/')
  if (isAdminApi && pathname !== '/api/admin/init' && !context.locals.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return next()
})
