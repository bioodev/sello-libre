import { defineMiddleware } from 'astro:middleware'
import { createDB } from '@/db'
import { sessions, users } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { flag, isCrossSiteWrite, json } from '@/lib/security'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// Content-Security-Policy. Astro y las islas necesitan scripts y estilos inline, por eso
// 'unsafe-inline'; el resto restringe orígenes, formularios, <base>, objetos y marcos.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://archive.org https://*.archive.org",
  "connect-src 'self'",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

function withSecurityHeaders(response: Response, request: Request, noindex = false): Response {
  const set = (h: Headers) => {
    if (noindex) h.set('X-Robots-Tag', 'noindex, nofollow')
    h.set('X-Content-Type-Options', 'nosniff')
    h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    h.set('X-Frame-Options', 'DENY')
    h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
    if (new URL(request.url).protocol === 'https:') {
      h.set('Strict-Transport-Security', 'max-age=31536000')
    }
    // Las rutas /api/files y /api/image fijan su propia CSP (default-src 'none'; sandbox)
    if (!h.has('Content-Security-Policy')) h.set('Content-Security-Policy', CSP)
  }
  try {
    set(response.headers)
    return response
  } catch {
    // Cabeceras inmutables (respuesta de fetch): se copia la respuesta
    const copy = new Response(response.body, response)
    set(copy.headers)
    return copy
  }
}

// Páginas públicas sin sesión: caché HTTP privada corta para que el prefetch por hover (ClientRouter)
// se reutilice al hacer clic. Con sesión, rutas privadas, /api o respuestas con cookies: sin caché.
const PRIVATE_PAGE = /^\/(en\/)?(admin|login|artist|register-artist|api)(\/|$)/
function withPageCache(response: Response, request: Request, loggedIn: boolean): Response {
  try {
    const url = new URL(request.url)
    const h = response.headers
    const isHtml = (h.get('content-type') || '').includes('text/html')
    if (request.method !== 'GET' || !isHtml || h.has('Cache-Control')) return response
    if (loggedIn || PRIVATE_PAGE.test(url.pathname) || h.has('set-cookie') || response.status !== 200) {
      h.set('Cache-Control', 'private, no-store')
    } else {
      h.set('Cache-Control', 'private, max-age=60')
    }
  } catch {
    // cabeceras inmutables: se deja sin cambios
  }
  return response
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { locals, request, cookies } = context

  // @astrojs/cloudflare provides env via context.locals.runtime.env
  const runtime = (locals as any).runtime
  const env = runtime?.env
  // En modo demo las páginas no se indexan
  const noindex = flag(env?.DEMO_MODE)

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

  // CSRF: las peticiones que modifican estado bajo /api/ deben ser del mismo origen.
  // SameSite=Lax cubre el caso habitual; esto añade defensa en profundidad (Sec-Fetch-Site / Origin).
  const apiPath = new URL(request.url).pathname
  if (!SAFE_METHODS.has(request.method) && apiPath.startsWith('/api/') && isCrossSiteWrite(request)) {
    return withSecurityHeaders(json({ error: 'Cross-site request blocked' }, 403), request, noindex)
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
    return withSecurityHeaders(Response.redirect(new URL(target, request.url), 302), request, noindex)
  }

  // init stays public: it only works while there are no users
  const isInit = pathname === '/api/admin/init' && route === '/api/admin/init'
  if (under('/api/admin') && !isInit && !isAdmin) {
    return withSecurityHeaders(json({ error: user ? 'Forbidden' : 'Unauthorized' }, user ? 403 : 401), request, noindex)
  }

  const response = withSecurityHeaders(await next(), request, noindex)
  return withPageCache(response, request, !!context.locals.user)
})
