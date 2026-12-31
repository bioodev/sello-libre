import { User, LogOut } from 'lucide-react'
import { useStore } from '@nanostores/react'
import { isLoggedIn, initializeAuthStore } from '@/stores/auth'
import { useEffect } from 'react'

interface NavbarAuthProps {
  loginUrl: string
  adminUrl: string
  loginLabel?: string
  logoutLabel?: string
}

/**
 * Persistent auth section for navbar using Nano Stores
 */
export default function NavbarAuth({ loginUrl, adminUrl, loginLabel = 'Login', logoutLabel = 'Logout' }: NavbarAuthProps) {
  // Initialize auth store on mount (client-side only)
  useEffect(() => {
    initializeAuthStore()
  }, [])

  // Subscribe to auth store - component will re-render when store changes
  const authenticated = useStore(isLoggedIn)

  // Show login button when logged out
  if (!authenticated) {
    return (
      <a
        href={loginUrl}
        data-astro-prefetch="false"
        className="inline-flex items-center min-h-11 px-2 text-sm font-semibold uppercase hover:text-gray-600 dark:hover:text-gray-400 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white transition-colors rounded"
        style={{ color: 'var(--text-primary)' }}
      >
        {loginLabel}
      </a>
    )
  }

  // Show admin and logout buttons when logged in
  return (
    <div className="flex items-center gap-1">
      <a
        href={adminUrl}
        data-astro-prefetch="false"
        style={{ padding: '0.5rem' }}
        className="min-h-11 min-w-11 flex items-center justify-center hover:bg-(--accent) hover:text-white dark:hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded text-current transition-colors"
        aria-label="Admin"
      >
        <User style={{ width: '20px', height: '20px', display: 'block' }} />
      </a>

      <form action="/api/auth/sign-out" method="post">
        <button
          type="submit"
          style={{ padding: '0.5rem' }}
          className="min-h-11 min-w-11 flex items-center justify-center hover:bg-(--accent) hover:text-white dark:hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded text-current transition-colors"
          aria-label={logoutLabel}
        >
          <LogOut style={{ width: '20px', height: '20px', display: 'block' }} />
        </button>
      </form>
    </div>
  )
}
