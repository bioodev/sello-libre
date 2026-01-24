import { Sun, Moon } from 'lucide-react'
import { useStore } from '@nanostores/react'
import { isDark, toggleTheme, initializeThemeStore } from '@/stores/theme'
import { useEffect } from 'react'

/**
 * Dark mode toggle button using Nano Stores
 * Uses explicit conditional rendering instead of CSS hiding
 * for better performance (only one icon in DOM)
 */
export default function DarkModeToggle() {
  // Initialize theme store on mount (client-side only)
  useEffect(() => {
    initializeThemeStore()

    // Sync store with DOM state after ViewTransitions swap
    const syncThemeAfterTransition = () => {
      const htmlIsDark = document.documentElement.classList.contains('dark')
      if (htmlIsDark !== isDark.get()) {
        isDark.set(htmlIsDark)
      }
    }

    // Listen for Astro page transitions (after swap completes)
    document.addEventListener('astro:after-swap', syncThemeAfterTransition)

    return () => {
      document.removeEventListener('astro:after-swap', syncThemeAfterTransition)
    }
  }, [])

  const dark = useStore(isDark)

  return (
    <button
      onClick={toggleTheme}
      style={{ padding: '0.5rem' }}
      className="min-h-[36px] hover:bg-(--accent) hover:text-white dark:hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded text-current transition-colors"
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {dark ? (
        <Moon style={{ width: '20px', height: '20px', display: 'block' }} />
      ) : (
        <Sun style={{ width: '20px', height: '20px', display: 'block' }} />
      )}
    </button>
  )
}
