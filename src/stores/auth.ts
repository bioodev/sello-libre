import { atom } from 'nanostores'

/**
 * Estado de sesión del cliente.
 * La cookie de sesión es httpOnly (JavaScript no puede leerla), así que el estado se
 * consulta al servidor con GET /api/auth/me.
 */

// Store for logged-in state
export const isLoggedIn = atom<boolean>(false)

// Store for user data
export const user = atom<{ email?: string; role?: string } | null>(null)

type AuthResponse = { authenticated?: boolean; user?: { email?: string; role?: string } | null }

let inFlight: Promise<void> | null = null

/** Consulta /api/auth/me y actualiza los stores (solo notifica si algo cambió). */
export function refreshAuthState(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (inFlight) return inFlight

  inFlight = fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
    .then((res): Promise<AuthResponse> | AuthResponse =>
      res.ok ? res.json() : { authenticated: false, user: null },
    )
    .then((data) => {
      const authenticated = Boolean(data?.authenticated)
      if (isLoggedIn.get() !== authenticated) isLoggedIn.set(authenticated)
      user.set(authenticated ? (data.user ?? null) : null)
    })
    .catch(() => {
      // Sin red: se conserva el último estado conocido
    })
    .finally(() => {
      inFlight = null
    })

  return inFlight
}

// Compatibilidad con los nombres anteriores
export const initAuthState = refreshAuthState
export const checkAuthState = refreshAuthState

let isInitialized = false

/**
 * Inicializa el store (llamar desde un useEffect). Refresca al montar, en cada navegación
 * de Astro (astro:page-load, que cubre login/logout) y al volver a la pestaña.
 */
export function initializeAuthStore() {
  if (isInitialized || typeof document === 'undefined') return
  isInitialized = true

  // La primera consulta no es crítica para el render: se difiere a un momento ocioso. Antes de
  // eso, astro:page-load (que también se dispara en la carga inicial) no consulta de nuevo.
  let started = false
  const first = () => {
    started = true
    void refreshAuthState()
  }
  if ('requestIdleCallback' in window) requestIdleCallback(first, { timeout: 2500 })
  else setTimeout(first, 300)
  document.addEventListener('astro:page-load', () => {
    if (started) void refreshAuthState()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refreshAuthState()
  })
}

export function stopAuthPolling() {
  // Ya no hay sondeo; se mantiene por compatibilidad
}
