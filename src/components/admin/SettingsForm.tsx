import { useState, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { FormInput, FormTextarea } from './FormInput'
import { MDXEditorField } from './MDXEditorField'
import { FileUpload } from './FileUpload'

interface SiteSettings {
  id?: number
  siteName: string
  siteUrl: string
  logoUrl: string | null
  faviconUrl: string | null
  hideSiteTitle?: number
  hideSiteDescription?: number
  slogan: string | null
  description: string | null
  story: string | null
  metaTitle: string | null
  metaDescription: string | null
  metaKeywords: string | null
  soundcloudUrl: string | null
  bandcampUrl: string | null
  instagramUrl: string | null
  twitterUrl: string | null
  youtubeUrl: string | null
  spotifyUrl: string | null
  contactEmail: string | null
  discordUrl: string | null
  telegramUrl: string | null
  footerText: string | null
  marqueeText: string | null
  catalogAttribution?: string | null
  catalogAttributionUrl?: string | null
}

interface SettingsFormProps {
  initialData: SiteSettings
  onSave?: (data: SiteSettings) => void
  labels: {
    identity: string
    siteName: string
    siteUrl: string
    logo: string
    favicon: string
    logoSettings?: string
    hideSiteTitle?: string
    hideSiteTitleHelp?: string
    hideSiteDescription?: string
    hideSiteDescriptionHelp?: string
    slogan: string
    description: string
    story: string
    seo: string
    metaTitle: string
    metaDescription: string
    metaKeywords: string
    socialMedia: string
    contact: string
    footerText: string
    marqueeText: string
    catalogAttribution?: string
    catalogAttributionHelp?: string
    catalogAttributionUrl?: string
    catalogAttributionUrlHelp?: string
    save: string
    saving: string
    success: string
    error: string
    upload?: any
    markdown?: any
    validating?: string
    validChannel?: string
    invalidChannel?: string
  }
}

export default function SettingsForm({ initialData, onSave, labels }: SettingsFormProps) {
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [logoUrl, setLogoUrl] = useState(initialData.logoUrl || '')
  const [faviconUrl, setFaviconUrl] = useState(initialData.faviconUrl || '')
  const [youtubeValid, setYoutubeValid] = useState<boolean | null>(null)
  const [validatingYoutube, setValidatingYoutube] = useState(false)

  const methods = useForm<SiteSettings>({
    defaultValues: initialData
  })

  const { handleSubmit, watch } = methods
  const watchedValues = watch()

  // Update logo/favicon in form when uploaded
  useEffect(() => {
    methods.setValue('logoUrl', logoUrl || null)
  }, [logoUrl, methods])

  useEffect(() => {
    methods.setValue('faviconUrl', faviconUrl || null)
  }, [faviconUrl, methods])

  const onSubmit = async (data: SiteSettings) => {
    setIsSaving(true)
    setSaveStatus('idle')

    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          logoUrl: logoUrl || null,
          faviconUrl: faviconUrl || null
        })
      })

      if (!response.ok) {
        throw new Error('Failed to save settings')
      }

      const saved = await response.json() as SiteSettings

      // Call onSave callback if provided
      if (onSave) {
        onSave(saved)
      }

      setSaveStatus('success')

      // Clear success message after 3 seconds
      setTimeout(() => setSaveStatus('idle'), 3000)
    } catch {
      setSaveStatus('error')
    } finally {
      setIsSaving(false)
    }
  }

  const validateYoutubeUrl = async (url: string) => {
    if (!url || url.trim() === '') {
      setYoutubeValid(null)
      return
    }

    setValidatingYoutube(true)
    setYoutubeValid(null)

    try {
      const response = await fetch('/api/admin/youtube/extract-channel-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      })

      if (response.ok) {
        setYoutubeValid(true)
      } else {
        setYoutubeValid(false)
      }
    } catch {
      setYoutubeValid(false)
    } finally {
      setValidatingYoutube(false)
    }
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
        {/* Status Messages */}
        {saveStatus === 'success' && (
          <div role="status" className="bg-green-100 border border-green-600 text-green-800 p-4 rounded">
            {labels.success}
          </div>
        )}
        {saveStatus === 'error' && (
          <div role="alert" className="bg-red-100 border border-red-600 text-red-800 p-4 rounded">
            {labels.error}
          </div>
        )}

        {/* Identity Section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black uppercase border-b border-black pb-2">
            {labels.identity}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormInput
              name="siteName"
              label={labels.siteName}
              placeholder="Sello Libre"
              required
            />
            <FormInput
              name="siteUrl"
              label={labels.siteUrl}
              type="url"
              placeholder="https://example.com"
              required
            />
            <div className="space-y-2">
              <label className="block text-sm font-bold uppercase">{labels.logo}</label>
              <FileUpload
                type="image"
                onUploadComplete={(url, _key) => setLogoUrl(url)}
                currentUrl={logoUrl}
                accept="image/*"
                labels={labels.upload}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-bold uppercase">{labels.favicon}</label>
              <FileUpload
                type="image"
                onUploadComplete={(url, _key) => setFaviconUrl(url)}
                currentUrl={faviconUrl}
                accept="image/png, image/svg+xml"
                labels={labels.upload}
              />
            </div>

            {/* Logo Display Settings */}
            {(labels.logoSettings || labels.hideSiteTitle) && (
              <div className="md:col-span-2 space-y-3 p-4 border border-gray-300 rounded bg-gray-50">
                <h3 className="text-sm font-bold uppercase">{labels.logoSettings || 'Logo Settings'}</h3>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="hideSiteTitle"
                    {...methods.register('hideSiteTitle')}
                    className="w-4 h-4"
                  />
                  <label htmlFor="hideSiteTitle" className="text-sm">
                    {labels.hideSiteTitle || 'Hide site title (use logo only)'}
                  </label>
                </div>
                {labels.hideSiteTitleHelp && (
                  <p className="text-xs text-gray-600 ml-6">{labels.hideSiteTitleHelp}</p>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="hideSiteDescription"
                    {...methods.register('hideSiteDescription')}
                    className="w-4 h-4"
                  />
                  <label htmlFor="hideSiteDescription" className="text-sm">
                    {labels.hideSiteDescription || 'Hide site description'}
                  </label>
                </div>
                {labels.hideSiteDescriptionHelp && (
                  <p className="text-xs text-gray-600 ml-6">{labels.hideSiteDescriptionHelp}</p>
                )}
              </div>
            )}

            <FormInput
              name="slogan"
              label={labels.slogan}
              placeholder="Independent music label"
              className="md:col-span-2"
            />
          </div>
        </section>

        {/* Description Section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black uppercase border-b border-black pb-2">
            {labels.description}
          </h2>
          <MDXEditorField
            name="description"
            label={labels.description}
            placeholder="Describe your label..."
            labels={labels.markdown}
          />
        </section>

        {/* Story Section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black uppercase border-b border-black pb-2">
            {labels.story}
          </h2>
          <MDXEditorField
            name="story"
            label={labels.story}
            placeholder="Tell the story of your label..."
            labels={labels.markdown}
          />
        </section>

        {/* SEO Section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black uppercase border-b border-black pb-2">
            {labels.seo}
          </h2>
          <div className="space-y-4">
            <FormInput
              name="metaTitle"
              label={labels.metaTitle}
              placeholder="Sello Libre - Música libre"
            />
            <FormTextarea
              name="metaDescription"
              label={labels.metaDescription}
              placeholder="Brief description for search engines..."
              rows={3}
            />
            <FormInput
              name="metaKeywords"
              label={labels.metaKeywords}
              placeholder="free music, creative commons, electronic"
            />
          </div>
        </section>

        {/* Social Links Section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black uppercase border-b border-black pb-2">
            {labels.socialMedia}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              name="soundcloudUrl"
              label="SoundCloud"
              type="url"
              placeholder="https://soundcloud.com/yourlabel"
            />
            <FormInput
              name="bandcampUrl"
              label="Bandcamp"
              type="url"
              placeholder="https://yourlabel.bandcamp.com"
            />
            <FormInput
              name="instagramUrl"
              label="Instagram"
              type="url"
              placeholder="https://instagram.com/yourlabel"
            />
            <FormInput
              name="twitterUrl"
              label="Twitter / X"
              type="url"
              placeholder="https://twitter.com/yourlabel"
            />
            <div className="space-y-2">
              <FormInput
                name="youtubeUrl"
                label="YouTube"
                type="url"
                placeholder="https://youtube.com/@yourlabel"
                onBlur={(e) => validateYoutubeUrl(e.target.value)}
              />
              {validatingYoutube && (
                <p className="text-sm text-gray-600">{labels.validating || 'Validating...'}</p>
              )}
              {youtubeValid === true && (
                <p className="text-sm text-green-600">✓ {labels.validChannel || 'Valid channel'}</p>
              )}
              {youtubeValid === false && (
                <p className="text-sm text-red-600">✗ {labels.invalidChannel || 'Invalid channel or URL'}</p>
              )}
            </div>
            <FormInput
              name="spotifyUrl"
              label="Spotify"
              type="url"
              placeholder="https://open.spotify.com/artist/..."
            />
            <FormInput
              name="discordUrl"
              label="Discord"
              type="url"
              placeholder="https://discord.gg/..."
            />
            <FormInput
              name="telegramUrl"
              label="Telegram"
              type="url"
              placeholder="https://t.me/yourlabel"
            />
          </div>
        </section>

        {/* Contact Section */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black uppercase border-b border-black pb-2">
            {labels.contact}
          </h2>
          <div className="space-y-4">
            <FormInput
              name="contactEmail"
              label="Contact Email"
              type="email"
              placeholder="contact@example.com"
            />
            <FormTextarea
              name="footerText"
              label={labels.footerText}
              placeholder="Additional text for footer..."
              rows={2}
            />
            <FormTextarea
              name="marqueeText"
              label={labels.marqueeText}
              placeholder="/// Independent Music /// Free Downloads /// ..."
              rows={2}
            />
            <FormTextarea
              name="catalogAttribution"
              label={labels.catalogAttribution || 'Catalog credits'}
              placeholder={labels.catalogAttributionHelp}
              rows={3}
            />
            <FormInput
              name="catalogAttributionUrl"
              label={labels.catalogAttributionUrl || 'Catalog source URL'}
              type="url"
              placeholder="https://archive.org/..."
            />
            {labels.catalogAttributionUrlHelp && (
              <p className="text-sm opacity-60">{labels.catalogAttributionUrlHelp}</p>
            )}
          </div>
        </section>

        {/* Submit Button */}
        <div className="flex items-center gap-4 pt-4 border-t border-black">
          <button
            type="submit"
            disabled={isSaving}
            className="bg-black text-white px-8 py-3 font-bold uppercase hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black transition-colors rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? labels.saving : labels.save}
          </button>
          {isSaving && (
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-black"></div>
          )}
        </div>
      </form>
    </FormProvider>
  )
}
