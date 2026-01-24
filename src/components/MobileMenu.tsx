import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface MobileMenuProps {
  locale: string
}

/**
 * Mobile navigation menu with slide-in animation
 * Listens to custom event from Astro navbar for opening
 */
export default function MobileMenu({ locale }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  // Listen for toggle event from navbar button
  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev)
    window.addEventListener('toggle-mobile-menu', handleToggle)
    return () => window.removeEventListener('toggle-mobile-menu', handleToggle)
  }, [])

  // Close menu on escape key and prevent body scroll
  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('keydown', handleEscape)
    // Prevent body scroll when menu is open
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleClose = () => setIsOpen(false)

  const baseUrl = locale === 'en' ? '/en' : ''

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 md:hidden"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Menu */}
      <div
        className="fixed inset-y-0 left-0 w-64 bg-white dark:bg-black border-r border-gray-200 dark:border-gray-800 z-50 md:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
          <span className="font-bold text-lg">Menu</span>
          <button
            onClick={handleClose}
            style={{ padding: '0.5rem' }}
            className="hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded"
            aria-label="Close menu"
          >
            <X style={{ width: '20px', height: '20px', display: 'block' }} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-4 space-y-4">
          <a
            href={`${baseUrl}/releases`}
            className="block text-lg font-semibold uppercase hover:text-gray-600 dark:hover:text-gray-400 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded p-2 transition-colors"
            onClick={handleClose}
          >
            Releases
          </a>
          <a
            href={`${baseUrl}/artists`}
            className="block text-lg font-semibold uppercase hover:text-gray-600 dark:hover:text-gray-400 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded p-2 transition-colors"
            onClick={handleClose}
          >
            Artists
          </a>
          <a
            href={`${baseUrl}/about`}
            className="block text-lg font-semibold uppercase hover:text-gray-600 dark:hover:text-gray-400 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded p-2 transition-colors"
            onClick={handleClose}
          >
            About
          </a>
        </nav>
      </div>
    </>
  )
}
