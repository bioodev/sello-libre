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

  // Admin area requires role admin (artists can self-register).
  // Check both the raw path and the matched route so encoded paths can't slip past.
  const pathname = new URL(request.url).pathname.toLowerCase()
  const route = (context.routePattern ?? '').toLowerCase()
  const under = (prefix: string) =>
    [pathname, route].some((p) => p === prefix || p.startsWith(`${prefix}/`))
  const user = context.locals.user
  const isAdmin = user?.role === 'admin'

  if (under('/admin') && !isAdmin) {
    const target = user ? '/artist/dashboard' : '/login'
    return Response.redirect(new URL(target, request.url), 302)
  }

  // init stays public: it only works while there are no users
  const isInit = pathname === '/api/admin/init' && route === '/api/admin/init'
  if (under('/api/admin') && !isInit && !isAdmin) {
    return new Response(JSON.stringify({ error: user ? 'Forbidden' : 'Unauthorized' }), {
      status: user ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return next()
})
