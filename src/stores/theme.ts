import { atom } from 'nanostores'

/**
 * Theme store - tracks dark mode preference
 * This store is shared across all components that need theme state
 */

// Store for dark mode state
export const isDark = atom<boolean>(false)

/**
 * Get theme preference (cached to avoid repeated localStorage reads)
 */
function getThemePreference(): boolean {
  if (typeof window === 'undefined') return false

  try {
    // Check localStorage first
    const stored = localStorage.getItem('theme')
    if (stored === 'dark') return true
    if (stored === 'light') return false

    // Fall back to system preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  } catch {
    // Handle localStorage access errors (incognito mode, etc.)
    return false
  }
}

/**
 * Initialize theme from localStorage or system preference
 * This runs on first load and applies theme immediately to prevent flash
 */
export function initTheme() {
  if (typeof document === 'undefined') return

  const prefersDark = getThemePreference()
  isDark.set(prefersDark)
  applyTheme(prefersDark)
}

/**
 * Toggle dark mode
 */
export function toggleTheme() {
  const newValue = !isDark.get()
  isDark.set(newValue)
  applyTheme(newValue)

  try {
    localStorage.setItem('theme', newValue ? 'dark' : 'light')
  } catch {
    // Handle localStorage write errors gracefully
    console.warn('Failed to save theme preference')
  }
}

/**
 * Apply theme to document
 */
function applyTheme(dark: boolean) {
  if (typeof document === 'undefined') return

  const html = document.documentElement

  // Batch DOM operations for better performance
  if (dark) {
    html.classList.add('dark')
    html.style.colorScheme = 'dark'
  } else {
    html.classList.remove('dark')
    html.style.colorScheme = 'light'
  }

  // theme-color acorde al tema elegido (no solo al del sistema)
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute('content', dark ? '#0a0a0a' : '#f5f5f0'))
}

/**
 * Listen for system preference changes and update theme if no manual preference set
 */
function setupSystemPreferenceListener() {
  if (typeof window === 'undefined') return

  try {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    // Only update if user hasn't set a manual preference
    const listener = (e: MediaQueryListEvent) => {
      const hasManualPreference = localStorage.getItem('theme') !== null

      if (!hasManualPreference) {
        isDark.set(e.matches)
        applyTheme(e.matches)
      }
    }

    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', listener)
    }
    // Legacy browsers
    else if (mediaQuery.addListener) {
      mediaQuery.addListener(listener)
    }
  } catch {
    // Silently fail if matchMedia not supported
  }
}

let isInitialized = false

/**
 * Initialize the theme store (call this from a React component useEffect)
 * This prevents SSR/hydration issues by only initializing in the browser
 */
export function initializeThemeStore() {
  if (isInitialized || typeof document === 'undefined') return

  isInitialized = true

  // Apply theme immediately to prevent flash
  initTheme()

  // Setup system preference listener when browser is idle
  if (typeof requestIdleCallback !== 'undefined') {
    requestIdleCallback(setupSystemPreferenceListener)
  } else {
    // Fallback for browsers without requestIdleCallback
    setTimeout(setupSystemPreferenceListener, 0)
  }
}
