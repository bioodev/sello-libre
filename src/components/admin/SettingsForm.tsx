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
    save: string
    saving: string
    success: string
    error: string
    upload?: any
    markdown?: any
  }
}

export default function SettingsForm({ initialData, onSave, labels }: SettingsFormProps) {
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [logoUrl, setLogoUrl] = useState(initialData.logoUrl || '')
  const [faviconUrl, setFaviconUrl] = useState(initialData.faviconUrl || '')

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

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
        {/* Status Messages */}
        {saveStatus === 'success' && (
          <div className="bg-green-100 border border-green-600 text-green-800 p-4 rounded">
            {labels.success}
          </div>
        )}
        {saveStatus === 'error' && (
          <div className="bg-red-100 border border-red-600 text-red-800 p-4 rounded">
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
              placeholder="Netlabel"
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
            placeholder="Describe your netlabel..."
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
            placeholder="Tell the story of your netlabel..."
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
              placeholder="Netlabel - Independent Music"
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
              placeholder="netlabel, electronic, experimental"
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
            <FormInput
              name="youtubeUrl"
              label="YouTube"
              type="url"
              placeholder="https://youtube.com/@yourlabel"
            />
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
