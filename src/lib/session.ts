import type { AstroCookies } from 'astro'

export const SESSION_COOKIE = 'netlabel_session'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 días

/** Cookie de sesión: httpOnly, SameSite=Lax y Secure siempre que la petición sea https. */
export function setSessionCookie(cookies: AstroCookies, token: string, requestUrl: string | URL) {
  const url = new URL(requestUrl)
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })
}

export function clearSessionCookie(cookies: AstroCookies) {
  cookies.delete(SESSION_COOKIE, { path: '/' })
}
