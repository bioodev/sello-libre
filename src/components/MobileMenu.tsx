import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface MobileMenuProps {
  locale: string
  labels?: {
    menu: string
    mobileNav: string
    close: string
    releases: string
    artists: string
    about: string
  }
}

const DEFAULT_LABELS = {
  menu: 'Menu',
  mobileNav: 'Mobile navigation',
  close: 'Close menu',
  releases: 'Releases',
  artists: 'Artists',
  about: 'About',
}

// Zonas de la página que quedan inertes mientras el menú está abierto
const INERT_SELECTOR = 'header, main, footer'

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Menú de navegación móvil (diálogo modal). Lo abre el botón de Navbar.astro mediante el
 * evento `toggle-mobile-menu`; este componente avisa del estado con `mobile-menu-state`
 * para que el botón mantenga `aria-expanded` y recupere el foco al cerrar.
 */
export default function MobileMenu({ locale, labels = DEFAULT_LABELS }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  // Listen for toggle event from navbar button
  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev)
    window.addEventListener('toggle-mobile-menu', handleToggle)
    return () => window.removeEventListener('toggle-mobile-menu', handleToggle)
  }, [])

  // Avisa del estado al botón (aria-expanded, etiqueta y foco)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('mobile-menu-state', { detail: { open: isOpen } }))
  }, [isOpen])

  // Abierto: Escape cierra, sin scroll del fondo, resto de la página inerte, foco dentro y trampa de foco
  useEffect(() => {
    if (!isOpen) return

    const inertEls = Array.from(document.querySelectorAll<HTMLElement>(INERT_SELECTOR))
    inertEls.forEach((el) => el.setAttribute('inert', ''))
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || !panelRef.current?.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !panelRef.current?.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }

    // Si la ventana pasa a escritorio con el menú abierto, se cierra
    const mq = window.matchMedia('(min-width: 768px)')
    const handleMq = () => mq.matches && setIsOpen(false)
    mq.addEventListener('change', handleMq)

    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      mq.removeEventListener('change', handleMq)
      inertEls.forEach((el) => el.removeAttribute('inert'))
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleClose = () => setIsOpen(false)

  const baseUrl = locale === 'en' ? '/en' : ''
  const linkClass =
    'block min-h-11 text-lg font-semibold uppercase hover:text-(--accent) focus-visible:ring-2 focus-visible:ring-(--accent) rounded p-2 transition-colors'

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40 md:hidden overscroll-contain" onClick={handleClose} aria-hidden="true" />

      {/* Menu */}
      <div
        ref={panelRef}
        id="mobile-menu"
        className="fixed inset-y-0 left-0 w-64 max-w-[85vw] overflow-y-auto overscroll-contain bg-(--bg-primary) text-(--text-primary) border-r border-(--border-color) z-50 md:hidden"
        role="dialog"
        aria-modal="true"
        aria-label={labels.mobileNav}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-(--border-color)">
          <span className="font-bold text-lg">{labels.menu}</span>
          <button
            ref={closeRef}
            type="button"
            onClick={handleClose}
            className="inline-flex items-center justify-center min-h-11 min-w-11 hover:bg-(--bg-secondary) focus-visible:ring-2 focus-visible:ring-(--accent) rounded"
            aria-label={labels.close}
          >
            <X style={{ width: '20px', height: '20px', display: 'block' }} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-4 space-y-2" aria-label={labels.mobileNav}>
          <a href={`${baseUrl}/releases`} className={linkClass} onClick={handleClose}>
            {labels.releases}
          </a>
          <a href={`${baseUrl}/artists`} className={linkClass} onClick={handleClose}>
            {labels.artists}
          </a>
          <a href={`${baseUrl}/about`} className={linkClass} onClick={handleClose}>
            {labels.about}
          </a>
        </nav>
      </div>
    </>
  )
}
