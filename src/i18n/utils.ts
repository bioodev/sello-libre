/**
 * Astro-specific i18n utilities
 * These functions are designed to work in Astro's server-side context
 */

import type { Locale } from './ui'
import { getLocaleFromPathname, getTranslation, getAlternateLocaleUrl, translations } from './ui'

/**
 * Get translations as a nested object for a locale
 * Usage in Astro: const t = getTranslations(Astro)
 */
export function getTranslations(Astro: any) {
  const locale = getLocale(Astro)
  const t = translations[locale]

  return {
    ...t,
    // Compatibility keys for existing components
    // Navigation
    navReleases: t.nav.releases,
    navArtists: t.nav.artists,
    navAbout: t.nav.about,
    navAdmin: t.nav.admin,
    navLogin: t.nav.login,
    navSearch: t.nav.search,

    // Language
    langSpanish: t.language.spanish,
    langEnglish: t.language.english,

    // Home
    homeTitle: t.home.title,
    homeSubtitle: t.home.subtitle,
    homeLatestReleases: t.home.latestReleases,
    homeBrowseAll: t.home.browseAll,
    homeListenNow: t.home.listenNow,
    homeTracklist: t.home.tracklist,
    homeDownload: t.home.download,
    homeViewFullCatalogue: t.home.viewFullCatalogue,

    // Releases
    releasesTitle: t.releases.title,
    releasesAll: t.releases.all,
    releasesCatalogNumber: t.releases.catalogNumber,
    releasesReleaseDate: t.releases.releaseDate,
    releasesType: t.releases.type,
    releasesTracks: t.releases.tracks,
    releasesDuration: t.releases.duration,
    releasesPlay: t.releases.play,
    releasesPause: t.releases.pause,
    releasesDownloadRelease: t.releases.downloadRelease,
    releasesLicense: t.releases.license,

    // Artists
    artistsTitle: t.artists.title,
    artistsAll: t.artists.all,
    artistsReleases: t.artists.releases,
    artistsBio: t.artists.bio,
    artistsListen: t.artists.listen,

    // About
    aboutTitle: t.about.title,
    aboutOurStory: t.about.ourStory,
    aboutExploreMusic: t.about.exploreMusic,
    aboutBrowseReleases: t.about.browseReleases,
    aboutMeetArtists: t.about.meetArtists,
    aboutCatalogCredits: t.about.catalogCredits,

    // Stats
    statsReleases: t.about.stats.releases,
    statsArtists: t.about.stats.artists,
    statsTracks: t.about.stats.tracks,
    statsCcLicense: t.about.stats.ccLicense,

    // Footer
    footerNetlabel: t.footer.netlabel,
    footerCommunity: t.footer.community,
    footerStreaming: t.footer.streaming,
    footerFollowUs: t.footer.followUs,
    footerNewsletter: t.footer.newsletter,
    footerMadeWith: t.footer.madeWith,
    footerMoreLinks: t.footer.moreLinks,
    footerRights: t.footer.rights,
    footerAbout: t.footer.about,
    footerArtists: t.footer.artists,
    footerReleases: t.footer.releases,
    footerContact: t.footer.contact,
    footerDiscord: t.footer.discord,
    footerTelegram: t.footer.telegram,
    footerBandcamp: t.footer.bandcamp,
    footerSoundcloud: t.footer.soundcloud,
    footerSpotify: t.footer.spotify,
    footerYoutube: t.footer.youtube,
    footerInstagram: t.footer.instagram,
    footerTwitter: t.footer.twitter,
    footerDevelopedBy: t.footer.developedBy,

    // Layout
    layoutDefaultDescription: t.layout.defaultDescription,
    layoutMetaKeywords: t.layout.metaKeywords,
  }
}

/**
 * Get current locale from Astro context
 */
export function getLocale(Astro: any): Locale {
  // Check Astro.currentLocale first (available in Astro 4+)
  if (Astro.currentLocale) {
    return Astro.currentLocale as Locale
  }

  // Fallback to pathname detection
  return getLocaleFromPathname(Astro.url.pathname)
}

/**
 * Get alternate locale URL for language switcher
 */
export function getAltLocaleUrl(Astro: any): string {
  const locale = getLocale(Astro)
  return getAlternateLocaleUrl(Astro.url.pathname, locale)
}

/**
 * Get localized URL for a path
 */
export function getLocalizedPath(path: string, Astro: any): string {
  const locale = getLocale(Astro)

  if (locale === 'es') {
    return path
  }

  return `/en${path}`
}
