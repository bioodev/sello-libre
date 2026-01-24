/**
 * UI Translations for the Netlabel website
 * Supports Spanish (es) and English (en)
 */

import es from './locales/es.json'
import en from './locales/en.json'

// Export types based on the JSON content
export type Locale = 'es' | 'en'
export type TranslationKey = keyof typeof es

export const translations = {
  es,
  en,
} as const

/**
 * Helper function to get translation for a specific key path
 * Usage: t('nav.releases') -> 'Lanzamientos' (es) or 'Releases' (en)
 */
export function getTranslation(locale: Locale, key: string): string {
  const keys = key.split('.')
  let value: any = translations[locale]

  for (const k of keys) {
    value = value?.[k]
  }

  return value || key
}

/**
 * Astro server-side helper - gets locale from current URL
 */
export function getLocaleFromPathname(pathname: string): Locale {
  const segments = pathname.split('/').filter(Boolean)
  const firstSegment = segments[0]

  if (firstSegment === 'en') {
    return 'en'
  }
  return 'es' // default
}

/**
 * Get localized URL for a path
 * Examples:
 * - getLocalizedUrl('/releases', 'en') -> '/en/releases'
 * - getLocalizedUrl('/releases', 'es') -> '/releases'
 */
export function getLocalizedUrl(path: string, locale: Locale): string {
  const basePath = path.replace(/^\/+/, '')

  if (locale === 'es') {
    // Spanish is default, no prefix
    return `/${basePath}`
  }

  return `/${locale}/${basePath}`
}

/**
 * Get alternate locale URL
 * Useful for language switcher
 */
export function getAlternateLocaleUrl(pathname: string, currentLocale: Locale): string {
  const locale = currentLocale === 'es' ? 'en' : 'es'

  // Remove current locale prefix if present
  const pathWithoutLocale = pathname.replace(/^\/(en|es)\//, '/').replace(/^\/(en|es)$/, '')

  return getLocalizedUrl(pathWithoutLocale, locale)
}
