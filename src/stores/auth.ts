import { atom } from 'nanostores'

/**
 * Auth store - tracks if user is logged in
 * This store is shared across all components that need auth state
 */

// Store for logged-in state
export const isLoggedIn = atom<boolean>(false)

// Store for user data (optional, can be extended)
export const user = atom<{ email?: string; role?: string } | null>(null)

// Cache cookie check result to avoid repeated parsing
let cachedCookieValue = ''
let cachedHasSession = false

/**
 * Check if session cookie exists (optimized with caching)
 */
function hasSessionCookie(): boolean {
  if (typeof document === 'undefined') return false

  const currentCookie = document.cookie

  // Cache hit - avoid expensive includes() call
  if (currentCookie === cachedCookieValue) {
    return cachedHasSession
  }

  // Cache miss - update cache
  cachedCookieValue = currentCookie
  cachedHasSession = currentCookie.includes('netlabel_session=')

  return cachedHasSession
}

/**
 * Initialize auth state from cookies
 * Call this on app startup to sync with server session
 */
export function initAuthState() {
  isLoggedIn.set(hasSessionCookie())
}

/**
 * Check auth state and update store
 * Useful to call after login/logout actions
 */
export function checkAuthState() {
  const hasSession = hasSessionCookie()

  // Only update if changed (prevents unnecessary re-renders)
  if (isLoggedIn.get() !== hasSession) {
    isLoggedIn.set(hasSession)
  }
}

// Polling interval reference for cleanup
let authCheckInterval: ReturnType<typeof setInterval> | null = null
let isInitialized = false

/**
 * Start auth state polling (event-based would be better, but cookies don't emit events)
 * Reduced frequency: 5s instead of 1s (80% less CPU usage)
 */
function startAuthPolling() {
  if (authCheckInterval) return // Already started

  // Check every 5 seconds instead of 1 second (80% reduction in checks)
  authCheckInterval = setInterval(checkAuthState, 5000)
}

/**
 * Stop auth state polling (for cleanup)
 */
export function stopAuthPolling() {
  if (authCheckInterval) {
    clearInterval(authCheckInterval)
    authCheckInterval = null
  }
}

/**
 * Initialize the auth store (call this from a React component useEffect)
 * This prevents SSR/hydration issues by only initializing in the browser
 */
export function initializeAuthStore() {
  if (isInitialized || typeof document === 'undefined') return

  isInitialized = true
  initAuthState()
  startAuthPolling()

  // Cleanup on page unload to prevent memory leaks
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', stopAuthPolling)
  }
}
